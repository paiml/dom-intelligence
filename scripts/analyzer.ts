import { BaseExtractor } from "./extractors/base-extractor.ts";
import { IdealistaExtractor } from "./extractors/idealista-extractor.ts";
// import { IdealistaHumanExtractor } from "./extractors/idealista-human-extractor.ts"; // For future use
import { FotocasaExtractor } from "./extractors/fotocasa-extractor.ts";
import { HabitacliaExtractor } from "./extractors/habitaclia-extractor.ts";
import { LucasFoxExtractor } from "./extractors/lucasfox-extractor.ts";
import { QuorumConsensus } from "./lib/quorum.ts";
import { RateLimiter } from "./lib/rate-limiter.ts";
import { LRUCache } from "./lib/cache.ts";
import { AnalysisReport, DOMData, PropertyListing } from "./lib/schema.ts";

export class DOMAnalyzer {
  private readonly extractors: Map<string, BaseExtractor>;
  private readonly quorum: QuorumConsensus;
  private readonly rateLimiter: RateLimiter;
  private readonly cache: LRUCache<string, DOMData>;

  constructor() {
    const rateLimitConfig = { requestsPerSecond: 2, maxBurstSize: 5 };
    const userAgent = "DOM-Intelligence/1.0";

    this.extractors = new Map<string, BaseExtractor>([
      ["idealista", new IdealistaExtractor(rateLimitConfig, userAgent)],
      ["fotocasa", new FotocasaExtractor(rateLimitConfig, userAgent)],
      ["habitaclia", new HabitacliaExtractor(rateLimitConfig, userAgent)],
      ["lucasfox", new LucasFoxExtractor(rateLimitConfig, userAgent)],
    ]);

    this.quorum = new QuorumConsensus({
      portal_metadata: 0.4,
      google_cache: 0.3,
      wayback_machine: 0.2,
      html_analysis: 0.1,
      api_response: 0.35,
    });

    this.rateLimiter = new RateLimiter({
      requestsPerSecond: 10,
      maxBurstSize: 20,
    });

    this.cache = new LRUCache<string, DOMData>(1000, 3600000); // 1 hour TTL
  }

  /**
   * Main analysis entry point - orchestrates multiple extractors
   */
  async analyzeListing(listing: PropertyListing): Promise<AnalysisReport> {
    const startTime = performance.now();

    // Check cache first
    const cacheKey = this.getCacheKey(listing);
    const cached = this.cache.get(cacheKey);
    if (cached) {
      return {
        listing,
        result: {
          consensusDOM: cached.currentDOM,
          confidence: cached.confidence,
          sources: [cached],
          algorithm: "cached_result",
          divergence: 0,
          timestamp: new Date(),
        },
        extractorResults: [cached],
        processingTime: performance.now() - startTime,
        cacheHit: true,
      };
    }

    // Determine which extractors to use based on URL
    const applicableExtractors = this.selectExtractors(listing.url);

    if (applicableExtractors.length === 0) {
      throw new Error(`No suitable extractors found for URL: ${listing.url}`);
    }

    // Extract DOM data from all applicable sources
    const extractorResults = await this.runExtractors(applicableExtractors, listing);

    // Filter out failed extractions
    const validResults = extractorResults.filter((result) => result !== null);

    if (validResults.length < 2) {
      // Single source fallback
      if (validResults.length === 1) {
        const result = validResults[0]!;
        this.cache.set(cacheKey, result);

        return {
          listing,
          result: {
            consensusDOM: result.currentDOM,
            confidence: Math.max(result.confidence - 20, 30), // Penalize single source
            sources: validResults,
            algorithm: "single_source_fallback",
            divergence: 0,
            timestamp: new Date(),
          },
          extractorResults: validResults,
          processingTime: performance.now() - startTime,
          cacheHit: false,
        };
      }

      throw new Error("Insufficient valid extraction results for consensus");
    }

    // Calculate consensus using quorum algorithm
    const quorumResult = this.quorum.calculateDOM(validResults);

    // Cache the consensus result
    const consensusData: DOMData = {
      listingId: listing.id,
      firstSeen: this.findEarliestDate(validResults.map((r) => r.firstSeen)),
      lastModified: this.findLatestDate(
        validResults.map((r) => r.lastModified).filter(Boolean) as Date[],
      ),
      currentDOM: quorumResult.consensusDOM,
      priceHistory: this.mergePriceHistories(validResults),
      confidence: quorumResult.confidence,
      source: "portal_metadata",
      metadata: this.mergeMetadata(validResults),
    };

    this.cache.set(cacheKey, consensusData);

    return {
      listing,
      result: quorumResult,
      extractorResults: validResults,
      processingTime: performance.now() - startTime,
      cacheHit: false,
    };
  }

