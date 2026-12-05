// 转发接口单测：node --test scripts/step-relay.test.ts（Node ≥ 23 直接跑 TS）
import { test } from "node:test";
import assert from "node:assert/strict";
import { Gate, handle, parseRequest, rangeOk, sign, stepBody, STEP_URL, type Config } from "../src/app/api/step-asr/relay.ts";

const cfg: Config = { secret: "s3cret", key: "k", storageHost: "env.api.tcloudbasegateway.com", concurrency: 2, rate: 1_000_000 };
const URL0 = "https://env.api.tcloudbasegateway.com/v1/storages/object/classroom/x/merged.mp3?token=t";
const req = (o: Record<string, unknown>, now = 1_000_000, sig?: string) => { const body = JSON.stringify({ url: URL0, start: 0, end: 6, ts: now, ...o }); return { body, sig: sig ?? sign(cfg.secret, body) }; };
const mp3 = (n: number) => { const b = new Uint8Array(n); for (let i = 0; i < n; i++) b[i] = (i * 37 + 11) & 255; b[0] = 0xff; b[1] = 0xf3; b[2] = 0x48; return b; };
const streamOf = (bytes: Uint8Array, sizes: number[]) => new ReadableStream<Uint8Array>({ start(c) { let o = 0; for (const s of sizes) { if (o >= bytes.length) break; c.enqueue(bytes.slice(o, o + s)); o += s; } if (o < bytes.length) c.enqueue(bytes.slice(o)); c.close(); } });
const text = async (s: ReadableStream<Uint8Array>) => new TextDecoder().decode(new Uint8Array(await new Response(s).arrayBuffer()));

test("签名、时效、链接主机、字节范围都要对", () => {
  const ok = req({}); assert.deepEqual(parseRequest(ok.body, ok.sig, cfg, 1_000_000), { url: new URL(URL0), start: 0, end: 6 });
  assert.equal(parseRequest(ok.body, "00", cfg, 1_000_000), "签名不对");
  assert.equal(parseRequest(ok.body, null, cfg, 1_000_000), "签名不对");
  assert.equal(parseRequest(ok.body, ok.sig, cfg, 1_000_000 + 6 * 60_000), "签名过期");
  for (const bad of [{ url: "https://evil.com/v1/storages/object/a" }, { url: "http://env.api.tcloudbasegateway.com/v1/storages/object/a" }, { url: "https://env.api.tcloudbasegateway.com/v1/rdb/rest/x" }]) { const r = req(bad); assert.equal(parseRequest(r.body, r.sig, cfg, 1_000_000), "链接不对"); }
  for (const bad of [{ start: -1 }, { end: 0 }, { start: 5, end: 5 }, { start: 0.5 }, { end: 100_000_001 }]) { const r = req(bad); assert.equal(parseRequest(r.body, r.sig, cfg, 1_000_000), "字节范围不对"); }
});

test("存储必须按请求范围回 206", () => {
  assert.ok(rangeOk(206, "bytes 100-199/29350800", 100, 200));
  assert.ok(!rangeOk(200, "bytes 100-199/29350800", 100, 200));
  assert.ok(!rangeOk(206, "bytes 100-198/29350800", 100, 200));
  assert.ok(!rangeOk(206, null, 100, 200));
});

test("请求体：边读边转 base64，内容一字不差；字节数不对、开头不是 MP3 帧都让请求体出错", async () => {
  const audio = mp3(1000);
  let counted = 0;
  const body = JSON.parse(await text(stepBody(streamOf(audio, [3, 2, 4, 5, 7, 100, 333]), 1000, (n) => { counted += n; })));
  assert.deepEqual(new Uint8Array(Buffer.from(body.audio.data, "base64")), audio);
  assert.equal(body.audio.input.format.type, "mp3");
  assert.ok(counted <= body.audio.data.length && body.audio.data.length - counted <= 4); // 回调只计 3 字节对齐的部分，最后不满 3 字节的尾巴另算
  await assert.rejects(text(stepBody(streamOf(audio, [500]), 1001, () => {})), /读到 1000 字节/);
  await assert.rejects(text(stepBody(streamOf(audio, [500]), 999, () => {})), /超过 999/);
  const notMp3 = mp3(10); notMp3[2] = 0x90; // 帧头对但码率不对（不是 App 录的）
  await assert.rejects(text(stepBody(streamOf(notMp3, [10]), 10, () => {})), /不是 MP3/);
});

