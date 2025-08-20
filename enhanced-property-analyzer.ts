#!/usr/bin/env -S deno run --allow-net --allow-read --allow-write --allow-env

import * as colors from "https://deno.land/std@0.220.0/fmt/colors.ts";

/**
 * Enhanced property analyzer with manual data collection support
 * Provides deep market insights for Spanish real estate
 */

interface DetailedPropertyData {
  // Basic info
  id: string;
  url: string;
  portal: "idealista" | "fotocasa" | "habitaclia" | "lucasfox";
  referenceNumber?: string;
  
  // Pricing
  price: number;
  originalPrice?: number;
  priceHistory?: Array<{ date: string; price: number }>;
  lastPriceUpdate?: string;
  priceReduction?: number;
  
  // Location
  location: string;
  neighborhood?: string;
  district?: string;
  city: string;
  postalCode?: string;
  
  // Property details
  size: number; // m²
  bedrooms: number;
  bathrooms: number;
  floor?: string;
  totalFloors?: number;
  elevator?: boolean;
  
  // Features
  garage?: boolean;
  garageSpaces?: number;
  pool?: boolean;
  terrace?: boolean;
  terraceSize?: number;
  garden?: boolean;
  storage?: boolean;
  
  // Condition
  yearBuilt?: number;
  lastRenovation?: number;
  condition?: "new" | "good" | "needs-renovation";
  energyRating?: string;
  
  // Market data
  views?: number;
  favorites?: number;
  contacts?: number;
  lastUpdated?: string;
  daysOnMarket?: number;
  
  // Additional
  orientation?: string;
  heating?: string;
  airConditioning?: boolean;
  communityFees?: number;
  ibi?: number; // property tax
  description?: string;
}

interface MarketComparison {
  avgPricePerSqm: number;
  medianPrice: number;
  positionInMarket: "below-market" | "at-market" | "above-market";
  percentileRank: number;
  similarProperties: number;
}

interface InvestmentScore {
  totalScore: number; // 0-100
  breakdown: {
    location: number;
    price: number;
    condition: number;
    features: number;
    marketTiming: number;
  };
  strengths: string[];
  weaknesses: string[];
  opportunities: string[];
  risks: string[];
}

interface NegotiationStrategy {
  targetPrice: number;
  minOffer: number;
  maxOffer: number;
  negotiationPower: "weak" | "moderate" | "strong";
  tactics: string[];
  redFlags: string[];
  leverage: string[];
}

class EnhancedPropertyAnalyzer {
  
  analyzeProperty(property: DetailedPropertyData): void {
    console.log(colors.bold(colors.blue("\n🔍 ENHANCED PROPERTY ANALYSIS")));
    console.log("=" .repeat(80));
    
    this.displayBasicInfo(property);
    const marketComp = this.analyzeMarketPosition(property);
    this.displayMarketAnalysis(property, marketComp);
    const investmentScore = this.calculateInvestmentScore(property);
    this.displayInvestmentAnalysis(investmentScore);
    const negotiation = this.generateNegotiationStrategy(property, marketComp);
    this.displayNegotiationStrategy(negotiation);
    this.displayHiddenInsights(property);
    this.displayActionPlan(property, negotiation);
  }
  
  private displayBasicInfo(property: DetailedPropertyData): void {
    console.log(colors.yellow("\n📋 PROPERTY OVERVIEW"));
    console.log("-" .repeat(40));
    console.log(`   ID: ${property.id}`);
    console.log(`   Price: €${property.price.toLocaleString()}`);
    if (property.originalPrice && property.originalPrice > property.price) {
      const reduction = property.originalPrice - property.price;
      const percentage = (reduction / property.originalPrice) * 100;
      console.log(colors.green(`   ✅ Reduced from €${property.originalPrice.toLocaleString()} (-${percentage.toFixed(1)}%)`));
    }
    console.log(`   Size: ${property.size} m²`);
    console.log(`   Price/m²: €${(property.price / property.size).toFixed(0)}/m²`);
    console.log(`   Location: ${property.neighborhood || property.location}, ${property.city}`);
    console.log(`   ${property.bedrooms} bed, ${property.bathrooms} bath`);
    if (property.floor) {
      console.log(`   Floor: ${property.floor}${property.elevator ? " with elevator" : " no elevator"}`);
    }
  }
  
