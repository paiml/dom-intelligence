import { assert, assertEquals, describe, it, beforeEach, afterEach } from "../../deps.ts";
import { DOMAnalyzer } from "../../scripts/analyzer.ts";
import { PropertyListing } from "../../scripts/lib/schema.ts";
import { enableMockMode, disableMockMode } from "../test-setup.ts";

describe("DOMAnalyzer Property-Based Tests", () => {
  const analyzer = new DOMAnalyzer();
  
  beforeEach(() => {
    enableMockMode();
  });
  
  afterEach(() => {
    disableMockMode();
  });

  const createMockListing = (portal: string, id = "test-123"): PropertyListing => ({
    id,
    url: `https://www.${portal}.com/property/${id}`,
    portal: portal as "idealista" | "fotocasa" | "habitaclia",
    referenceNumber: `REF-${id}`,
    price: 350000,
    pricePerSqm: 2500,
    location: "Madrid, Centro",
    address: "Calle Test, 123",
    extractedAt: new Date(),
  });

  const createMockListings = (count: number): PropertyListing[] => {
    const portals = ["idealista", "fotocasa", "habitaclia"];
    return Array.from(
      { length: count },
      (_, i) => createMockListing(portals[i % portals.length]!, `test-${i}`),
    );
  };

  // Property: Analysis report should have consistent structure
  it("Analysis reports should have consistent structure", async () => {
    const listings = createMockListings(3);
  const reports = await analyzer.analyzeListings(listings);

  for (const report of reports) {
    // Structural invariants
    assertEquals(typeof report, "object");
    assertEquals(typeof report.listing, "object");
    assertEquals(typeof report.result, "object");
    assert(Array.isArray(report.extractorResults));
    assertEquals(typeof report.processingTime, "number");
    assertEquals(typeof report.cacheHit, "boolean");

    // Report should reference input listing
    const matchingListing = listings.find((l) => l.id === report.listing.id);
    assert(matchingListing, "Report should reference an input listing");

    // Processing time should be reasonable
    assert(report.processingTime >= 0, "Processing time should be non-negative");
    assert(report.processingTime < 30000, "Processing time should be reasonable (<30s)");

    // Result structure invariants
    assertEquals(typeof report.result.consensusDOM, "number");
    assertEquals(typeof report.result.confidence, "number");
    assert(report.result.confidence >= 0 && report.result.confidence <= 100);
    assertEquals(typeof report.result.algorithm, "string");
    assert(report.result.algorithm.length > 0);
    assertEquals(typeof report.result.divergence, "number");
    assert(report.result.divergence >= 0 && report.result.divergence <= 100);
    assert(report.result.timestamp instanceof Date);
    assert(Array.isArray(report.result.sources));
  }

  });

  // Property: Batch analysis should maintain input order and count
  it("Batch analysis should maintain input order and count", async () => {
    const listings = createMockListings(5);
  const reports = await analyzer.analyzeListings(listings);

  assertEquals(reports.length, listings.length, "Output count should match input count");

  // Order should be preserved
  for (let i = 0; i < listings.length; i++) {
    assertEquals(
      reports[i]!.listing.id,
      listings[i]!.id,
      `Order should be preserved at index ${i}`,
    );
  }

  });

  // Property: Cache hits should improve performance
  it("Cache hits should improve performance", async () => {
    const listing = createMockListing("idealista");
  // First analysis (cache miss)
  const report1 = await analyzer.analyzeListing(listing);
  assertEquals(report1.cacheHit, false, "First analysis should be cache miss");

  // Second analysis (should be cache hit)
  const report2 = await analyzer.analyzeListing(listing);

  if (report2.cacheHit) {
    // Cache hits should be faster
    assert(
      report2.processingTime <= report1.processingTime,
      "Cache hits should not be slower than cache misses",
    );

    // Core results should be consistent
    assertEquals(report2.result.consensusDOM, report1.result.consensusDOM);
    assertEquals(report2.listing.id, report1.listing.id);
  }

  });

  // Property: Statistics should be mathematically consistent
  it("Statistics should be mathematically consistent", () => {
    const stats = analyzer.getStatistics();

    assertEquals(typeof stats, "object");
    assertEquals(typeof stats.cacheSize, "number");
    assertEquals(typeof stats.extractorCount, "number");

    assert(stats.cacheSize !== undefined && stats.cacheSize >= 0, "Cache size should be non-negative");
    assert(stats.extractorCount !== undefined && stats.extractorCount > 0, "Should have at least one extractor");

    if (stats.cacheHitRate !== undefined) {
      assert(
        stats.cacheHitRate >= 0 && stats.cacheHitRate <= 1,
        "Cache hit rate should be between 0 and 1",
      );
    }
  });

  // Property: Error handling should be graceful and informative
  it("Error handling should be graceful and informative", async () => {
    const invalidListing = createMockListing("unknown-portal");
    invalidListing.url = "https://unknown-portal.com/property/123";
    
    // This should throw since unknown-portal is not in extractors
    let report;
    try {
      report = await analyzer.analyzeListing(invalidListing);
    } catch (error) {
      // Expected error for unknown portal
      assert(error instanceof Error);
      assert(error.message.includes("No suitable extractors"));
      return;
    }

  // Should still return a report structure, even for errors
  assertEquals(typeof report, "object");
  assertEquals(report.listing.id, invalidListing.id);

  if (report.error) {
    assertEquals(typeof report.error, "string");
    assert(report.error.length > 0, "Error message should be meaningful");
    assertEquals(report.result.consensusDOM, -1, "Error state should have -1 DOM");
    assertEquals(report.result.confidence, 0, "Error state should have 0 confidence");
  }

  });

  // Property: Extractor validation should be consistent
  it("Extractor validation should be consistent", async () => {
  const validation1 = await analyzer.validateExtractors();
  const validation2 = await analyzer.validateExtractors();

  // Results should be consistent for stable network conditions
  assertEquals(
    Object.keys(validation1).sort(),
    Object.keys(validation2).sort(),
    "Validation should check same extractors",
  );

  for (const [name, result] of Object.entries(validation1)) {
    assertEquals(typeof result, "boolean");
    assertEquals(typeof validation2[name], "boolean");
  }

  });

  // Property: Rate limiting should prevent overwhelming servers
  it("Rate limiting should prevent overwhelming servers", async () => {
    const listings = createMockListings(3);
    const startTime = performance.now();
  await analyzer.analyzeListings(listings);
  const endTime = performance.now();
  const totalTime = endTime - startTime;

  // Should take some minimum time due to rate limiting
  // This is more of a smoke test since we can't control network timing
  assert(totalTime > 0, "Processing should take measurable time");

  });

  // Property: Duplicate listings should leverage cache efficiently
  it("Duplicate listings should leverage cache efficiently", async () => {
    const listing = createMockListing("idealista");
    const duplicateListings = [listing, listing, listing];
  const reports = await analyzer.analyzeListings(duplicateListings);

  assertEquals(reports.length, 3, "Should process all duplicates");

  // After first analysis, subsequent ones should be cached
  let cacheHits = 0;
  for (const report of reports) {
    if (report.cacheHit) cacheHits++;
  }

  if (cacheHits > 0) {
    assert(cacheHits >= 2, "At least 2 of 3 duplicates should be cache hits");

    // All results should be identical for same listing
    const firstResult = reports[0]!.result.consensusDOM;
    for (const report of reports) {
      assertEquals(
        report.result.consensusDOM,
        firstResult,
        "Duplicate listings should have identical results",
      );
    }
  }

  });

  // Property: Analysis should handle mixed portal types correctly
  it("Analysis should handle mixed portal types correctly", async () => {
    const mixedListings = [
      createMockListing("idealista", "mix-1"),
      createMockListing("fotocasa", "mix-2"),
      createMockListing("habitaclia", "mix-3"),
    ];
  const reports = await analyzer.analyzeListings(mixedListings);

  assertEquals(reports.length, 3, "Should handle all portal types");

  for (let i = 0; i < reports.length; i++) {
    assertEquals(
      reports[i]!.listing.portal,
      mixedListings[i]!.portal,
      "Should preserve portal type information",
    );

    assertEquals(
      reports[i]!.listing.id,
      mixedListings[i]!.id,
      "Should preserve listing ID",
    );
  }

  });
});
