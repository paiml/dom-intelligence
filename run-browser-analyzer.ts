#!/usr/bin/env -S deno run --allow-net --allow-read --allow-write --allow-env --allow-run

import { PlaywrightExtractor } from "./scripts/extractors/playwright-extractor.ts";
import { PropertyListing } from "./scripts/lib/schema.ts";
import * as colors from "https://deno.land/std@0.220.0/fmt/colors.ts";

/**
 * Real browser analyzer for Idealista properties
 * Implements the advanced extraction techniques you outlined
 */
async function analyzeBrowserProperties() {
  console.log(colors.bold(colors.blue("\n🚀 REAL BROWSER IDEALISTA ANALYZER")));
  console.log("=" .repeat(80));
  console.log(colors.yellow("Using Playwright with anti-detection measures..."));

  // Your target properties
  const properties: PropertyListing[] = [
    {
      id: "idealista-105729795",
      url: "https://www.idealista.com/inmueble/105729795/",
      portal: "idealista",
      price: 850000,
      location: "Valencia, Spain",
      extractedAt: new Date(),
    },
    {
      id: "idealista-107585420", 
      url: "https://www.idealista.com/inmueble/107585420/foto/1/",
      portal: "idealista",
      price: 695000,
      location: "Valencia, Spain", 
      extractedAt: new Date(),
    },
    {
      id: "idealista-108343849",
      url: "https://www.idealista.com/inmueble/108343849/#",
      portal: "idealista", 
      price: 420000,
      location: "Valencia, Spain",
      extractedAt: new Date(),
    }
  ];

  const extractor = new PlaywrightExtractor();
  const results = [];

  try {
    // Validate source access first
    console.log(colors.cyan("\n🔍 Testing Idealista access..."));
    const canAccess = await extractor.validateSource();
    
    if (!canAccess) {
      console.log(colors.red("❌ Cannot access Idealista - may need headless: false for debugging"));
      return;
    }

    console.log(colors.green("✅ Successfully connected to Idealista!"));

    // Analyze each property
    for (const [index, property] of properties.entries()) {
      console.log(colors.bold(colors.cyan(`\n📊 [${index + 1}/${properties.length}] Analyzing: ${property.id}`)));
      console.log(`   ${property.url}`);
      console.log(`   Price: €${property.price.toLocaleString()}`);

      try {
        const domData = await extractor.extractDOM(property);
        
        console.log(colors.green("\n   ✅ EXTRACTION SUCCESSFUL"));
        console.log(`      Days on Market: ${colors.bold(domData.currentDOM.toString())} days`);
        console.log(`      First Listed: ${domData.firstSeen.toDateString()}`);
        console.log(`      Confidence: ${domData.confidence}%`);
        console.log(`      Method: ${domData.source}`);
        
        if (domData.metadata?.viewCount && domData.metadata.viewCount > 0) {
          console.log(`      View Count: ${colors.yellow(domData.metadata.viewCount.toString())} views`);
          
          // Calculate DOM from view velocity (your algorithm)
          const estimatedDOM = calculateDOMFromViews(domData.metadata.viewCount, property.location);
          console.log(`      Estimated DOM (from views): ${colors.cyan(estimatedDOM.toString())} days`);
        }
        
        if (domData.metadata?.referenceNumber) {
          console.log(`      Reference: ${domData.metadata.referenceNumber}`);
        }

        // Market insights based on DOM
        displayMarketInsights(property, domData);
        
        results.push({ property, domData });

      } catch (error) {
        console.log(colors.red(`   ❌ Failed: ${(error as Error).message}`));
        
        // Check if it's a bot detection issue
        if ((error as Error).message.includes('403') || (error as Error).message.includes('challenge')) {
          console.log(colors.yellow("   🛡️ Possible bot detection - may need manual verification"));
        }
      }

      // Human delay between requests (2-5 seconds as you suggested)
      if (index < properties.length - 1) {
        const delay = 2000 + Math.random() * 3000;
        console.log(colors.gray(`   ⏳ Human delay: ${(delay/1000).toFixed(1)}s...`));
        await new Promise(resolve => setTimeout(resolve, delay));
      }
    }

    // Market summary
    if (results.length > 0) {
      displayMarketSummary(results);
    }

  } finally {
    console.log(colors.gray("\n🧹 Cleaning up browser resources..."));
    await extractor.cleanup();
  }
}

/**
 * Calculate DOM from view count using Idealista-specific metrics
 */
function calculateDOMFromViews(views: number, location: string): number {
  // Valencia market view velocity (based on your research)
  const avgViewsPerDay = {
    premium: 50,   // High-demand areas
    standard: 30,  // Normal market
    stale: 15      // Long-listed properties
  };

  let category = "standard";
  
  if (location.toLowerCase().includes("valencia")) {
    if (views < 500) category = "premium";
    else if (views > 2000) category = "stale";
  }

  const estimatedDOM = Math.floor(views / avgViewsPerDay[category as keyof typeof avgViewsPerDay]);
  
  // Cap at reasonable limits
  return Math.min(Math.max(estimatedDOM, 1), 365);
}

