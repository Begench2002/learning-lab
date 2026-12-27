export interface RateLimitResult {
  allowed: boolean;
  limit: number;
  remaining: number;
  retryAfterSeconds: number;
}

const MAX_TRACKED_KEYS = 10_000;

export class RateLimiter {
  private readonly hits = new Map<string, number[]>();

  constructor(
    private readonly windowMs: number,
    private readonly now: () => number = () => Date.now(),
  ) {}

  consume(bucket: string, clientKey: string, limit: number): RateLimitResult {
    if (limit <= 0 || this.windowMs <= 0) {
      return { allowed: true, limit: 0, remaining: 0, retryAfterSeconds: 0 };
    }

    const currentTime = this.now();
    const cutoff = currentTime - this.windowMs;
    const key = `${bucket}:${clientKey}`;
    const existing = this.hits.get(key);
    const active = existing ? existing.filter((timestamp) => timestamp > cutoff) : [];

    if (active.length >= limit) {
      this.hits.set(key, active);
      const oldest = active[0] ?? currentTime;
      const retryAfterMs = Math.max(1000, oldest + this.windowMs - currentTime);
      return {
        allowed: false,
        limit,
        remaining: 0,
        retryAfterSeconds: Math.ceil(retryAfterMs / 1000),
      };
    }

    active.push(currentTime);
    if (!this.hits.has(key) && this.hits.size >= MAX_TRACKED_KEYS) {
      this.prune(cutoff);
      if (this.hits.size >= MAX_TRACKED_KEYS) {
        const oldestKey = this.hits.keys().next().value;
        if (oldestKey !== undefined) {
          this.hits.delete(oldestKey);
        }
      }
    }
    this.hits.set(key, active);

    return {
      allowed: true,
      limit,
      remaining: Math.max(0, limit - active.length),
      retryAfterSeconds: 0,
    };
  }

  private prune(cutoff: number): void {
    for (const [key, timestamps] of this.hits) {
      const active = timestamps.filter((timestamp) => timestamp > cutoff);
      if (active.length === 0) {
        this.hits.delete(key);
      } else {
        this.hits.set(key, active);
      }
    }
  }
}
