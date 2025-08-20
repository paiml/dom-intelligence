import { assertEquals, assertRejects, describe, it, beforeEach, afterEach } from "../../deps.ts";
import { DOMAnalyzer } from "../../scripts/analyzer.ts";
import { PropertyListing } from "../../scripts/lib/schema.ts";
import { enableMockMode, disableMockMode } from "../test-setup.ts";

describe("DOMAnalyzer", () => {
  let analyzer: DOMAnalyzer;
  
  beforeEach(() => {
    enableMockMode();
    analyzer = new DOMAnalyzer();
  });
  
  afterEach(() => {
    disableMockMode();
  });

  const createMockListing = (url: string): PropertyListing => ({
    id: "test-123",
    url,
    portal: "idealista" as const,
    referenceNumber: "REF-123",
    price: 350000,
    pricePerSqm: 2500,
    location: "Madrid, Centro",
    address: "Calle Test, 123",
    extractedAt: new Date(),
  });

  it("should validate all extractors", async () => {
    const results = await analyzer.validateExtractors();

    assertEquals(typeof results, "object");
    assertEquals(typeof results.idealista, "boolean");
    assertEquals(typeof results.fotocasa, "boolean");
    assertEquals(typeof results.habitaclia, "boolean");
  });

  it("should return statistics", () => {
    const stats = analyzer.getStatistics();

    assertEquals(typeof stats.cacheSize, "number");
    assertEquals(typeof stats.extractorCount, "number");
    assertEquals(stats.extractorCount, 4);
  });

  it("should handle unknown portal URL", async () => {
    const listing = createMockListing("https://unknown-portal.com/property/123");

    await assertRejects(
      () => analyzer.analyzeListing(listing),
      Error,
      "No suitable extractors found for URL",
    );
  });

  it("should analyze Idealista listing", async () => {
    const listing = createMockListing("https://www.idealista.com/inmueble/123/");

    // With mock mode enabled, this should work
    const result = await analyzer.analyzeListing(listing);

    assertEquals(result.listing.id, listing.id);
    assertEquals(typeof result.result.consensusDOM, "number");
    assertEquals(typeof result.result.confidence, "number");
    assertEquals(typeof result.processingTime, "number");
    assertEquals(typeof result.cacheHit, "boolean");
    
    // Check that we got reasonable DOM value from mock data
    // Mock data has dates from July 2024, so DOM should be around 35-45 days
    assertEquals(result.result.consensusDOM > 0, true);
  });

  it("should handle batch analysis", async () => {
    const listings = [
      createMockListing("https://www.idealista.com/inmueble/123/"),
      createMockListing("https://www.fotocasa.es/es/comprar/vivienda/madrid/456/"),
    ];

    const results = await analyzer.analyzeListings(listings);

    assertEquals(results.length, 2);
    assertEquals(results[0]!.listing.id, "test-123");
    assertEquals(results[1]!.listing.id, "test-123");
    
    // Both should succeed with mock data
    assertEquals(results[0]!.error, undefined);
    assertEquals(results[1]!.error, undefined);
  });

  it("should handle cache functionality", async () => {
    const listing = createMockListing("https://www.idealista.com/inmueble/123/");

    // First call should not be cached
    const result1 = await analyzer.analyzeListing(listing);
    assertEquals(result1.cacheHit, false);

    // Second call should be cached
    const result2 = await analyzer.analyzeListing(listing);
    assertEquals(result2.cacheHit, true);
    
    // Cached result should be identical
    assertEquals(result2.result.consensusDOM, result1.result.consensusDOM);
  });
});