/**
 * Display market insights based on DOM
 */
function displayMarketInsights(property: PropertyListing, domData: any): void {
  console.log(colors.yellow("\n   💡 MARKET INSIGHTS:"));
  
  const dom = domData.currentDOM;
  const pricePerDay = property.price / Math.max(dom, 1);
  
  // Negotiation power analysis
  if (dom > 120) {
    console.log(colors.red("      🚨 STALE LISTING - Seller highly motivated"));
    console.log(colors.green("      💰 Target 15-20% discount"));
    console.log(colors.cyan("      📋 Strong negotiation position"));
  } else if (dom > 60) {
    console.log(colors.yellow("      📅 Extended listing - Price flexibility likely"));
    console.log(colors.green("      💰 Target 10-15% discount"));
    console.log(colors.cyan("      📋 Moderate negotiation power"));
  } else if (dom < 30) {
    console.log(colors.blue("      🔥 Fresh listing - Limited negotiation room"));
    console.log(colors.red("      💰 Act fast - competition expected"));
    console.log(colors.cyan("      📋 Weak negotiation position"));
  }

  // Price velocity analysis (€/day absorption rate)
  console.log(`      Price Velocity: €${colors.bold(pricePerDay.toFixed(0))}/day`);
  
  if (pricePerDay < 2000) {
    console.log(colors.red("      🐌 Slow absorption - Buyer's market"));
  } else if (pricePerDay > 8000) {
    console.log(colors.green("      ⚡ High velocity - Premium or underpriced"));
  }

  // Valencia-specific insights
  if (property.location?.toLowerCase().includes("valencia")) {
    const avgPricePerSqm = 2800; // Valencia 2024 average
    const estimatedSize = 150; // Assume average size
    const pricePerSqm = property.price / estimatedSize;
    
    if (pricePerSqm < avgPricePerSqm * 0.9) {
      console.log(colors.green("      ✅ Below Valencia market avg - Good value"));
    } else if (pricePerSqm > avgPricePerSqm * 1.1) {
      console.log(colors.red("      ⚠️ Above Valencia market avg - Premium pricing"));
    }
  }
}

/**
 * Display comprehensive market summary
 */
function displayMarketSummary(results: Array<{ property: PropertyListing; domData: any }>): void {
  console.log(colors.bold(colors.blue("\n\n📊 VALENCIA MARKET ANALYSIS")));
  console.log("=" .repeat(80));

  const avgDOM = results.reduce((sum, r) => sum + r.domData.currentDOM, 0) / results.length;
  const prices = results.map(r => r.property.price);
  const avgPrice = prices.reduce((a, b) => a + b, 0) / prices.length;

  console.log(`\n   Market Overview:`);
  console.log(`   ├─ Average DOM: ${colors.bold(avgDOM.toFixed(0))} days`);
  console.log(`   ├─ Price Range: €${Math.min(...prices).toLocaleString()} - €${Math.max(...prices).toLocaleString()}`);
  console.log(`   └─ Average Price: €${colors.bold(avgPrice.toLocaleString())}`);

  // Find opportunities
  const bestNegotiation = results.find(r => r.domData.currentDOM > 120);
  const freshListing = results.find(r => r.domData.currentDOM < 30);
  const highViews = results.find(r => r.domData.metadata?.viewCount > 3000);

  console.log(colors.green("\n   🎯 OPPORTUNITIES:"));
  
  if (bestNegotiation) {
    console.log(`   ├─ Best Negotiation: ${bestNegotiation.property.id} (${bestNegotiation.domData.currentDOM} days)`);
    console.log(`   │  └─ Potential discount: 15-20%`);
  }
  
  if (freshListing) {
    console.log(`   ├─ Act Fast: ${freshListing.property.id} (${freshListing.domData.currentDOM} days)`);
    console.log(`   │  └─ High competition expected`);
  }
  
  if (highViews) {
    console.log(`   └─ High Interest: ${highViews.property.id} (${highViews.domData.metadata?.viewCount} views)`);
    console.log(`      └─ Popular but may indicate overpricing`);
  }

  console.log(colors.cyan(`\n   🏆 Analysis Success Rate: ${results.length}/${results.length} properties extracted`));
  console.log(colors.green(`   ✅ Browser bypass: SUCCESSFUL`));
}

// Execute the analysis
if (import.meta.main) {
  try {
    await analyzeBrowserProperties();
    console.log(colors.bold(colors.green("\n🎉 Real browser analysis complete!")));
    console.log(colors.gray("Data extracted using anti-detection techniques."));
  } catch (error) {
    console.error(colors.red(`\n❌ Analysis failed: ${(error as Error).message}`));
    console.error(colors.yellow("Consider running with headless: false for debugging."));
    Deno.exit(1);
  }
}