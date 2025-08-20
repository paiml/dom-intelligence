#!/usr/bin/env -S deno run --allow-all

import { DOMAnalyzer } from "./scripts/analyzer.ts";
import { PropertyListing } from "./scripts/lib/schema.ts";
import { enableMockMode } from "./tests/test-setup.ts";

// Enable mock mode
Deno.env.set("TEST_MODE", "true");
enableMockMode();

const analyzer = new DOMAnalyzer();

const listing: PropertyListing = {
  id: "test-123",
  url: "https://www.idealista.com/inmueble/123/",
  portal: "idealista",
  referenceNumber: "REF-123",
  price: 350000,
  pricePerSqm: 2500,
  location: "Madrid, Centro",
  address: "Calle Test, 123",
  extractedAt: new Date(),
};

console.log("First call...");
const result1 = await analyzer.analyzeListing(listing);
console.log("First call cache hit:", result1.cacheHit);
console.log("First call DOM:", result1.result.consensusDOM);

console.log("\nSecond call...");
const result2 = await analyzer.analyzeListing(listing);
console.log("Second call cache hit:", result2.cacheHit);
console.log("Second call DOM:", result2.result.consensusDOM);

// Check if results are the same
console.log("\nResults match:", result1.result.consensusDOM === result2.result.consensusDOM);