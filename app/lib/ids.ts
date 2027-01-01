const CROCKFORD = "0123456789ABCDEFGHJKMNPQRSTVWXYZ";

/** Crockford ULID. Timestamp is milliseconds; entropy is 80 bits. */
export function createId(now = Date.now()): string {
  let time = now;
  let timePart = "";
  for (let i = 0; i < 10; i += 1) {
    timePart = CROCKFORD[time % 32] + timePart;
    time = Math.floor(time / 32);
  }

  const bytes = new Uint8Array(16);
  crypto.getRandomValues(bytes);
  let entropy = "";
  for (let i = 0; i < 16; i += 1) {
    entropy += CROCKFORD[bytes[i]! % 32];
  }
  return timePart + entropy;
}

export function nowIso(date = new Date()): string {
  return date.toISOString();
}
