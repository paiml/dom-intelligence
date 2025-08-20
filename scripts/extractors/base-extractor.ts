import { DOMData, PropertyListing } from "../lib/schema.ts";
import { RateLimitConfig, RateLimiter } from "../lib/rate-limiter.ts";

export abstract class BaseExtractor {
  protected rateLimiter: RateLimiter;
  protected userAgent: string;

  constructor(rateLimit: RateLimitConfig, userAgent: string) {
    this.rateLimiter = new RateLimiter(rateLimit);
    this.userAgent = userAgent;
  }

  abstract extractDOM(listing: PropertyListing): Promise<DOMData>;
  abstract validateSource(): Promise<boolean>;
  abstract getName(): string;

  protected async fetchWithRetry(
    url: string,
    maxRetries = 3,
  ): Promise<Response> {
    await this.rateLimiter.acquire();

    for (let i = 0; i < maxRetries; i++) {
      try {
        const response = await fetch(url, {
          headers: {
            "User-Agent": this.userAgent,
            "Accept": "text/html,application/xhtml+xml",
            "Accept-Language": "es-ES,es;q=0.9,en;q=0.8",
            "Cache-Control": "no-cache",
          },
        });

        if (response.ok) return response;

        if (response.status === 429) {
          // Consume the response body to prevent leaks
          await response.text();
          const retryAfter = parseInt(
            response.headers.get("Retry-After") ?? "60",
          );
          await new Promise((r) => setTimeout(r, retryAfter * 1000));
          continue;
        }

        // Consume the response body to prevent leaks
        await response.text();
        throw new Error(`HTTP ${response.status}: ${response.statusText}`);
      } catch (error) {
        if (i === maxRetries - 1) throw error;
        await new Promise((r) => setTimeout(r, Math.pow(2, i) * 1000));
      }
    }

    throw new Error("Max retries exceeded");
  }
}