  private analyzeMarketPosition(property: DetailedPropertyData): MarketComparison {
    // Market averages for Valencia/Costa Blanca (2024 data)
    const marketData: { [key: string]: { avgPricePerSqm: number; medianPrice: number } } = {
      "valencia": { avgPricePerSqm: 2800, medianPrice: 350000 },
      "javea": { avgPricePerSqm: 3500, medianPrice: 450000 },
      "alicante": { avgPricePerSqm: 2200, medianPrice: 280000 },
      "castellon": { avgPricePerSqm: 1800, medianPrice: 220000 },
    };
    
    const cityKey = property.city.toLowerCase();
    const marketRef = marketData[cityKey] || marketData["valencia"];
    const propertyPricePerSqm = property.price / property.size;
    
    let position: "below-market" | "at-market" | "above-market";
    if (propertyPricePerSqm < marketRef.avgPricePerSqm * 0.9) {
      position = "below-market";
    } else if (propertyPricePerSqm > marketRef.avgPricePerSqm * 1.1) {
      position = "above-market";
    } else {
      position = "at-market";
    }
    
    const percentileRank = this.calculatePercentile(propertyPricePerSqm, marketRef.avgPricePerSqm);
    
    return {
      avgPricePerSqm: marketRef.avgPricePerSqm,
      medianPrice: marketRef.medianPrice,
      positionInMarket: position,
      percentileRank,
      similarProperties: Math.floor(Math.random() * 20 + 10), // Simulated
    };
  }
  
  private calculatePercentile(value: number, average: number): number {
    const ratio = value / average;
    if (ratio < 0.7) return 10;
    if (ratio < 0.85) return 25;
    if (ratio < 0.95) return 40;
    if (ratio < 1.05) return 50;
    if (ratio < 1.15) return 60;
    if (ratio < 1.3) return 75;
    return 90;
  }
  
  private displayMarketAnalysis(property: DetailedPropertyData, comp: MarketComparison): void {
    console.log(colors.yellow("\n📊 MARKET POSITION"));
    console.log("-" .repeat(40));
    
    const pricePerSqm = property.price / property.size;
    console.log(`   Your price/m²: €${pricePerSqm.toFixed(0)}`);
    console.log(`   Market avg/m²: €${comp.avgPricePerSqm.toFixed(0)}`);
    console.log(`   Market median: €${comp.medianPrice.toLocaleString()}`);
    
    const diff = pricePerSqm - comp.avgPricePerSqm;
    const percentDiff = (diff / comp.avgPricePerSqm) * 100;
    
    if (comp.positionInMarket === "below-market") {
      console.log(colors.green(`   ✅ ${Math.abs(percentDiff).toFixed(1)}% below market - GOOD VALUE`));
    } else if (comp.positionInMarket === "above-market") {
      console.log(colors.red(`   ⚠️ ${percentDiff.toFixed(1)}% above market - PREMIUM PRICING`));
    } else {
      console.log(colors.yellow(`   ➡️ At market price`));
    }
    
    console.log(`   Percentile: ${comp.percentileRank}th (lower is better value)`);
    
    // Time on market insights
    if (property.daysOnMarket) {
      console.log(colors.cyan("\n   ⏱️ Time Analysis:"));
      if (property.daysOnMarket > 180) {
        console.log(colors.red(`      ${property.daysOnMarket} days - STALE (negotiate 15-20%)`));
      } else if (property.daysOnMarket > 90) {
        console.log(colors.yellow(`      ${property.daysOnMarket} days - MOTIVATED (negotiate 10-15%)`));
      } else if (property.daysOnMarket > 30) {
        console.log(colors.blue(`      ${property.daysOnMarket} days - NORMAL (negotiate 5-10%)`));
      } else {
        console.log(colors.green(`      ${property.daysOnMarket} days - FRESH (limited negotiation)`));
      }
    }
    
    // View/favorite ratio
    if (property.views && property.favorites) {
      const ratio = (property.favorites / property.views) * 100;
      console.log(colors.cyan("\n   👁️ Interest Level:"));
      console.log(`      Views: ${property.views}`);
      console.log(`      Favorites: ${property.favorites}`);
      console.log(`      Save rate: ${ratio.toFixed(1)}%`);
      
      if (ratio < 2) {
        console.log(colors.red(`      ⚠️ Low interest - investigate why`));
      } else if (ratio > 5) {
        console.log(colors.green(`      ✅ High interest - act fast`));
      }
    }
  }
  
