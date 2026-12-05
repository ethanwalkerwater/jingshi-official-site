import { Gate, handle, type Config } from "./relay";

/** 菁仕课堂面授课转写中转，逻辑和说明见 ./relay.ts */
export const dynamic = "force-dynamic";

let gate: Gate | undefined;

function config(): Config | null {
  const { STEP_RELAY_SECRET: secret, STEPFUN_API_KEY: key, STEP_RELAY_STORAGE_HOST: storageHost } = process.env;
  if (!secret || !key || !storageHost) return null;
  return { secret, key, storageHost, concurrency: Number(process.env.STEP_RELAY_CONCURRENCY) || 4, rate: Number(process.env.STEP_RELAY_RATE) || 450_000 };
}

export async function POST(request: Request) {
  const cfg = config();
  if (!cfg) return Response.json({ error: { status: 503, type: "relay_not_configured" } }, { status: 503 });
  gate ??= new Gate(cfg.concurrency, cfg.rate);
  return handle(request, cfg, gate, { fetch, now: Date.now, log: console.log });
}
