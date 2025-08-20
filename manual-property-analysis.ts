#!/usr/bin/env -S deno run --allow-net --allow-read --allow-write --allow-env

import * as colors from "https://deno.land/std@0.220.0/fmt/colors.ts";

/**
 * Manual property data with insights you can gather from viewing the listings
 * Fill in the data you can see on the property pages
 */

interface ManualPropertyData {
  id: string;
  url: string;
  price: number;
  location: string;
  size?: number; // m²
  bedrooms?: number;
  bathrooms?: number;
  floor?: string;
  elevator?: boolean;
  garage?: boolean;
  pool?: boolean;
  views?: number; // If visible on Idealista
  favorites?: number; // If visible
  lastUpdated?: string; // If visible
  priceHistory?: Array<{date: string, price: number}>;
  description?: string;
  yearBuilt?: number;
  energyRating?: string;
}

const manualData: ManualPropertyData[] = [
  {
    id: "idealista-105729795",
    url: "https://www.idealista.com/inmueble/105729795/",
    price: 850000,
    location: "Valencia, Spain",
    // TODO: Fill in data from the listing page:
    // size: ?,
    // bedrooms: ?,
    // bathrooms: ?,
    // views: ?, // Check "X visitas" on the page
    // lastUpdated: ?, // Check "Anuncio actualizado el..."
  },
  {
    id: "lucasfox-jav60165",
    url: "https://www.lucasfox.com/property-for-sale/spain/costa-blanca/javea/house-villa/jav60165.html",
    price: 1250000,
    location: "Javea, Costa Blanca, Spain",
    // LucasFox typically shows more details
  },
  {
    id: "idealista-107585420",
    url: "https://www.idealista.com/inmueble/107585420/",
    price: 695000,
    location: "Valencia, Spain",
  },
  {
    id: "idealista-108343849",
    url: "https://www.idealista.com/inmueble/108343849/",
    price: 420000,
    location: "Valencia, Spain",
  },
  {
    id: "idealista-108423788",
    url: "https://www.idealista.com/inmueble/108423788/",
    price: 365000,
    location: "Valencia, Spain",
  },
];

class ManualPropertyAnalyzer {
  
  analyzeProperties(properties: ManualPropertyData[]): void {
    console.log(colors.bold(colors.blue("\n🏡 MANUAL PROPERTY ANALYSIS")));
    console.log("=" .repeat(80));
    
    // Price analysis
    this.analyzePricing(properties);
    
    // Value metrics
    this.analyzeValue(properties);
    
    // Investment potential
    this.analyzeInvestment(properties);
    
    // Recommendations
    this.provideRecommendations(properties);
    
    // Data collection guide
    this.showDataCollectionGuide();
  }
  
  private analyzePricing(properties: ManualPropertyData[]): void {
    console.log(colors.yellow("\n💰 PRICING ANALYSIS"));
    console.log("-" .repeat(40));
    
    const prices = properties.map(p => p.price);
    const avgPrice = prices.reduce((a, b) => a + b, 0) / prices.length;
    const minPrice = Math.min(...prices);
    const maxPrice = Math.max(...prices);
    
    console.log(`   Average Price: €${avgPrice.toLocaleString()}`);
    console.log(`   Range: €${minPrice.toLocaleString()} - €${maxPrice.toLocaleString()}`);
    console.log(`   Spread: €${(maxPrice - minPrice).toLocaleString()}`);
    
    // Price tiers
    const budget = properties.filter(p => p.price < 400000);
    const mid = properties.filter(p => p.price >= 400000 && p.price < 700000);
    const premium = properties.filter(p => p.price >= 700000 && p.price < 1000000);
    const luxury = properties.filter(p => p.price >= 1000000);
    
    if (budget.length > 0) {
      console.log(colors.green(`\n   🎯 Budget Options (< €400k): ${budget.length}`));
      budget.forEach(p => {
        console.log(`      - ${p.id}: €${p.price.toLocaleString()}`);
      });
    }
    
    if (mid.length > 0) {
      console.log(colors.cyan(`\n   🏠 Mid-Range (€400k-€700k): ${mid.length}`));
      mid.forEach(p => {
        console.log(`      - ${p.id}: €${p.price.toLocaleString()}`);
      });
    }
    
    if (premium.length > 0) {
      console.log(colors.magenta(`\n   ✨ Premium (€700k-€1M): ${premium.length}`));
      premium.forEach(p => {
        console.log(`      - ${p.id}: €${p.price.toLocaleString()}`);
      });
    }
    
    if (luxury.length > 0) {
      console.log(colors.yellow(`\n   💎 Luxury (> €1M): ${luxury.length}`));
      luxury.forEach(p => {
        console.log(`      - ${p.id}: €${p.price.toLocaleString()}`);
      });
    }
  }
  