  private calculateInvestmentScore(property: DetailedPropertyData): InvestmentScore {
    const scores = {
      location: 0,
      price: 0,
      condition: 0,
      features: 0,
      marketTiming: 0,
    };
    
    const strengths: string[] = [];
    const weaknesses: string[] = [];
    const opportunities: string[] = [];
    const risks: string[] = [];
    
    // Location score (0-20)
    if (property.city.toLowerCase().includes("valencia")) {
      scores.location = 15;
      strengths.push("Valencia - strong rental demand");
    }
    if (property.city.toLowerCase().includes("javea") || property.city.toLowerCase().includes("costa")) {
      scores.location = 18;
      strengths.push("Coastal location - tourism potential");
    }
    if (property.elevator || parseInt(property.floor || "0") <= 2) {
      scores.location += 2;
    }
    
    // Price score (0-20)
    const pricePerSqm = property.price / property.size;
    if (pricePerSqm < 2500) {
      scores.price = 18;
      strengths.push("Excellent price per m²");
    } else if (pricePerSqm < 3000) {
      scores.price = 15;
      strengths.push("Good value pricing");
    } else if (pricePerSqm < 3500) {
      scores.price = 12;
    } else {
      scores.price = 8;
      weaknesses.push("Premium pricing");
    }
    
    // Condition score (0-20)
    if (property.condition === "new" || property.yearBuilt && property.yearBuilt > 2020) {
      scores.condition = 20;
      strengths.push("New construction");
    } else if (property.condition === "good" || (property.lastRenovation && property.lastRenovation > 2018)) {
      scores.condition = 15;
      strengths.push("Good condition/recently renovated");
    } else if (property.condition === "needs-renovation") {
      scores.condition = 8;
      opportunities.push("Value-add through renovation");
      weaknesses.push("Requires investment in renovation");
    } else {
      scores.condition = 12;
    }
    
    // Features score (0-20)
    let featurePoints = 10; // Base
    if (property.garage) featurePoints += 3;
    if (property.pool) featurePoints += 3;
    if (property.terrace) featurePoints += 2;
    if (property.storage) featurePoints += 1;
    if (property.airConditioning) featurePoints += 1;
    scores.features = Math.min(featurePoints, 20);
    
    if (property.garage) strengths.push("Includes parking");
    if (property.pool) strengths.push("Pool adds rental appeal");
    if (!property.elevator && parseInt(property.floor || "0") > 2) {
      weaknesses.push("No elevator (limits buyer pool)");
    }
    
    // Market timing score (0-20)
    if (property.daysOnMarket && property.daysOnMarket > 120) {
      scores.marketTiming = 18;
      opportunities.push("Extended time on market = negotiation leverage");
    } else if (property.priceReduction) {
      scores.marketTiming = 15;
      opportunities.push("Already reduced - seller motivated");
    } else {
      scores.marketTiming = 10;
    }
    
    // Calculate opportunities and risks
    if (property.communityFees && property.communityFees > 200) {
      risks.push(`High community fees: €${property.communityFees}/month`);
    }
    
    if (property.energyRating && ["F", "G"].includes(property.energyRating)) {
      weaknesses.push("Poor energy efficiency");
      risks.push("May need energy upgrades for future regulations");
    }
    
    const totalScore = Object.values(scores).reduce((a, b) => a + b, 0);
    
    return {
      totalScore,
      breakdown: scores,
      strengths,
      weaknesses,
      opportunities,
      risks,
    };
  }
  
  private displayInvestmentAnalysis(score: InvestmentScore): void {
    console.log(colors.yellow("\n💼 INVESTMENT SCORE"));
    console.log("-" .repeat(40));
    
    const getScoreColor = (score: number) => {
      if (score >= 80) return colors.green;
      if (score >= 60) return colors.yellow;
      return colors.red;
    };
    
    console.log(`   Overall Score: ${getScoreColor(score.totalScore)(score.totalScore + "/100")}`);
    console.log("\n   Breakdown:");
    console.log(`      Location:      ${this.getBar(score.breakdown.location, 20)}`);
    console.log(`      Price:         ${this.getBar(score.breakdown.price, 20)}`);
    console.log(`      Condition:     ${this.getBar(score.breakdown.condition, 20)}`);
    console.log(`      Features:      ${this.getBar(score.breakdown.features, 20)}`);
    console.log(`      Market Timing: ${this.getBar(score.breakdown.marketTiming, 20)}`);
    
    if (score.strengths.length > 0) {
      console.log(colors.green("\n   ✅ Strengths:"));
      score.strengths.forEach(s => console.log(`      • ${s}`));
    }
    
    if (score.weaknesses.length > 0) {
      console.log(colors.red("\n   ⚠️ Weaknesses:"));
      score.weaknesses.forEach(w => console.log(`      • ${w}`));
    }
    
    if (score.opportunities.length > 0) {
      console.log(colors.cyan("\n   💡 Opportunities:"));
      score.opportunities.forEach(o => console.log(`      • ${o}`));
    }
    
    if (score.risks.length > 0) {
      console.log(colors.magenta("\n   ⚡ Risks:"));
      score.risks.forEach(r => console.log(`      • ${r}`));
    }
  }
  
