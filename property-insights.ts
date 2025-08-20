#!/usr/bin/env -S deno run --allow-net --allow-read --allow-write --allow-env

import { DOMAnalyzer } from "./scripts/analyzer.ts";
import { PropertyListing } from "./scripts/lib/schema.ts";
import * as colors from "https://deno.land/std@0.220.0/fmt/colors.ts";

interface PropertyInsights {
  listing: PropertyListing;
  dom: number;
  pricePerDay: number;
  monthsOnMarket: number;
  seasonListed: string;
  priceCategory: string;
  marketVelocity: string;
  sellerMotivation: string;
  insights: string[];
}

/**
 * Advanced property insights analyzer
 * Extracts hidden patterns and market intelligence from property listings
 */
class PropertyInsightAnalyzer {
  private analyzer: DOMAnalyzer;
  
  constructor() {
    this.analyzer = new DOMAnalyzer();
  }

  /**
   * Analyze properties and extract deep insights
   */
  async analyzeProperties(properties: any[]): Promise<PropertyInsights[]> {
    const insights: PropertyInsights[] = [];
    
    console.log(colors.bold(colors.blue("\n🔍 PROPERTY INTELLIGENCE ANALYSIS")));
    console.log("=" .repeat(80));
    
    for (const property of properties) {
      const listing: PropertyListing = {
        ...property,
        portal: property.portal as "idealista" | "fotocasa" | "habitaclia" | "lucasfox",
        extractedAt: new Date(property.extractedAt || new Date()),
      };
      
      console.log(colors.yellow(`\n📊 Analyzing: ${listing.id}`));
      console.log(`   ${listing.url}`);
      
      try {
        const report = await this.analyzer.analyzeListing(listing);
        
        if (!report.error) {
          const insight = this.extractInsights(listing, report.result.consensusDOM);
          insights.push(insight);
          this.displayInsights(insight);
        } else {
          console.log(colors.red(`   ❌ Analysis failed: ${report.error}`));
          
          // Fallback analysis based on listing data alone
          const fallbackInsight = this.getFallbackInsights(listing);
          insights.push(fallbackInsight);
          this.displayInsights(fallbackInsight);
        }
      } catch (error) {
        console.log(colors.red(`   ❌ Error: ${error.message}`));
        
        // Provide basic insights even on error
        const fallbackInsight = this.getFallbackInsights(listing);
        insights.push(fallbackInsight);
        this.displayInsights(fallbackInsight);
      }
    }
    
    this.displayMarketSummary(insights);
    return insights;
  }

  /**
   * Extract advanced insights from property data
   */
  private extractInsights(listing: PropertyListing, dom: number): PropertyInsights {
    const pricePerDay = listing.price / Math.max(dom, 1);
    const monthsOnMarket = dom / 30;
    const seasonListed = this.getListingSeason(dom);
    const priceCategory = this.getPriceCategory(listing.price, listing.location);
    const marketVelocity = this.getMarketVelocity(dom);
    const sellerMotivation = this.getSellerMotivation(dom, pricePerDay);
    
    const insights: string[] = [];
    
    // DOM-based insights
    if (dom > 180) {
      insights.push("🚨 STALE LISTING: Property has been on market for over 6 months");
      insights.push("💡 High negotiation potential - seller likely motivated");
      insights.push("⚠️ Investigate why it hasn't sold (price, condition, location?)");
    } else if (dom > 90) {
      insights.push("📅 Extended listing period (3+ months) suggests price flexibility");
      insights.push("💰 10-15% discount might be achievable");
    } else if (dom < 30) {
      insights.push("🔥 Fresh listing - act fast if interested");
      insights.push("📈 Limited negotiation leverage due to newness");
    }
    
    // Price velocity insights
    if (pricePerDay < 2000) {
      insights.push("🐌 Slow price absorption rate - strong buyer's market indicator");
    } else if (pricePerDay > 10000) {
      insights.push("⚡ High-velocity listing - premium property or underpriced");
    }
    
    // Seasonal insights
    if (seasonListed === "Winter") {
      insights.push("❄️ Winter listing - sellers often more motivated");
      insights.push("📉 Typically 5-10% better deals in winter months");
    } else if (seasonListed === "Spring") {
      insights.push("🌸 Spring listing - peak season, more competition");
    }
    
    // Location-specific insights (Valencia/Costa Blanca focus)
    if (listing.location?.toLowerCase().includes("valencia")) {
      if (listing.price < 400000) {
        insights.push("🏠 Below Valencia median - good value potential");
      } else if (listing.price > 700000) {
        insights.push("🏰 Premium Valencia property - check comparable sales");
      }
    }
    
    if (listing.location?.toLowerCase().includes("javea") || 
        listing.location?.toLowerCase().includes("costa blanca")) {
      insights.push("🏖️ Coastal property - check seasonal rental potential");
      insights.push("📊 Tourist area - consider investment returns");
    }
    
    // Price point insights
    if (listing.price > 1000000) {
      insights.push("💎 Luxury segment - smaller buyer pool, more negotiation room");
      insights.push("📋 Verify all luxury amenities are functional");
    } else if (listing.price < 400000) {
      insights.push("🎯 Entry-level pricing - high demand segment");
      insights.push("🏃 Quick decision needed in this price range");
    }
    
    return {
      listing,
      dom,
      pricePerDay,
      monthsOnMarket,
      seasonListed,
      priceCategory,
      marketVelocity,
      sellerMotivation,
      insights
    };
  }

