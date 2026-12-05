import { createHmac, timingSafeEqual } from "node:crypto";

/**
 * 菁仕课堂面授课转写的中转：classroom-api 每次给一段录音（存储签名链接 + 字节范围），
 * 这里按 Range 读出这段 MP3，边读边转 base64 发给阶跃 Step Plan 流式识别，回包原样逐行转回。
 * 不存任何东西、不重试；出错写一行 {"error":{...}} 就结束，由 classroom-api 决定重试还是转腾讯。
 * 方案：菁仕教育服务仓库 data/local/step-plan/design.md §2。
 */
export const STEP_URL = "https://api.stepfun.com/step_plan/v1/audio/asr/sse";
const INPUT = { transcription: { language: "auto", model: "stepaudio-2.5-asr", enable_itn: true, enable_timestamp: true }, format: { type: "mp3" } };
const HEAD = new TextEncoder().encode('{"audio":{"data":"');
const TAIL = new TextEncoder().encode(`","input":${JSON.stringify(INPUT)}}}`);
const MAX_PIECE = 100_000_000;
const TS_SKEW = 5 * 60_000;
const BUSY_WAIT_S = 90;
const PING_MS = 10_000;

export interface Config {
  secret: string; // 与 classroom-api 共用的签名密钥
  key: string; // 阶跃 Step Plan key
  storageHost: string; // 只接受这个主机的签名链接（CloudBase 存储网关）
  concurrency: number;
  rate: number; // 上行速度估计，base64 字节/秒（12-05 实测官网约 450 KB/s）
}

/** 同时最多 N 段在上传，其余排队；按前面所有段剩余的 base64 字节 / 上行速度估计新来的一段要等多久 */
export class Gate {
  private active = new Set<{ left: number }>();
  private queue: { left: number; go: () => void }[] = [];
  private readonly max: number;
  private readonly rate: number;
  constructor(max: number, rate: number) {
    this.max = max;
    this.rate = rate;
  }
  waitSeconds(): number {
    if (this.active.size < this.max && !this.queue.length) return 0;
    return [...this.active, ...this.queue].reduce((a, j) => a + j.left, 0) / this.rate;
  }
  async enter(bytes: number, signal: AbortSignal): Promise<{ sent(n: number): void; done(): void }> {
    const job = { left: bytes };
    if (this.active.size >= this.max || this.queue.length) {
      await new Promise<void>((resolve, reject) => {
        const entry = { left: bytes, go: () => { signal.removeEventListener("abort", onAbort); resolve(); } };
        const onAbort = () => { this.queue = this.queue.filter((q) => q !== entry); reject(signal.reason); };
        signal.addEventListener("abort", onAbort, { once: true });
        this.queue.push(entry);
      });
    }
    this.active.add(job);
    let released = false;
    return {
      sent: (n) => { job.left = Math.max(0, job.left - n); },
      done: () => {
        if (released) return;
        released = true;
        this.active.delete(job);
        this.queue.shift()?.go();
      },
    };
  }
}

export const sign = (secret: string, body: string) => createHmac("sha256", secret).update(body).digest("hex");

/** 校验签名和参数；返回错误说明或解析好的请求 */
export function parseRequest(body: string, sig: string | null, cfg: Config, now: number): { url: URL; start: number; end: number } | string {
  const want = Buffer.from(sign(cfg.secret, body), "hex");
  const got = Buffer.from(sig ?? "", "hex");
  if (got.length !== want.length || !timingSafeEqual(got, want)) return "签名不对";
  let p: { url?: unknown; start?: unknown; end?: unknown; ts?: unknown };
  try { p = JSON.parse(body); } catch { return "请求体不是 JSON"; }
  if (typeof p.ts !== "number" || Math.abs(now - p.ts) > TS_SKEW) return "签名过期";
  const { start, end } = p;
  if (!Number.isSafeInteger(start) || !Number.isSafeInteger(end) || (start as number) < 0 || (end as number) <= (start as number) || (end as number) - (start as number) > MAX_PIECE) return "字节范围不对";
  let url: URL;
  try { url = new URL(String(p.url)); } catch { return "链接不对"; }
  if (url.protocol !== "https:" || url.host !== cfg.storageHost || !url.pathname.startsWith("/v1/storages/object/")) return "链接不对";
  return { url, start: start as number, end: end as number };
}

/** 存储必须按请求的范围回 206 */
export function rangeOk(status: number, contentRange: string | null, start: number, end: number) {
  const m = contentRange?.match(/^bytes (\d+)-(\d+)\/(\d+|\*)$/);
  return status === 206 && !!m && Number(m[1]) === start && Number(m[2]) === end - 1;
}

const errorLine = (status: number, type: string) => new TextEncoder().encode(`${JSON.stringify({ error: { status, type } })}\n`);

/**
 * 把存储读出的 MP3 字节流变成阶跃的请求体（JSON 里的 base64），边读边编码。
 * 读完的字节数必须正好等于 end − start、开头必须是 App 录音的 MP3 帧头，否则让请求体出错，阶跃那边只会收到残缺的 JSON。
 */