  private analyzeValue(properties: ManualPropertyData[]): void {
    console.log(colors.yellow("\n📊 VALUE METRICS"));
    console.log("-" .repeat(40));
    
    properties.forEach(prop => {
      console.log(`\n   ${colors.bold(prop.id)}`);
      console.log(`   Price: €${prop.price.toLocaleString()}`);
      
      if (prop.size) {
        const pricePerSqm = prop.price / prop.size;
        console.log(`   Price/m²: €${pricePerSqm.toFixed(0)}/m²`);
        
        // Valencia average is around €2,500-3,500/m²
        if (prop.location.includes("Valencia")) {
          if (pricePerSqm < 2500) {
            console.log(colors.green(`   ✅ Below market average - Good value`));
          } else if (pricePerSqm > 3500) {
            console.log(colors.red(`   ⚠️ Above market average - Premium pricing`));
          } else {
            console.log(colors.yellow(`   ➡️ Market average pricing`));
          }
        }
      } else {
        console.log(colors.gray(`   ℹ️ Add size data for €/m² analysis`));
      }
      
      if (prop.views) {
        if (prop.views > 5000) {
          console.log(colors.yellow(`   👁️ High interest: ${prop.views} views`));
        } else if (prop.views < 1000) {
          console.log(colors.green(`   📉 Low competition: ${prop.views} views`));
        }
      }
    });
  }
  
  private analyzeInvestment(properties: ManualPropertyData[]): void {
    console.log(colors.yellow("\n💼 INVESTMENT ANALYSIS"));
    console.log("-" .repeat(40));
    
    properties.forEach(prop => {
      const monthlyPayment = this.calculateMortgage(prop.price * 0.8, 30, 4.5);
      const estimatedRent = this.estimateRent(prop);
      
      console.log(`\n   ${colors.bold(prop.id)}`);
      console.log(`   Purchase: €${prop.price.toLocaleString()}`);
      console.log(`   Monthly mortgage (80% LTV): €${monthlyPayment.toFixed(0)}`);
      console.log(`   Estimated rent: €${estimatedRent.toFixed(0)}/month`);
      
      const cashFlow = estimatedRent - monthlyPayment;
      if (cashFlow > 0) {
        console.log(colors.green(`   ✅ Positive cash flow: €${cashFlow.toFixed(0)}/month`));
      } else {
        console.log(colors.red(`   ❌ Negative cash flow: €${cashFlow.toFixed(0)}/month`));
      }
      
      const grossYield = (estimatedRent * 12 / prop.price) * 100;
      console.log(`   Gross yield: ${grossYield.toFixed(2)}%`);
      
      if (grossYield > 5) {
        console.log(colors.green(`   ✅ Good rental yield`));
      } else if (grossYield < 3) {
        console.log(colors.red(`   ⚠️ Low rental yield`));
      }
    });
  }
  
  private calculateMortgage(principal: number, years: number, rate: number): number {
    const monthlyRate = rate / 100 / 12;
    const numPayments = years * 12;
    return principal * (monthlyRate * Math.pow(1 + monthlyRate, numPayments)) / 
           (Math.pow(1 + monthlyRate, numPayments) - 1);
  }
  