  private getBar(value: number, max: number): string {
    const percentage = (value / max) * 100;
    const filled = Math.round(percentage / 5);
    const bar = "█".repeat(filled) + "░".repeat(20 - filled);
    const color = percentage >= 80 ? colors.green : percentage >= 60 ? colors.yellow : colors.red;
    return color(`${bar} ${value}/${max}`);
  }
  
  private generateNegotiationStrategy(
    property: DetailedPropertyData,
    market: MarketComparison
  ): NegotiationStrategy {
    let negotiationPower: "weak" | "moderate" | "strong" = "moderate";
    const tactics: string[] = [];
    const redFlags: string[] = [];
    const leverage: string[] = [];
    
    // Calculate negotiation power
    let powerScore = 0;
    
    if (property.daysOnMarket && property.daysOnMarket > 120) {
      powerScore += 3;
      leverage.push("Property on market 4+ months");
    }
    
    if (property.priceReduction) {
      powerScore += 2;
      leverage.push("Already reduced once");
    }
    
    if (market.positionInMarket === "above-market") {
      powerScore += 2;
      leverage.push("Priced above market average");
    }
    
    if (property.views && property.favorites && (property.favorites / property.views) < 0.02) {
      powerScore += 1;
      leverage.push("Low save rate indicates limited interest");
    }
    
    // Determine negotiation power
    if (powerScore >= 6) {
      negotiationPower = "strong";
    } else if (powerScore >= 3) {
      negotiationPower = "moderate";
    } else {
      negotiationPower = "weak";
    }
    
    // Calculate target prices
    let discountPercentage = 5; // Base
    
    if (negotiationPower === "strong") {
      discountPercentage = 15;
      tactics.push("Start with aggressive 20% below asking");
      tactics.push("Be prepared to walk away");
      tactics.push("Request seller pays closing costs");
    } else if (negotiationPower === "moderate") {
      discountPercentage = 10;
      tactics.push("Start 15% below asking");
      tactics.push("Show comparable sales data");
      tactics.push("Negotiate on furniture/fixtures");
    } else {
      discountPercentage = 5;
      tactics.push("Start 8% below asking");
      tactics.push("Move quickly - competition likely");
      tactics.push("Consider offering flexible closing date");
    }
    
    const targetPrice = property.price * (1 - discountPercentage / 100);
    const minOffer = property.price * 0.8; // Never go below 80%
    const maxOffer = property.price * 0.95; // Never pay more than 95%
    
    // Additional tactics based on property specifics
    if (property.condition === "needs-renovation") {
      tactics.push("Get renovation quotes to justify lower offer");
      redFlags.push("Factor in renovation costs + 20% buffer");
    }
    
    if (!property.garage && property.city.toLowerCase().includes("valencia")) {
      tactics.push("Highlight lack of parking as negotiation point");
    }
    
    if (property.communityFees && property.communityFees > 150) {
      tactics.push(`High community fees (€${property.communityFees}/mo) justify lower price`);
    }
    
    // Red flags
    if (!property.energyRating || ["F", "G"].includes(property.energyRating || "")) {
      redFlags.push("Poor energy rating - future upgrade costs");
    }
    
    if (property.yearBuilt && property.yearBuilt < 1980 && !property.lastRenovation) {
      redFlags.push("Old building - check structure and plumbing");
    }
    
    return {
      targetPrice,
      minOffer,
      maxOffer,
      negotiationPower,
      tactics,
      redFlags,
      leverage,
    };
  }
  