  /**
   * Provide fallback insights when DOM data unavailable
   */
  private getFallbackInsights(listing: PropertyListing): PropertyInsights {
    const insights: string[] = [];
    
    // Price-based insights
    if (listing.price > 800000) {
      insights.push("💰 High-value property - ensure thorough due diligence");
      insights.push("📊 Compare with recent sales in same area");
    } else if (listing.price < 400000) {
      insights.push("🎯 Competitive price point - high demand expected");
    }
    
    // Portal-specific insights
    if (listing.portal === "idealista") {
      insights.push("📱 Idealista: Check 'stats' section for view count");
      insights.push("💡 Enable price drop alerts for this property");
    } else if (listing.portal === "lucasfox") {
      insights.push("🌟 Premium agency - prices typically 5-10% higher");
      insights.push("🤝 Professional negotiation expected");
    }
    
    // Location insights
    if (listing.location?.includes("Valencia")) {
      insights.push("🚇 Check proximity to metro lines (huge value factor)");
      insights.push("🏫 Verify school districts if family-oriented");
    }
    
    return {
      listing,
      dom: -1,
      pricePerDay: 0,
      monthsOnMarket: 0,
      seasonListed: "Unknown",
      priceCategory: this.getPriceCategory(listing.price, listing.location),
      marketVelocity: "Unknown",
      sellerMotivation: "Unable to determine",
      insights
    };
  }

  /**
   * Display insights in formatted output
   */
  private displayInsights(insight: PropertyInsights): void {
    const { listing, dom, pricePerDay, monthsOnMarket, sellerMotivation, insights } = insight;
    
    console.log(colors.cyan("\n   📈 Market Intelligence:"));
    
    if (dom > 0) {
      console.log(`      Days on Market: ${colors.bold(dom.toString())} days`);
      console.log(`      Months Listed: ${colors.bold(monthsOnMarket.toFixed(1))} months`);
      console.log(`      Price Absorption: €${colors.bold(pricePerDay.toFixed(0))}/day`);
      console.log(`      Seller Motivation: ${colors.bold(sellerMotivation)}`);
    }
    
    console.log(colors.green("\n   💡 Strategic Insights:"));
    insights.forEach(insight => {
      console.log(`      ${insight}`);
    });
  }