  private estimateRent(prop: ManualPropertyData): number {
    // Rough rental estimates based on Spanish market
    let baseRent = prop.price * 0.004; // 0.4% monthly as baseline
    
    // Location adjustments
    if (prop.location.includes("Valencia")) {
      baseRent *= 1.1; // Valencia has good rental demand
    }
    if (prop.location.includes("Costa") || prop.location.includes("Javea")) {
      baseRent *= 1.3; // Coastal premium + tourist rentals
    }
    
    // Size adjustments
    if (prop.bedrooms) {
      if (prop.bedrooms === 1) baseRent *= 0.9;
      if (prop.bedrooms >= 4) baseRent *= 1.1;
    }
    
    return baseRent;
  }
  
  private provideRecommendations(properties: ManualPropertyData[]): void {
    console.log(colors.bold(colors.green("\n🎯 STRATEGIC RECOMMENDATIONS")));
    console.log("=" .repeat(80));
    
    // Find best value
    const valenciaProps = properties.filter(p => p.location.includes("Valencia"));
    const sortedByPrice = [...valenciaProps].sort((a, b) => a.price - b.price);
    
    if (sortedByPrice.length > 0) {
      console.log(colors.cyan("\n   📍 Valencia Properties (sorted by price):"));
      sortedByPrice.forEach((prop, idx) => {
        console.log(`      ${idx + 1}. ${prop.id}: €${prop.price.toLocaleString()}`);
      });
    }
    
    // Investment recommendations
    console.log(colors.yellow("\n   💡 Action Items:"));
    
    const budgetOption = properties.find(p => p.price < 400000);
    if (budgetOption) {
      console.log(`\n   1. Quick Win: ${budgetOption.id}`);
      console.log(`      - Lowest entry point at €${budgetOption.price.toLocaleString()}`);
      console.log(`      - Check condition and negotiate 5-10%`);
    }
    
    const premiumOption = properties.find(p => p.price > 700000 && p.price < 900000);
    if (premiumOption) {
      console.log(`\n   2. Premium Value: ${premiumOption.id}`);
      console.log(`      - Mid-high range at €${premiumOption.price.toLocaleString()}`);
      console.log(`      - Verify premium features justify price`);
    }
    
    const luxuryOption = properties.find(p => p.price > 1000000);
    if (luxuryOption) {
      console.log(`\n   3. Luxury Investment: ${luxuryOption.id}`);
      console.log(`      - Top tier at €${luxuryOption.price.toLocaleString()}`);
      console.log(`      - Negotiate hard - smaller buyer pool`);
    }
  }
  
  private showDataCollectionGuide(): void {
    console.log(colors.bold(colors.magenta("\n📝 DATA TO COLLECT FROM LISTINGS")));
    console.log("=" .repeat(80));
    
    console.log("\n   For each Idealista property, look for:");
    console.log("   ✓ Number of views (\"X visitas\")");
    console.log("   ✓ Last update date (\"Anuncio actualizado el...\")");
    console.log("   ✓ Price history (if shown)");
    console.log("   ✓ Size in m²");
    console.log("   ✓ Number of bedrooms/bathrooms");
    console.log("   ✓ Floor and elevator availability");
    console.log("   ✓ Garage/parking included");
    console.log("   ✓ Energy certificate rating");
    console.log("   ✓ Year of construction");
    console.log("   ✓ Community fees (if applicable)");
    
    console.log("\n   Pro tips:");
    console.log("   💡 Check \"estadísticas\" tab for market stats");
    console.log("   💡 Look for \"rebajado\" (reduced) tags");
    console.log("   💡 Note if \"urge venta\" (urgent sale)");
    console.log("   💡 Check nearby listings for comparison");
  }
}

// Run analysis
const analyzer = new ManualPropertyAnalyzer();
analyzer.analyzeProperties(manualData);

console.log(colors.gray("\n" + "=" .repeat(80)));
console.log(colors.gray("Update the manualData array with information from the listings"));
console.log(colors.gray("for more detailed analysis!"));