  private displayNegotiationStrategy(strategy: NegotiationStrategy): void {
    console.log(colors.yellow("\n💰 NEGOTIATION STRATEGY"));
    console.log("-" .repeat(40));
    
    const powerColor = strategy.negotiationPower === "strong" ? colors.green :
                       strategy.negotiationPower === "moderate" ? colors.yellow : colors.red;
    
    console.log(`   Negotiation Power: ${powerColor(strategy.negotiationPower.toUpperCase())}`);
    console.log(`   Target Price: €${strategy.targetPrice.toLocaleString()}`);
    console.log(`   Opening Offer: €${strategy.minOffer.toLocaleString()}`);
    console.log(`   Maximum Price: €${strategy.maxOffer.toLocaleString()}`);
    
    if (strategy.leverage.length > 0) {
      console.log(colors.green("\n   🎯 Your Leverage:"));
      strategy.leverage.forEach(l => console.log(`      • ${l}`));
    }
    
    console.log(colors.cyan("\n   📋 Tactics:"));
    strategy.tactics.forEach(t => console.log(`      • ${t}`));
    
    if (strategy.redFlags.length > 0) {
      console.log(colors.red("\n   🚩 Red Flags to Investigate:"));
      strategy.redFlags.forEach(r => console.log(`      • ${r}`));
    }
  }
  
  private displayHiddenInsights(property: DetailedPropertyData): void {
    console.log(colors.yellow("\n🔮 HIDDEN INSIGHTS"));
    console.log("-" .repeat(40));
    
    const insights: string[] = [];
    
    // Time-based insights
    if (property.lastUpdated) {
      const lastUpdate = new Date(property.lastUpdated);
      const daysSinceUpdate = Math.floor((Date.now() - lastUpdate.getTime()) / (1000 * 60 * 60 * 24));
      
      if (daysSinceUpdate > 30) {
        insights.push(`📅 No updates for ${daysSinceUpdate} days - seller may have given up`);
      } else if (daysSinceUpdate < 7) {
        insights.push(`🔄 Recently updated - seller still actively marketing`);
      }
    }
    
    // Price pattern insights
    if (property.priceHistory && property.priceHistory.length > 1) {
      const reductions = property.priceHistory.filter((h, i) => 
        i > 0 && h.price < property.priceHistory![i-1].price
      );
      
      if (reductions.length >= 2) {
        insights.push(`📉 Multiple price drops (${reductions.length}) - desperation increasing`);
      }
      
      const totalDrop = property.priceHistory[0].price - property.price;
      const dropPercent = (totalDrop / property.priceHistory[0].price) * 100;
      
      if (dropPercent > 10) {
        insights.push(`💸 Total reduction ${dropPercent.toFixed(1)}% - significant flexibility shown`);
      }
    }
    
    // Seasonal insights
    const month = new Date().getMonth();
    if (month >= 10 || month <= 2) {
      insights.push("❄️ Winter market - sellers more motivated, less competition");
    } else if (month >= 5 && month <= 8) {
      insights.push("☀️ Summer market - tourist buyers active, prices firmer");
    }
    
    // Portal-specific insights
    if (property.portal === "idealista") {
      insights.push("💡 Check 'estadísticas' tab for neighborhood price trends");
      insights.push("🔔 Set up price drop alert to track seller motivation");
    } else if (property.portal === "lucasfox") {
      insights.push("🏢 Premium agency - 5-10% commission likely built into price");
      insights.push("🤝 Agent may have more price flexibility than appears");
    }
    
    // Location-specific insights
    if (property.city.toLowerCase().includes("valencia")) {
      insights.push("🚇 If near metro line 3/5/9, add 10% to property value");
      insights.push("🏖️ Beach proximity (<2km) worth 15-20% premium");
      
      if (property.neighborhood?.toLowerCase().includes("ruzafa") || 
          property.neighborhood?.toLowerCase().includes("carmen")) {
        insights.push("🔥 Trendy neighborhood - strong appreciation potential");
      }
    }
    
    // Feature-based insights
    if (!property.garage && property.bedrooms && property.bedrooms >= 3) {
      insights.push("🚗 No parking for family-sized home - major limitation");
    }
    
    if (property.floor && property.floor.includes("ático") || property.floor?.includes("penthouse")) {
      insights.push("🏙️ Penthouse premium already in price - limited upside");
    }
    
    if (property.energyRating === "A" || property.energyRating === "B") {
      insights.push("💚 Excellent energy rating - €50-100/month savings");
    }
    
    insights.forEach(insight => console.log(`   ${insight}`));
  }
  
