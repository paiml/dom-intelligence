/**
 * Token bucket rate limiter implementation
 * Provides smooth rate limiting with burst capacity
 */
export interface RateLimitConfig {
  requestsPerSecond: number;
  maxBurstSize: number;
  retryAfter?: number;
}

// Legacy alias
export type { RateLimitConfig as RateLimitingConfig };

export class RateLimiter {
  private tokens: number;
  private lastRefill: number;
  private readonly config: RateLimitConfig;

  constructor(config: RateLimitConfig) {
    this.config = config;
    this.tokens = config.maxBurstSize;
    this.lastRefill = Date.now();
  }

  /**
   * Acquire a token from the bucket
   * Blocks until a token becomes available
   */
  async acquire(): Promise<void> {
    this.refill();

    while (this.tokens < 1) {
      const waitTime = 1000 / this.config.requestsPerSecond;
      await new Promise((resolve) => setTimeout(resolve, waitTime));
      this.refill();
    }

    this.tokens--;
  }

  /**
   * Try to acquire a token without blocking
   * Returns true if successful, false if rate limited
   */
  tryAcquire(): boolean {
    this.refill();

    if (this.tokens >= 1) {
      this.tokens--;
      return true;
    }

    return false;
  }

  /**
   * Get current token count
   */
  getTokens(): number {
    this.refill();
    return this.tokens;
  }

  /**
   * Get available token count (alias for getTokens)
   */
  getAvailableTokens(): number {
    return this.getTokens();
  }

  /**
   * Refill tokens based on elapsed time
   */
  private refill(): void {
    const now = Date.now();
    const elapsed = now - this.lastRefill;
    const tokensToAdd = (elapsed / 1000) * this.config.requestsPerSecond;

    this.tokens = Math.min(
      this.config.maxBurstSize,
      this.tokens + tokensToAdd,
    );

    this.lastRefill = now;
  }
}
