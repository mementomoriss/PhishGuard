import "server-only";

const LOCAL_BACKEND_URL = "http://127.0.0.1:8000";
const MEGABYTE = 1024 * 1024;

/** Vercel functions reject request bodies over 4.5 MB before our code runs. */
const VERCEL_UPLOAD_LIMIT_MB = 4;
/** The limit the backend enforces in POST /analyze. */
const BACKEND_UPLOAD_LIMIT_MB = 10;

export interface ServerConfig {
  /** Null when no usable address is configured. */
  backendUrl: string | null;
  readTimeoutMs: number;
  analyzeTimeoutMs: number;
  maxUploadBytes: number;
}

type Environment = Record<string, string | undefined>;

function positiveNumber(value: string | undefined, fallback: number): number {
  const parsed = Number(value);
  return value !== undefined && Number.isFinite(parsed) && parsed > 0 ? parsed : fallback;
}

function resolveBackendUrl(env: Environment): string | null {
  const configured = env.BACKEND_API_URL?.trim();
  const candidate = configured || (env.VERCEL ? undefined : LOCAL_BACKEND_URL);
  if (!candidate) return null;

  try {
    const url = new URL(candidate);
    if (url.protocol !== "http:" && url.protocol !== "https:") return null;
    return url.origin + url.pathname.replace(/\/+$/, "");
  } catch {
    return null;
  }
}

export function readServerConfig(env: Environment = process.env): ServerConfig {
  const uploadLimitMb = env.VERCEL ? VERCEL_UPLOAD_LIMIT_MB : BACKEND_UPLOAD_LIMIT_MB;

  return {
    backendUrl: resolveBackendUrl(env),
    readTimeoutMs: positiveNumber(env.BACKEND_READ_TIMEOUT_MS, 8_000),
    analyzeTimeoutMs: positiveNumber(env.BACKEND_ANALYZE_TIMEOUT_MS, 110_000),
    maxUploadBytes: Math.floor(positiveNumber(env.MAX_UPLOAD_MB, uploadLimitMb) * MEGABYTE),
  };
}