function fakeWorld(o: { storageStatus?: number; range?: string; audio?: Uint8Array; upstreamStatus?: number; upstreamBody?: string; hang?: boolean } = {}) {
  const audio = o.audio ?? mp3(6);
  const seen: { upstreamBody?: string; upstreamError?: unknown; signals: AbortSignal[] } = { signals: [] };
  const f = (async (url: string | URL, init?: RequestInit) => {
    seen.signals.push(init!.signal!);
    if (String(url) === STEP_URL) {
      try { seen.upstreamBody = await text(init!.body as ReadableStream<Uint8Array>); } catch (e) { seen.upstreamError = e; throw e; }
      if (o.hang) await new Promise((_, reject) => init!.signal!.addEventListener("abort", () => reject(init!.signal!.reason)));
      return new Response(o.upstreamBody ?? 'data: {"type":"transcript.text.delta","delta":"你好","start_time":0,"end_time":100}\n\ndata: {"type":"transcript.text.done","text":"你好"}\n\n', { status: o.upstreamStatus ?? 200 });
    }
    return new Response(streamOf(audio, [2, 3]), { status: o.storageStatus ?? 206, headers: { "content-range": o.range ?? `bytes 0-${audio.length - 1}/99` } });
  }) as typeof fetch;
  const logs: string[] = [];
  return { seen, logs, deps: { fetch: f, now: () => 1_000_000, log: (m: string) => logs.push(m) } };
}
const post = (r: { body: string; sig: string }, signal?: AbortSignal) => new Request("https://jsjy.asia/api/step-asr", { method: "POST", body: r.body, headers: { "x-relay-sig": r.sig }, signal });

test("正常：阶跃回包原样转回，请求体是这段录音的 base64", async () => {
  const w = fakeWorld();
  const res = await handle(post(req({})), cfg, new Gate(2, 1e6), w.deps);
  assert.equal(res.headers.get("content-type"), "text/event-stream; charset=utf-8");
  assert.match(res.headers.get("cache-control")!, /no-transform/);
  const out = await text(res.body!);
  assert.match(out, /transcript\.text\.done/);
  assert.deepEqual(new Uint8Array(Buffer.from(JSON.parse(w.seen.upstreamBody!).audio.data, "base64")), mp3(6));
  assert.match(w.logs.at(-1)!, /ok bytes=6 status=200/);
});

test("出错写一行 error 就结束：存储不回 206 → status 0；阶跃非 200 → 带阶跃状态码和类型；录音短了 → 请求体出错", async () => {
  let w = fakeWorld({ storageStatus: 200 });
  assert.equal((await text((await handle(post(req({})), cfg, new Gate(2, 1e6), w.deps)).body!)).trim(), '{"error":{"status":0,"type":"storage_200"}}');
  assert.equal(w.seen.upstreamBody, undefined);
  w = fakeWorld({ range: "bytes 0-4/99" });
  assert.match(await text((await handle(post(req({})), cfg, new Gate(2, 1e6), w.deps)).body!), /storage_206/);
  w = fakeWorld({ upstreamStatus: 402, upstreamBody: '{"error":{"type":"insufficient_quota"}}' });
  assert.equal((await text((await handle(post(req({})), cfg, new Gate(2, 1e6), w.deps)).body!)).trim(), '{"error":{"status":402,"type":"insufficient_quota"}}');
  w = fakeWorld({ audio: mp3(5), range: "bytes 0-5/99" });
  assert.match(await text((await handle(post(req({})), cfg, new Gate(2, 1e6), w.deps)).body!), /"status":0,"type":"relay: /);
  assert.ok(w.seen.upstreamError, "阶跃收到的请求体必须出错，不能识别半段");
});

test("签名不对 400；预计排队超过 90 秒回 503 busy", async () => {
  const w = fakeWorld();
  assert.equal((await handle(post({ ...req({}), sig: "ab" }), cfg, new Gate(2, 1e6), w.deps)).status, 400);
  const gate = new Gate(1, 1000); // 1 KB/s
  const held = await gate.enter(200_000, new AbortController().signal); // 前面还有 200 KB 没传 → 要等 200 秒
  const res = await handle(post(req({})), cfg, gate, w.deps);
  assert.equal(res.status, 503);
  assert.deepEqual(await res.json(), { error: { status: 503, type: "busy" } });
  held.done();
  assert.equal(gate.waitSeconds(), 0);
});

test("并发闸：满了就排队，前一段结束才放下一段；排队中断开就出队", async () => {
  const gate = new Gate(1, 1e6);
  const a = await gate.enter(10, new AbortController().signal);
  let bIn = false;
  const b = gate.enter(10, new AbortController().signal).then((x) => { bIn = true; return x; });
  const ac = new AbortController();
  const c = gate.enter(10, ac.signal);
  ac.abort(new Error("断开"));
  await assert.rejects(c, /断开/);
  await new Promise((r) => setTimeout(r, 5));
  assert.equal(bIn, false);
  a.done(); a.done(); // 重复释放无害
  (await b).done();
  assert.ok(bIn);
  assert.equal(gate.waitSeconds(), 0);
});

test("调用方断开：两个上游请求都被取消、闸位释放", async () => {
  const w = fakeWorld({ hang: true });
  const ac = new AbortController();
  const gate = new Gate(1, 1e6);
  const res = await handle(post(req({}), ac.signal), cfg, gate, w.deps);
  const reading = text(res.body!).catch(() => "");
  await new Promise((r) => setTimeout(r, 20));
  ac.abort();
  await reading;
  await new Promise((r) => setTimeout(r, 20));
  assert.ok(w.seen.signals.length >= 2 && w.seen.signals.every((s) => s.aborted));
  assert.match(w.logs.at(-1)!, /aborted/);
  assert.equal(gate.waitSeconds(), 0);
});