  /**
   * Display market-wide summary
   */
  private displayMarketSummary(insights: PropertyInsights[]): void {
    console.log(colors.bold(colors.blue("\n\n📊 MARKET SUMMARY")));
    console.log("=" .repeat(80));
    
    const validDOMs = insights.filter(i => i.dom > 0);
    
    if (validDOMs.length > 0) {
      const avgDOM = validDOMs.reduce((sum, i) => sum + i.dom, 0) / validDOMs.length;
      const minPrice = Math.min(...insights.map(i => i.listing.price));
      const maxPrice = Math.max(...insights.map(i => i.listing.price));
      const avgPrice = insights.reduce((sum, i) => sum + i.listing.price, 0) / insights.length;
      
      console.log(`\n   Average Days on Market: ${colors.bold(avgDOM.toFixed(0))} days`);
      console.log(`   Price Range: €${colors.bold(minPrice.toLocaleString())} - €${colors.bold(maxPrice.toLocaleString())}`);
      console.log(`   Average Price: €${colors.bold(avgPrice.toLocaleString())}`);
      
      // Recommendations
      console.log(colors.green("\n   🎯 RECOMMENDATIONS:"));
      
      const staleListing = validDOMs.find(i => i.dom > 180);
      if (staleListing) {
        console.log(`      Priority target: ${staleListing.listing.id} (${staleListing.dom} days)`);
        console.log(`      - Highest negotiation potential`);
      }
      
      const freshListing = validDOMs.find(i => i.dom < 30);
      if (freshListing) {
        console.log(`      Act fast on: ${freshListing.listing.id} (only ${freshListing.dom} days)`);
        console.log(`      - New to market, will have competition`);
      }
      
      const luxuryProperty = insights.find(i => i.listing.price > 1000000);
      if (luxuryProperty) {
        console.log(`      Luxury opportunity: ${luxuryProperty.listing.id}`);
        console.log(`      - Smaller buyer pool = better negotiation position`);
      }
    }
    
    // Location analysis
    const valenciaProps = insights.filter(i => 
      i.listing.location?.toLowerCase().includes("valencia")
    );
    const coastalProps = insights.filter(i => 
      i.listing.location?.toLowerCase().includes("costa") ||
      i.listing.location?.toLowerCase().includes("javea")
    );
    
    if (valenciaProps.length > 0) {
      console.log(colors.yellow(`\n   📍 Valencia Properties: ${valenciaProps.length}`));
      const avgValenciaPrice = valenciaProps.reduce((sum, i) => sum + i.listing.price, 0) / valenciaProps.length;
      console.log(`      Average Price: €${avgValenciaPrice.toLocaleString()}`);
    }
    
    if (coastalProps.length > 0) {
      console.log(colors.cyan(`\n   🏖️ Coastal Properties: ${coastalProps.length}`));
      console.log(`      Consider rental yield potential`);
      console.log(`      Check seasonal price variations`);
    }
  }

  /**
   * Helper methods
   */
  private getListingSeason(dom: number): string {
    const listingDate = new Date();
    listingDate.setDate(listingDate.getDate() - dom);
    const month = listingDate.getMonth();
    
    if (month >= 2 && month <= 4) return "Spring";
    if (month >= 5 && month <= 7) return "Summer";
    if (month >= 8 && month <= 10) return "Autumn";
    return "Winter";
  }

  private getPriceCategory(price: number, location?: string): string {
    const isCoastal = location?.toLowerCase().includes("costa") || 
                      location?.toLowerCase().includes("javea");
    
    if (isCoastal) {
      if (price < 500000) return "Entry-level coastal";
      if (price < 1000000) return "Mid-range coastal";
      return "Luxury coastal";
    }
    
    if (price < 300000) return "Budget";
    if (price < 500000) return "Mid-range";
    if (price < 800000) return "Premium";
    return "Luxury";
  }

  private getMarketVelocity(dom: number): string {
    if (dom < 30) return "Hot - Fast moving";
    if (dom < 60) return "Active - Normal pace";
    if (dom < 120) return "Moderate - Some interest";
    if (dom < 180) return "Slow - Limited interest";
    return "Stagnant - Overpriced/Issues";
  }

  private getSellerMotivation(dom: number, pricePerDay: number): string {
    if (dom > 180) return "HIGH - Desperate to sell";
    if (dom > 120) return "MODERATE-HIGH - Open to offers";
    if (dom > 60) return "MODERATE - Testing market";
    if (dom < 30) return "LOW - Just listed";
    return "NORMAL - Market pricing";
  }
}

// Main execution
if (import.meta.main) {
  // Read the test properties
  const properties = JSON.parse(await Deno.readTextFile("test-properties.json"));
  
  const analyzer = new PropertyInsightAnalyzer();
  await analyzer.analyzeProperties(properties);
  
  console.log(colors.gray("\n" + "=" .repeat(80)));
  console.log(colors.gray("Analysis complete. Happy house hunting! 🏡"));
}