export function stepBody(audio: ReadableStream<Uint8Array>, expect: number, onBytes: (n: number) => void): ReadableStream<Uint8Array> {
  const reader = audio.getReader();
  let carry = new Uint8Array(0), seen = 0, started = false, checked = false;
  const enc = new TextEncoder();
  return new ReadableStream<Uint8Array>({
    async pull(controller) {
      if (!started) { started = true; controller.enqueue(HEAD); return; }
      // 每次 pull 必须入队点东西或结束，否则流会停住：凑不满 3 字节就接着读
      for (;;) {
        const { done, value } = await reader.read();
        if (done) {
          if (seen !== expect || !checked) { controller.error(new Error(`读到 ${seen} 字节，应为 ${expect}`)); return; }
          if (carry.length) controller.enqueue(enc.encode(Buffer.from(carry).toString("base64")));
          controller.enqueue(TAIL);
          controller.close();
          return;
        }
        seen += value.length;
        if (seen > expect) { controller.error(new Error(`读到超过 ${expect} 字节`)); return; }
        const all = new Uint8Array(carry.length + value.length);
        all.set(carry); all.set(value, carry.length);
        // App 的录音：MPEG-2 Layer III、无 CRC、32 kbps、16 kHz（帧头 FF F3 48），切点必须落在帧头上
        if (!checked && all.length >= 3) {
          if (!(all[0] === 0xff && all[1] === 0xf3 && (all[2] & 0xfc) === 0x48)) { controller.error(new Error("开头不是 MP3 帧")); return; }
          checked = true;
        }
        const cut = all.length - (all.length % 3);
        carry = all.slice(cut);
        if (cut) {
          const b64 = enc.encode(Buffer.from(all.buffer, all.byteOffset, cut).toString("base64"));
          onBytes(b64.length);
          controller.enqueue(b64);
          return;
        }
      }
    },
    cancel(reason) { return reader.cancel(reason); },
  });
}

export interface Deps { fetch: typeof fetch; now: () => number; log: (msg: string) => void }

export async function handle(request: Request, cfg: Config, gate: Gate, deps: Deps): Promise<Response> {
  const body = await request.text();
  const parsed = parseRequest(body, request.headers.get("x-relay-sig"), cfg, deps.now());
  if (typeof parsed === "string") return Response.json({ error: { status: 400, type: parsed } }, { status: 400 });
  const { url, start, end } = parsed;
  const b64Bytes = Math.ceil((end - start) / 3) * 4;
  const wait = gate.waitSeconds();
  if (wait > BUSY_WAIT_S) {
    deps.log(`[step-asr] busy bytes=${end - start} wait=${Math.round(wait)}s`);
    return Response.json({ error: { status: 503, type: "busy" } }, { status: 503 });
  }
  const abort = new AbortController();
  request.signal.addEventListener("abort", () => abort.abort(new Error("调用方断开")), { once: true });
  const t0 = deps.now();
  const out = new ReadableStream<Uint8Array>({
    async start(controller) {
      let upstreamStarted = false, closed = false;
      const write = (chunk: Uint8Array) => { if (!closed) try { controller.enqueue(chunk); } catch { closed = true; } };
      const ping = setInterval(() => { if (!upstreamStarted) write(new TextEncoder().encode(": ping\n\n")); }, PING_MS);
      let slot: Awaited<ReturnType<Gate["enter"]>> | null = null;
      let ok = false, status = 0;
      try {
        slot = await gate.enter(b64Bytes, abort.signal);
        const audio = await deps.fetch(url, { headers: { range: `bytes=${start}-${end - 1}` }, signal: abort.signal });
        if (!rangeOk(audio.status, audio.headers.get("content-range"), start, end) || !audio.body) {
          await audio.body?.cancel();
          status = audio.status;
          write(errorLine(0, `storage_${audio.status}`));
          return;
        }
        const s = slot;
        const upstream = await deps.fetch(STEP_URL, {
          method: "POST",
          headers: { authorization: `Bearer ${cfg.key}`, "content-type": "application/json", accept: "text/event-stream", "accept-encoding": "identity" },
          body: stepBody(audio.body, end - start, (n) => s.sent(n)),
          signal: abort.signal,
          duplex: "half",
        } as RequestInit);
        status = upstream.status;
        upstreamStarted = true;
        if (upstream.status !== 200 || !upstream.body) {
          const text = (await upstream.text().catch(() => "")).slice(0, 300);
          let type = "upstream";
          try { type = String(JSON.parse(text)?.error?.type ?? type); } catch { /* 不是 JSON 就用默认类型 */ }
          write(errorLine(upstream.status, type));
          return;
        }
        const reader = upstream.body.getReader();
        for (;;) {
          const { done, value } = await reader.read();
          if (done) break;
          write(value);
        }
        ok = true;
      } catch (error) {
        if (!abort.signal.aborted) write(errorLine(0, error instanceof Error ? `relay: ${error.message}`.slice(0, 120) : "relay"));
      } finally {
        clearInterval(ping);
        slot?.done();
        deps.log(`[step-asr] ${ok ? "ok" : "fail"} bytes=${end - start} status=${status} ms=${deps.now() - t0}${abort.signal.aborted ? " aborted" : ""}`);
        if (!closed) try { controller.close(); } catch { /* 调用方已断开 */ }
      }
    },
    cancel() { abort.abort(new Error("调用方断开")); },
  });
  return new Response(out, { headers: { "content-type": "text/event-stream; charset=utf-8", "cache-control": "no-cache, no-transform", "x-accel-buffering": "no" } });
}
