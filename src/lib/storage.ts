/**
 * Storage abstraction with three drivers behind the same call sites:
 *  - "local": writes to a local directory (dev default — Vercel's
 *    filesystem is ephemeral/read-only in production, so this driver only
 *    works for local dev or a persistent-disk host).
 *  - "vercel-blob": Vercel's own object storage. Auto-selected when
 *    BLOB_READ_WRITE_TOKEN is set (Vercel injects this itself once a Blob
 *    store is attached to the project — nothing to copy by hand).
 *  - "s3": any S3-compatible object store (AWS S3, Cloudflare R2, Backblaze
 *    B2, MinIO, ...), for anyone not deploying on Vercel. Selected when
 *    S3_BUCKET is set and BLOB_READ_WRITE_TOKEN isn't — see .env.example.
 *
 * Every call site in the app goes through putFile/putJson/getFile/readJson,
 * so switching drivers never touches app code.
 */
import { mkdir, writeFile, readFile } from "fs/promises";
import path from "path";
import { randomUUID } from "crypto";

export interface StoredFile {
  key: string; // opaque identifier, stable across drivers — pass back to getFile
  url: string; // public-facing URL the app renders/links to
}

const DRIVER: "local" | "s3" | "vercel-blob" = process.env.BLOB_READ_WRITE_TOKEN
  ? "vercel-blob"
  : process.env.S3_BUCKET
    ? "s3"
    : "local";

// ---------------------------------------------------------------------------
// local driver
// ---------------------------------------------------------------------------
const LOCAL_ROOT = process.env.STORAGE_ROOT ?? "./public/uploads";
const LOCAL_PUBLIC_BASE = process.env.STORAGE_PUBLIC_BASE ?? "/uploads";

function resolveLocalRoot() {
  // turbopackIgnore: this is dev-only (the s3 driver is what production
  // uses), and without the hint Turbopack statically traces process.cwd()
  // as "could be anywhere" and bundles the entire project as a result.
  return path.isAbsolute(LOCAL_ROOT) ? LOCAL_ROOT : path.join(/* turbopackIgnore: true */ process.cwd(), LOCAL_ROOT);
}

// ---------------------------------------------------------------------------
// s3 driver (AWS S3, Cloudflare R2, or any S3-compatible endpoint)
// ---------------------------------------------------------------------------
let s3Client: import("@aws-sdk/client-s3").S3Client | null = null;

async function getS3Client() {
  if (s3Client) return s3Client;
  const { S3Client } = await import("@aws-sdk/client-s3");
  s3Client = new S3Client({
    region: process.env.S3_REGION || "auto",
    endpoint: process.env.S3_ENDPOINT, // set for R2 (https://<account>.r2.cloudflarestorage.com); omit for real AWS S3
    forcePathStyle: !!process.env.S3_ENDPOINT,
    credentials: {
      accessKeyId: process.env.S3_ACCESS_KEY_ID!,
      secretAccessKey: process.env.S3_SECRET_ACCESS_KEY!,
    },
  });
  return s3Client;
}

const S3_BUCKET = process.env.S3_BUCKET ?? "";
// public URL prefix for reading objects back — a custom domain / R2 public
// bucket URL, or CloudFront, etc. Required for the s3 driver.
const S3_PUBLIC_BASE = process.env.S3_PUBLIC_BASE_URL ?? "";

// ---------------------------------------------------------------------------
// shared API
// ---------------------------------------------------------------------------

/** Store a buffer under `folder/`, returning a generated key + url. */
export async function putFile(folder: string, buffer: Buffer, originalFilename: string): Promise<StoredFile> {
  const ext = path.extname(originalFilename) || "";
  const key = `${folder}/${randomUUID()}${ext}`;

  if (DRIVER === "vercel-blob") {
    const { put } = await import("@vercel/blob");
    // addRandomSuffix: false — `key` is already unique (randomUUID above).
    const blob = await put(key, buffer, { access: "public", addRandomSuffix: false });
    // The @vercel/blob SDK only addresses objects by their full url (there's
    // no bucket to scope a bare pathname to, unlike S3), so the key *is*
    // the url here — see getFile/keyFromUrl below.
    return { key: blob.url, url: blob.url };
  }

  if (DRIVER === "s3") {
    const { PutObjectCommand } = await import("@aws-sdk/client-s3");
    const client = await getS3Client();
    await client.send(new PutObjectCommand({ Bucket: S3_BUCKET, Key: key, Body: buffer }));
    return { key, url: `${S3_PUBLIC_BASE.replace(/\/$/, "")}/${key}` };
  }

  const fullPath = path.join(resolveLocalRoot(), key);
  await mkdir(path.dirname(fullPath), { recursive: true });
  await writeFile(fullPath, buffer);
  return { key, url: `${LOCAL_PUBLIC_BASE}/${key}` };
}

/** Store arbitrary JSON (e.g. StrokeLab per-frame landmark data). */
export async function putJson(folder: string, data: unknown): Promise<StoredFile> {
  const buffer = Buffer.from(JSON.stringify(data));
  return putFile(folder, buffer, "data.json");
}

/** Read a stored object back as a Buffer, by key (see keyFromUrl to derive one). */
export async function getFile(key: string): Promise<Buffer> {
  if (DRIVER === "vercel-blob") {
    // key is the object's full public url for this driver (see putFile) —
    // a plain fetch is all @vercel/blob offers for reading bytes back.
    const res = await fetch(key);
    if (!res.ok) throw new Error(`Vercel Blob fetch failed for ${key}: ${res.status}`);
    return Buffer.from(await res.arrayBuffer());
  }

  if (DRIVER === "s3") {
    const { GetObjectCommand } = await import("@aws-sdk/client-s3");
    const client = await getS3Client();
    const res = await client.send(new GetObjectCommand({ Bucket: S3_BUCKET, Key: key }));
    const bytes = await res.Body!.transformToByteArray();
    return Buffer.from(bytes);
  }
  return readFile(path.join(resolveLocalRoot(), key));
}

export async function readJson<T = unknown>(key: string): Promise<T> {
  const buffer = await getFile(key);
  return JSON.parse(buffer.toString("utf-8")) as T;
}

/** Strip the active driver's public URL prefix, returning the storage key. */
export function keyFromUrl(url: string): string {
  // vercel-blob's key is the full url itself — nothing to strip.
  if (DRIVER === "vercel-blob") return url;
  const base = DRIVER === "s3" ? S3_PUBLIC_BASE.replace(/\/$/, "") : LOCAL_PUBLIC_BASE;
  return url.startsWith(base) ? url.slice(base.length + 1) : url;
}

/** Local-driver-only: absolute filesystem path for a key. Not valid under the s3 driver. */
export function absolutePathForKey(key: string): string {
  return path.join(resolveLocalRoot(), key);
}