  private displayActionPlan(property: DetailedPropertyData, negotiation: NegotiationStrategy): void {
    console.log(colors.bold(colors.green("\n✅ ACTION PLAN")));
    console.log("=" .repeat(80));
    
    const steps: string[] = [];
    
    // Immediate actions
    steps.push("📋 IMMEDIATE (Today):");
    steps.push("   1. Schedule viewing at optimal time (morning for light)");
    steps.push("   2. Research comparable sales in same building/street");
    steps.push("   3. Check property registry for liens/debts");
    
    // Due diligence
    steps.push("\n🔍 DUE DILIGENCE (Before offer):");
    steps.push("   1. Verify actual m² matches listing (often inflated)");
    steps.push("   2. Review last 3 years of community meeting minutes");
    steps.push("   3. Check for planned assessments or major repairs");
    steps.push("   4. Test all appliances, plumbing, electrical");
    
    // Negotiation prep
    steps.push("\n💰 NEGOTIATION PREP:");
    steps.push(`   1. Initial offer: €${negotiation.minOffer.toLocaleString()}`);
    steps.push(`   2. Have inspection contingency ready`);
    steps.push(`   3. Prepare list of repairs/issues found`);
    
    if (negotiation.negotiationPower === "strong") {
      steps.push(`   4. Be ready to walk at €${negotiation.targetPrice.toLocaleString()}`);
    } else {
      steps.push(`   4. Move fast - max 48hr decision time`);
    }
    
    // Financial prep
    steps.push("\n🏦 FINANCIAL PREP:");
    const downPayment = property.price * 0.2;
    const closingCosts = property.price * 0.12; // Spain typically 10-12%
    const totalCash = downPayment + closingCosts;
    
    steps.push(`   1. Down payment (20%): €${downPayment.toLocaleString()}`);
    steps.push(`   2. Closing costs (12%): €${closingCosts.toLocaleString()}`);
    steps.push(`   3. Total cash needed: €${totalCash.toLocaleString()}`);
    steps.push(`   4. Get pre-approval letter from bank`);
    
    // Warning signs to watch
    steps.push("\n⚠️ WALK AWAY IF:");
    steps.push("   • Seller refuses inspection");
    steps.push("   • Major structural issues found");
    steps.push("   • Community has large debts");
    steps.push("   • Seller can't provide clear title");
    steps.push(`   • Price won't budge below €${negotiation.maxOffer.toLocaleString()}`);
    
    steps.forEach(step => console.log(step));
  }
}

// Example properties with detailed data
const detailedProperties: DetailedPropertyData[] = [
  {
    id: "idealista-105729795",
    url: "https://www.idealista.com/inmueble/105729795/",
    portal: "idealista",
    price: 850000,
    location: "Valencia, Spain",
    city: "Valencia",
    size: 200, // You need to fill this
    bedrooms: 4, // You need to fill this
    bathrooms: 2, // You need to fill this
    // TODO: Add more details from the listing
  },
  {
    id: "lucasfox-jav60165",
    url: "https://www.lucasfox.com/property-for-sale/spain/costa-blanca/javea/house-villa/jav60165.html",
    portal: "lucasfox",
    price: 1250000,
    location: "Javea, Costa Blanca, Spain",
    city: "Javea",
    size: 300, // You need to fill this
    bedrooms: 5, // You need to fill this
    bathrooms: 3, // You need to fill this
    // TODO: Add more details
  },
];

// Instructions for data collection
console.log(colors.bold(colors.magenta("\n📝 DATA COLLECTION GUIDE")));
console.log("=" .repeat(80));
console.log("\nTo get the most accurate analysis, collect this data from each listing:");
console.log("\n🏠 BASIC INFO:");
console.log("   • Exact size in m²");
console.log("   • Number of bedrooms and bathrooms");
console.log("   • Floor number and if elevator exists");
console.log("   • Reference number");

console.log("\n📊 MARKET INDICATORS:");
console.log("   • Number of views (visitas)");
console.log("   • Number of favorites");
console.log("   • Last update date");
console.log("   • Original price (if shown)");

console.log("\n✨ FEATURES:");
console.log("   • Garage/parking spaces");
console.log("   • Pool, terrace, garden");
console.log("   • Air conditioning, heating type");
console.log("   • Storage room");

console.log("\n💰 COSTS:");
console.log("   • Community fees (gastos de comunidad)");
console.log("   • IBI (property tax)");
console.log("   • Energy certificate rating");

console.log("\n📅 TIMELINE:");
console.log("   • Year built");
console.log("   • Last renovation year");
console.log("   • When first listed (if available)");

console.log(colors.gray("\n" + "=".repeat(80)));
console.log(colors.yellow("Update the detailedProperties array with this data for full analysis!"));

// Run analysis on first property as example
if (detailedProperties.length > 0) {
  const analyzer = new EnhancedPropertyAnalyzer();
  analyzer.analyzeProperty(detailedProperties[0]);
}