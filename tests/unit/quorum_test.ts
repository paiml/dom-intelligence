import { assertEquals, describe, it } from "../../deps.ts";
import { QuorumConsensus } from "../../scripts/lib/quorum.ts";
import { DOMData } from "../../scripts/lib/schema.ts";

describe("QuorumConsensus", () => {
  const quorum = new QuorumConsensus();

  const createDOMData = (dom: number, source: string): DOMData => ({
    listingId: "test-123",
    firstSeen: new Date(),
    currentDOM: dom,
    priceHistory: [],
    confidence: 80,
    source: source as
      | "portal_metadata"
      | "google_cache"
      | "wayback_machine"
      | "html_analysis"
      | "api_response",
  });

  it("should calculate consensus from multiple sources", () => {
    const sources = [
      createDOMData(30, "portal_metadata"),
      createDOMData(32, "google_cache"),
      createDOMData(29, "wayback_machine"),
    ];

    const result = quorum.calculateDOM(sources);

    assertEquals(result.sources.length, 3);
    assertEquals(result.algorithm, "byzantine_median");
    assertEquals(typeof result.consensusDOM, "number");
    assertEquals(typeof result.confidence, "number");
  });

  it("should handle minimum source requirement", () => {
    const sources = [createDOMData(30, "portal_metadata")];

    try {
      quorum.calculateDOM(sources);
      assertEquals(false, true, "Should throw error for insufficient sources");
    } catch (error: unknown) {
      assertEquals((error as Error).message, "Minimum 2 sources required for quorum");
    }
  });

  it("should handle outlier filtering", () => {
    const sources = [
      createDOMData(10, "portal_metadata"),
      createDOMData(11, "google_cache"),
      createDOMData(12, "wayback_machine"),
      createDOMData(13, "html_analysis"),
    ];

    const result = quorum.calculateDOM(sources);

    // With no outliers, all sources should remain
    assertEquals(result.sources.length, 4);
    assertEquals(result.algorithm, "byzantine_median");
  });

  it("should calculate confidence based on agreement", () => {
    // Sources with good agreement
    const tightSources = [
      createDOMData(30, "portal_metadata"),
      createDOMData(31, "google_cache"),
      createDOMData(30, "wayback_machine"),
    ];

    const tightResult = quorum.calculateDOM(tightSources);

    // Sources with poor agreement
    const looseSources = [
      createDOMData(30, "portal_metadata"),
      createDOMData(50, "google_cache"),
      createDOMData(20, "wayback_machine"),
    ];

    const looseResult = quorum.calculateDOM(looseSources);

    // Tight sources should have higher confidence
    assertEquals(tightResult.confidence > looseResult.confidence, true);
  });
});
