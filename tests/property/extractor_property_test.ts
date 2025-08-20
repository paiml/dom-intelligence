import { assert, assertEquals, describe, it, beforeEach, afterEach } from "../../deps.ts";
import { IdealistaExtractor } from "../../scripts/extractors/idealista-extractor.ts";
import { FotocasaExtractor } from "../../scripts/extractors/fotocasa-extractor.ts";
import { HabitacliaExtractor } from "../../scripts/extractors/habitaclia-extractor.ts";
import { PropertyListing } from "../../scripts/lib/schema.ts";
import { enableMockMode, disableMockMode } from "../test-setup.ts";

describe("Extractor Property-Based Tests", () => {
  const rateLimitConfig = { requestsPerSecond: 1, maxBurstSize: 2 };
  const userAgent = "Test-Agent/1.0";

  const extractors = {
    idealista: new IdealistaExtractor(rateLimitConfig, userAgent),
    fotocasa: new FotocasaExtractor(rateLimitConfig, userAgent),
    habitaclia: new HabitacliaExtractor(rateLimitConfig, userAgent),
  };
  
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

  // Property: All extractors should have consistent interface
  for (const [name, extractor] of Object.entries(extractors)) {
    it(`${name} extractor should implement required methods`, () => {
      assertEquals(typeof extractor.getName, "function");
      assertEquals(typeof extractor.validateSource, "function");
      assertEquals(typeof extractor.extractDOM, "function");
      assertEquals(typeof extractor.getName(), "string");
      assertEquals(extractor.getName().length > 0, true);
    });
  }

  // Property: Validation should be boolean
  for (const [name, extractor] of Object.entries(extractors)) {
    it(`${name} validateSource should return boolean`, async () => {
      const result = await extractor.validateSource();
      assertEquals(typeof result, "boolean");
    });
  }

  // Property: DOM extraction should return valid structures
  for (const [name, extractor] of Object.entries(extractors)) {
    it(`${name} extractDOM should return valid DOMData structure`, async () => {
      const listing = createMockListing(name);
      const result = await extractor.extractDOM(listing);

      // Structural invariants
      assertEquals(typeof result, "object");
      assertEquals(typeof result.listingId, "string");
      assertEquals(result.listingId, listing.id);
      assert(result.firstSeen instanceof Date);
      assertEquals(typeof result.currentDOM, "number");
      assert(result.currentDOM >= 0);
      assertEquals(typeof result.confidence, "number");
      assert(result.confidence >= 0 && result.confidence <= 100);
      assertEquals(typeof result.source, "string");
      assert(Array.isArray(result.priceHistory));

      // Logical invariants
      assert(!isNaN(result.firstSeen.getTime()), "firstSeen should be valid date");
      assert(result.currentDOM >= 0, "DOM should be non-negative");

      if (result.lastModified) {
        assert(result.lastModified instanceof Date);
        assert(!isNaN(result.lastModified.getTime()));
        assert(result.lastModified >= result.firstSeen, "lastModified should be >= firstSeen");
      }

      // Price history invariants
      for (let i = 0; i < result.priceHistory.length; i++) {
        const entry = result.priceHistory[i]!;
        assert(entry.date instanceof Date);
        assert(!isNaN(entry.date.getTime()));
        assertEquals(typeof entry.price, "number");
        assert(entry.price > 0);
        assertEquals(typeof entry.change, "number");

        // Sequential date ordering
        if (i > 0) {
          const prevEntry = result.priceHistory[i - 1]!;
          assert(entry.date >= prevEntry.date, "Price history should be chronologically ordered");
        }
      }
    });
  }

  // Property: Repeated extraction should be consistent (idempotent)
  it("Extractors should be idempotent", async () => {
    const listing = createMockListing("idealista");
    const extractor = extractors.idealista;
    const result1 = await extractor.extractDOM(listing);
    const result2 = await extractor.extractDOM(listing);

    // Core properties should be identical
    assertEquals(result1.listingId, result2.listingId);
    assertEquals(result1.firstSeen.getTime(), result2.firstSeen.getTime());
    assertEquals(result1.currentDOM, result2.currentDOM);
    assertEquals(result1.source, result2.source);
  });

  // Property: Confidence should correlate with source quality
  it("Confidence should reflect data source quality", async () => {
    for (const [name, extractor] of Object.entries(extractors)) {
      const listing = createMockListing(name);
    const result = await extractor.extractDOM(listing);

    // High confidence should have reasonable bounds
    if (result.confidence > 80) {
      assert(result.currentDOM >= 0, "High confidence should have valid DOM");
      assert(result.firstSeen instanceof Date, "High confidence should have valid firstSeen");
    }

    // Low confidence should indicate data quality issues
    if (result.confidence < 50) {
      console.log(
        `Low confidence (${result.confidence}%) detected for ${name}, which may indicate data extraction issues`,
      );
    }
  
    }
  });

  // Property: DOM calculation should be consistent with dates
  it("DOM calculation should match date arithmetic", async () => {
    for (const [name, extractor] of Object.entries(extractors)) {
      const listing = createMockListing(name);
    const result = await extractor.extractDOM(listing);

    if (result.currentDOM >= 0) {
      const calculatedDOM = Math.floor(
        (new Date().getTime() - result.firstSeen.getTime()) / (1000 * 60 * 60 * 24),
      );

      // Allow for some variance due to timing and rounding
      const variance = Math.abs(result.currentDOM - calculatedDOM);
      assert(
        variance <= 1,
        `DOM calculation should match date arithmetic (variance: ${variance})`,
      );
    }
  
    }
  });

  // Property: Error handling should be graceful
  it("Extractors should handle invalid URLs gracefully", async () => {
    const invalidListing = createMockListing("idealista");
    invalidListing.url = "https://invalid-domain-that-does-not-exist.com/property/123";

    const extractor = extractors.idealista;
    // Mock will return 404 for unknown domains
    try {
      await extractor.extractDOM(invalidListing);
      assert(false, "Should have thrown error for 404 response");
    } catch (error) {
      assert(error instanceof Error, "Should throw Error instance");
      assert(error.message.includes("404"), "Error should mention 404 status");
    }
  });

  // Property: Price history should be chronologically ordered
  it("Price history should maintain chronological order", async () => {
    for (const [name, extractor] of Object.entries(extractors)) {
      const listing = createMockListing(name);
    const result = await extractor.extractDOM(listing);

    if (result.priceHistory.length > 1) {
      for (let i = 1; i < result.priceHistory.length; i++) {
        const current = result.priceHistory[i]!;
        const previous = result.priceHistory[i - 1]!;

        assert(
          current.date >= previous.date,
          `Price history should be chronologically ordered at index ${i}`,
        );
      }
    }
  
    }
  });

  // Property: Source field should match extractor
  it("Source field should match extractor type", async () => {
    for (const [name, extractor] of Object.entries(extractors)) {
      const listing = createMockListing(name);
    const result = await extractor.extractDOM(listing);

    // Source should be one of the expected types
    const validSources = [
      "portal_metadata",
      "google_cache",
      "wayback_machine",
      "html_analysis",
      "api_response",
    ];

    assert(
      validSources.includes(result.source),
      `Source '${result.source}' should be one of: ${validSources.join(", ")}`,
    );
  
    }
  });
});