  /**
   * Batch analysis for multiple listings
   */
  async analyzeListings(listings: PropertyListing[]): Promise<AnalysisReport[]> {
    const results: AnalysisReport[] = [];

    for (const listing of listings) {
      try {
        await this.rateLimiter.acquire();
        const report = await this.analyzeListing(listing);
        results.push(report);
      } catch (error: unknown) {
        console.error(`Failed to analyze listing ${listing.id}:`, (error as Error).message);

        // Create error report
        results.push({
          listing,
          result: {
            consensusDOM: -1,
            confidence: 0,
            sources: [],
            algorithm: "error",
            divergence: 100,
            timestamp: new Date(),
          },
          extractorResults: [],
          processingTime: 0,
          cacheHit: false,
          error: (error as Error).message,
        });
      }
    }

    return results;
  }

  /**
   * Validate extractor health
   */
  async validateExtractors(): Promise<Record<string, boolean>> {
    const results: Record<string, boolean> = {};

    for (const [name, extractor] of this.extractors) {
      try {
        results[name] = await extractor.validateSource();
      } catch {
        results[name] = false;
      }
    }

    return results;
  }

  /**
   * Get analysis statistics
   */
  getStatistics(): Record<string, number> {
    return {
      cacheSize: this.cache.size,
      cacheHitRate: this.cache.getHitRate(),
      extractorCount: this.extractors.size,
      rateLimiterTokens: this.rateLimiter.getAvailableTokens(),
    };
  }

  private selectExtractors(url: string): Array<{ name: string; extractor: BaseExtractor }> {
    const extractors: Array<{ name: string; extractor: BaseExtractor }> = [];

    for (const [name, extractor] of this.extractors) {
      const domain = this.extractDomain(url);
      const extractorDomain = this.getExtractorDomain(name);

      if (domain.includes(extractorDomain)) {
        extractors.push({ name, extractor });
      }
    }

    return extractors;
  }

  private async runExtractors(
    extractors: Array<{ name: string; extractor: BaseExtractor }>,
    listing: PropertyListing,
  ): Promise<(DOMData | null)[]> {
    const promises = extractors.map(async ({ name, extractor }) => {
      try {
        await this.rateLimiter.acquire();
        return await extractor.extractDOM(listing);
      } catch (error: unknown) {
        console.warn(
          `Extractor ${name} failed for listing ${listing.id}:`,
          (error as Error).message,
        );
        return null;
      }
    });

    return await Promise.all(promises);
  }

  private extractDomain(url: string): string {
    try {
      return new URL(url).hostname.toLowerCase();
    } catch {
      return url.toLowerCase();
    }
  }

  private getExtractorDomain(extractorName: string): string {
    const domains: Record<string, string> = {
      idealista: "idealista.com",
      fotocasa: "fotocasa.es",
      habitaclia: "habitaclia.com",
      lucasfox: "lucasfox.com",
    };

    return domains[extractorName] || "";
  }

  private getCacheKey(listing: PropertyListing): string {
    // In test mode, use a stable cache key
    const dateKey = Deno.env.get("TEST_MODE") === "true" 
      ? "2024-08-20" 
      : new Date().toISOString().split("T")[0];
    return `${listing.id}_${listing.url}_${dateKey}`;
  }

  private findEarliestDate(dates: Date[]): Date {
    const validDates = dates.filter((d) => d instanceof Date && !isNaN(d.getTime()));
    if (validDates.length === 0) {
      const fallback = new Date();
      fallback.setDate(fallback.getDate() - 30);
      return fallback;
    }

    return validDates.reduce((earliest, date) => date < earliest ? date : earliest);
  }

  private findLatestDate(dates: Date[]): Date | undefined {
    const validDates = dates.filter((d) => d instanceof Date && !isNaN(d.getTime()));
    if (validDates.length === 0) return undefined;

    return validDates.reduce((latest, date) => date > latest ? date : latest);
  }

  private mergePriceHistories(
    results: DOMData[],
  ): Array<{ date: Date; price: number; change: number }> {
    const allPrices: Array<{ date: Date; price: number; change: number }> = [];

    for (const result of results) {
      if (result.priceHistory) {
        allPrices.push(...result.priceHistory);
      }
    }

    // Sort by date and remove duplicates
    const uniquePrices = allPrices
      .sort((a, b) => a.date.getTime() - b.date.getTime())
      .filter((price, index, arr) =>
        index === 0 || arr[index - 1]!.date.getTime() !== price.date.getTime()
      );

    return uniquePrices;
  }

  private mergeMetadata(results: DOMData[]): Record<string, unknown> {
    const merged: Record<string, unknown> = {};

    for (const result of results) {
      if (result.metadata) {
        Object.assign(merged, result.metadata);
      }
    }

    return merged;
  }
}
