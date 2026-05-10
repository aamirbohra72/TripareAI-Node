/**
 * Detect common "dependency not running" failures so the API can return 503 + hints.
 */
export function isTemporalUnavailableError(err: unknown): boolean {
  const msg = err instanceof Error ? err.message : String(err);
  return (
    /UNAVAILABLE|DEADLINE_EXCEEDED|Failed to connect before the deadline|Connection refused|ECONNREFUSED|tcp connect error|actively refused|TransportError|ConnectError|tonic::transport/i.test(
      msg,
    )
  );
}

export function isRedisUnavailableError(err: unknown): boolean {
  const msg = err instanceof Error ? err.message : String(err);
  return /Redis|ECONNREFUSED|ENOTFOUND|6379|Connection is closed/i.test(msg);
}
