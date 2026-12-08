/**
 * Background job queue abstraction.
 *
 * Excel import parsing and StrokeLab video processing are both too slow to
 * run inside a request/response cycle, so they go through here. When Redis
 * is reachable we use a real BullMQ queue (durable, survives process
 * restarts, retries on failure) — this is the path for a self-hosted,
 * always-on deployment. When it isn't (the default on Vercel, which has no
 * always-on process for a BullMQ Worker to run in), we fall back to
 * scheduling the same handler via Next's `after()`: it runs once the
 * response has been sent, and — critically, unlike a bare `setImmediate` —
 * Vercel's serverless runtime is contractually required to keep the
 * function alive until it finishes. Same call site, same semantics for the
 * rest of the app either way; only durability across a crash differs.
 */
import { Queue, Worker, type Job } from "bullmq";
import IORedis from "ioredis";
import { after } from "next/server";

const REDIS_URL = process.env.REDIS_URL ?? "redis://localhost:6379";

let redisAvailable: boolean | null = null;
let probePromise: Promise<boolean> | null = null;

async function isRedisAvailable(): Promise<boolean> {
  if (redisAvailable !== null) return redisAvailable;
  if (probePromise) return probePromise;

  probePromise = new Promise<boolean>((resolve) => {
    const conn = new IORedis(REDIS_URL, {
      lazyConnect: true,
      maxRetriesPerRequest: 1,
      retryStrategy: () => null,
      connectTimeout: 1500,
    });
    const finish = (ok: boolean) => {
      redisAvailable = ok;
      conn.disconnect();
      resolve(ok);
    };
    conn.connect().then(() => finish(true)).catch(() => finish(false));
  });
  return probePromise;
}

type Handler<T> = (data: T) => Promise<void>;

export interface AquaQueue<T> {
  enqueue(data: T): Promise<void>;
  mode: "redis" | "in-process";
}

const inProcessRegistry = new Map<string, Handler<unknown>>();

/**
 * Create (or reuse) a named queue backed by BullMQ+Redis if available,
 * otherwise an in-process fallback. Call once per job type at module load
 * (e.g. in lib/jobs/excelImport.ts), not per-request.
 */
export function createQueue<T>(name: string, handler: Handler<T>): AquaQueue<T> {
  let bullQueue: Queue<T> | null = null;
  let bullWorker: Worker<T> | null = null;
  let mode: "redis" | "in-process" = "in-process";

  const initPromise = isRedisAvailable().then((available) => {
    if (available) {
      mode = "redis";
      const connection = new IORedis(REDIS_URL, { maxRetriesPerRequest: null });
      bullQueue = new Queue<T>(name, { connection });
      bullWorker = new Worker<T>(
        name,
        async (job: Job<T>) => {
          await handler(job.data);
        },
        { connection },
      );
      bullWorker.on("failed", (job, err) => {
        console.error(`[queue:${name}] job ${job?.id} failed:`, err);
      });
    } else {
      inProcessRegistry.set(name, handler as Handler<unknown>);
      console.warn(
        `[queue:${name}] Redis unreachable at ${REDIS_URL} — using in-process fallback queue (dev only, non-durable).`,
      );
    }
  });

  return {
    mode,
    async enqueue(data: T) {
      await initPromise;
      if (mode === "redis" && bullQueue) {
        // bullmq's Queue<T>.add() infers an overly-strict job-name/data literal
        // type from T when T isn't itself a {name, data} union — this queue is
        // generic over arbitrary payload types, so bypass that inference here;
        // the runtime call shape (name: string, data: T) is unaffected.
        const queue = bullQueue as unknown as { add(name: string, data: T): Promise<unknown> };
        await queue.add(name, data);
      } else {
        // Runs after the response is sent, but the caller (an API route)
        // still gets to respond immediately, matching real-queue semantics.
        // Must be called synchronously within the request's execution for
        // Next to associate it with the right request — enqueue() is always
        // awaited directly from a route handler, so this holds.
        after(() =>
          handler(data).catch((err) => {
            console.error(`[queue:${name}] (in-process) job failed:`, err);
          }),
        );
      }
    },
  };
}
