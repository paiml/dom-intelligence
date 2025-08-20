import { assertEquals, describe, it } from "../../deps.ts";
import { RateLimiter } from "../../scripts/lib/rate-limiter.ts";

describe("RateLimiter", () => {
  it("should allow requests within rate limit", () => {
    const rateLimiter = new RateLimiter({
      requestsPerSecond: 10,
      maxBurstSize: 5,
    });

    // Should be able to make requests up to burst size
    assertEquals(rateLimiter.tryAcquire(), true);
    assertEquals(rateLimiter.tryAcquire(), true);
    assertEquals(rateLimiter.tryAcquire(), true);
  });

  it("should block requests when rate limited", () => {
    const rateLimiter = new RateLimiter({
      requestsPerSecond: 1,
      maxBurstSize: 2,
    });

    // Use up all tokens
    assertEquals(rateLimiter.tryAcquire(), true);
    assertEquals(rateLimiter.tryAcquire(), true);

    // Should be rate limited now
    assertEquals(rateLimiter.tryAcquire(), false);
  });

  it("should refill tokens over time", async () => {
    const rateLimiter = new RateLimiter({
      requestsPerSecond: 10, // Fast refill for testing
      maxBurstSize: 1,
    });

    // Use the only token
    assertEquals(rateLimiter.tryAcquire(), true);
    assertEquals(rateLimiter.tryAcquire(), false);

    // Wait for refill
    await new Promise((resolve) => setTimeout(resolve, 150));

    // Should have token available now
    assertEquals(rateLimiter.tryAcquire(), true);
  });

  it("should track token count accurately", () => {
    const rateLimiter = new RateLimiter({
      requestsPerSecond: 1,
      maxBurstSize: 5,
    });

    assertEquals(rateLimiter.getTokens(), 5);

    rateLimiter.tryAcquire();
    assertEquals(rateLimiter.getTokens(), 4);

    rateLimiter.tryAcquire();
    assertEquals(rateLimiter.getTokens(), 3);
  });

  it("should respect burst capacity", () => {
    const rateLimiter = new RateLimiter({
      requestsPerSecond: 100,
      maxBurstSize: 3,
    });

    // Even with high RPS, should only allow burst size
    assertEquals(rateLimiter.getTokens(), 3);
  });
});
