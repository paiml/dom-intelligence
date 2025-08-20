#!/usr/bin/env -S deno run --allow-net --allow-read --allow-write --allow-env

import { DOMAnalyzer } from "./scripts/analyzer.ts";
import { PropertyListing } from "./scripts/lib/schema.ts";

async function analyzeProperties() {
  const analyzer = new DOMAnalyzer();
  
  // Read the test properties
  const properties = JSON.parse(await Deno.readTextFile("test-properties.json"));
  
  console.log("🏡 Analyzing your property listings...\n");
  console.log("=" .repeat(80));
  
  for (const property of properties) {
    const listing: PropertyListing = {
      ...property,
      portal: property.portal as "idealista" | "fotocasa" | "habitaclia" | "lucasfox",
      extractedAt: new Date(property.extractedAt),
    };
    
    console.log(`\n📍 Property: ${listing.id}`);
    console.log(`   URL: ${listing.url}`);
    console.log(`   Portal: ${listing.portal}`);
    console.log(`   Price: €${listing.price.toLocaleString()}`);
    console.log(`   Location: ${listing.location}`);
    
    try {
      const report = await analyzer.analyzeListing(listing);
      
      if (report.error) {
        console.log(`   ❌ Error: ${report.error}`);
      } else {
        console.log(`   ✅ Days on Market: ${report.result.consensusDOM} days`);
        console.log(`   📊 Confidence: ${report.result.confidence}%`);
        console.log(`   🔧 Algorithm: ${report.result.algorithm}`);
        console.log(`   ⏱️ Processing time: ${report.processingTime.toFixed(2)}ms`);
        console.log(`   💾 Cache hit: ${report.cacheHit ? "Yes" : "No"}`);
        
        if (report.extractorResults.length > 0) {
          const domData = report.extractorResults[0];
          if (domData?.firstSeen) {
            console.log(`   📅 First seen: ${domData.firstSeen.toLocaleDateString()}`);
          }
          if (domData?.priceHistory && domData.priceHistory.length > 0) {
            console.log(`   💰 Price changes: ${domData.priceHistory.length}`);
          }
        }
      }
    } catch (error) {
      console.log(`   ❌ Analysis failed: ${error.message}`);
    }
  }
  
  console.log("\n" + "=" .repeat(80));
  console.log("\n📊 Analysis Summary:");
  const stats = analyzer.getStatistics();
  console.log(`   Cache size: ${stats.cacheSize}`);
  console.log(`   Cache hit rate: ${(stats.cacheHitRate * 100).toFixed(1)}%`);
  console.log(`   Active extractors: ${stats.extractorCount}`);
  console.log(`   Available rate limit tokens: ${stats.rateLimiterTokens}`);
}

if (import.meta.main) {
  try {
    await analyzeProperties();
  } catch (error) {
    console.error("Fatal error:", error);
    Deno.exit(1);
  }
}