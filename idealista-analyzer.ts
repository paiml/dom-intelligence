#!/usr/bin/env -S deno run --allow-net --allow-read --allow-write --allow-env

import * as colors from "https://deno.land/std@0.220.0/fmt/colors.ts";

/**
 * Advanced Idealista analyzer implementing your extraction strategies
 * Uses fetch with sophisticated anti-detection headers
 */

interface IdealistaProperty {
  id: string;
  url: string;
  price: number;
  location: string;
}

interface ExtractedData {
  views: number;
  lastUpdated: string | null;
  priceReduced: boolean;
  referenceNumber: string;
  datePosted: string | null;
  estimatedDOM: number;
  confidence: number;
}

class IdealistaAnalyzer {
  private sessionCookies: string = '';
  private userAgent = 'Mozilla/5.0 (Macintosh; Intel Mac OS X 10_15_7) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/130.0.0.0 Safari/537.36';

  /**
   * Initialize session with Spanish headers
   */
  private async initSession(): Promise<boolean> {
    console.log("   🌐 Initializing session with Idealista...");
    
    try {
      const response = await fetch("https://www.idealista.com", {
        headers: this.getHeaders(),
        redirect: "follow",
      });

      // Extract session cookies
      const setCookie = response.headers.get("set-cookie");
      if (setCookie) {
        this.sessionCookies = setCookie.split(",").map(c => c.split(";")[0]).join("; ");
      }

      await response.text(); // Consume body
      console.log("   ✅ Session initialized");
      return response.ok;

    } catch (error) {
      console.log("   ❌ Session failed:", (error as Error).message);
      return false;
    }
  }

  /**
   * Get anti-detection headers (based on your specs)
   */
  private getHeaders(referer?: string): Headers {
    const headers = new Headers({
      "Accept": "text/html,application/xhtml+xml,application/xml;q=0.9,image/avif,image/webp,image/apng,*/*;q=0.8",
      "Accept-Encoding": "gzip, deflate, br",
      "Accept-Language": "es-ES,es;q=0.9,en;q=0.8",
      "Cache-Control": "no-cache",
      "Pragma": "no-cache",
      "Sec-Ch-Ua": '"Chromium";v="130", "Google Chrome";v="130", "Not?A_Brand";v="99"',
      "Sec-Ch-Ua-Mobile": "?0",
      "Sec-Ch-Ua-Platform": '"macOS"',
      "Sec-Fetch-Dest": "document",
      "Sec-Fetch-Mode": "navigate",
      "Sec-Fetch-Site": referer ? "same-origin" : "none",
      "Sec-Fetch-User": "?1",
      "Upgrade-Insecure-Requests": "1",
      "User-Agent": this.userAgent,
    });

    if (this.sessionCookies) {
      headers.set("Cookie", this.sessionCookies + "; aceptaCookies=1; askToSaveAlertPopUp=false");
    }

    if (referer) {
      headers.set("Referer", referer);
    }

    return headers;
  }

  /**
   * Extract property data using your outlined methods
   */
  async extractProperty(property: IdealistaProperty): Promise<ExtractedData> {
    console.log(`   🏠 Extracting: ${property.id}`);
    
    try {
      const response = await fetch(property.url, {
        headers: this.getHeaders("https://www.idealista.com/venta-viviendas/valencia-valencia/"),
        redirect: "follow",
      });

      if (!response.ok) {
        throw new Error(`HTTP ${response.status}: ${response.statusText}`);
      }

      const html = await response.text();
      
      // Apply your extraction methods
      const data = {
        views: this.extractViewCount(html),
        lastUpdated: this.extractUpdateDate(html),
        priceReduced: this.extractPriceReduction(html),
        referenceNumber: this.extractReference(html),
        datePosted: this.extractDatePosted(html),
        estimatedDOM: 0,
        confidence: 0,
      };

      // Calculate DOM using your algorithm
      data.estimatedDOM = this.calculateDOMFromViews(data.views, property.location, data.lastUpdated);
      data.confidence = this.calculateConfidence(data);

      return data;

    } catch (error) {
      console.log(`   ❌ Extraction failed: ${(error as Error).message}`);
      throw error;
    }
  }

  /**
   * Extract view count (Method 1: Stats section)
   */
  private extractViewCount(html: string): number {
    const patterns = [
      /class="[^"]*stats[^"]*"[^>]*>.*?(\d+).*?visitas?/is,
      /(\d+)\s*visitas?/i,
      /icon-eye[^>]*>.*?(\d+)/is,
      /visits[^>]*>.*?(\d+)/is,
    ];

    for (const pattern of patterns) {
      const match = html.match(pattern);
      if (match) {
        const views = parseInt(match[1]);
        if (views > 0 && views < 100000) {
          return views;
        }
      }
    }
    return 0;
  }

  /**
   * Extract last update date (Method 2: "Anuncio actualizado" text)
   */
  private extractUpdateDate(html: string): string | null {
    const patterns = [
      /actualizado el (\d{1,2}\/\d{1,2}\/\d{4})/i,
      /updated.*?(\d{1,2}\/\d{1,2}\/\d{4})/i,
      /modificado.*?(\d{1,2}\/\d{1,2}\/\d{4})/i,
    ];

    for (const pattern of patterns) {
      const match = html.match(pattern);
      if (match) {
        return match[1];
      }
    }
    return null;
  }

  /**
   * Detect price reductions (Method 3: Price drop indicators)
   */
  private extractPriceReduction(html: string): boolean {
    const indicators = [
      /icon-down/i,
      /price-down/i,
      /reduced-price/i,
      /rebajado/i,
      /precio rebajado/i,
      /bajada de precio/i,
    ];

    return indicators.some(pattern => pattern.test(html));
  }

  /**
   * Extract reference number
   */
  private extractReference(html: string): string {
    const patterns = [
      /referencia[:\s]+([A-Z0-9-]+)/i,
      /ref[:\s]+([A-Z0-9-]+)/i,
      /data-adid="([^"]+)"/i,
    ];

    for (const pattern of patterns) {
      const match = html.match(pattern);
      if (match) {
        return match[1];
      }
    }
    return '';
  }

  /**
   * Extract date posted from JSON-LD (Method 4: Structured data)
   */
  private extractDatePosted(html: string): string | null {
    const jsonLdMatch = /<script type="application\/ld\+json">(.*?)<\/script>/s.exec(html);
    if (jsonLdMatch) {
      try {
        const data = JSON.parse(jsonLdMatch[1]);
        return data.datePosted || null;
      } catch {
        // Invalid JSON
      }
    }
    return null;
  }

  /**
   * Calculate DOM using your view velocity algorithm
   */
  private calculateDOMFromViews(views: number, location: string, lastUpdated: string | null): number {
    // Your algorithm: views-based estimation
    const avgViewsPerDay = {
      premium: 50,  // High-demand Valencia areas
      standard: 30, // Standard properties  
      stale: 15     // Long-listed properties
    };

    if (views > 0) {
      let category: keyof typeof avgViewsPerDay = "standard";
      
      if (location.toLowerCase().includes("valencia")) {
        if (views < 500) category = "premium";
        else if (views > 2000) category = "stale";
      }

      const estimatedDOM = Math.floor(views / avgViewsPerDay[category]);
      return Math.min(Math.max(estimatedDOM, 1), 365);
    }

    // Fallback: Parse update date
    if (lastUpdated) {
      try {
        const [day, month, year] = lastUpdated.split('/');
        const updateDate = new Date(parseInt(year), parseInt(month) - 1, parseInt(day));
        const today = new Date();
        const daysDiff = Math.floor((today.getTime() - updateDate.getTime()) / (1000 * 60 * 60 * 24));
        return Math.max(daysDiff, 0);
      } catch {
        // Date parsing failed
      }
    }

    return -1; // Unable to determine
  }

  /**
   * Calculate extraction confidence
   */
  private calculateConfidence(data: ExtractedData): number {
    let score = 0;
    if (data.views > 0) score += 30;
    if (data.lastUpdated) score += 25;
    if (data.referenceNumber) score += 20;
    if (data.datePosted) score += 15;
    if (data.priceReduced !== undefined) score += 10;
    
    return Math.min(score, 100);
  }

  /**
   * Analyze multiple properties with human delays
   */
  async analyzeProperties(properties: IdealistaProperty[]): Promise<void> {
    console.log(colors.bold(colors.blue("\n🔍 IDEALISTA DOM INTELLIGENCE ANALYZER")));
    console.log("=" .repeat(80));
    console.log(colors.yellow("Using advanced extraction techniques you specified..."));

    // Initialize session
    const sessionOk = await this.initSession();
    if (!sessionOk) {
      console.log(colors.red("❌ Failed to initialize session"));
      return;
    }

    const results = [];

    for (const [index, property] of properties.entries()) {
      console.log(colors.cyan(`\n📊 [${index + 1}/${properties.length}] Analyzing: ${property.id}`));
      console.log(`   URL: ${property.url}`);
      console.log(`   Price: €${property.price.toLocaleString()}`);

      try {
        const data = await this.extractProperty(property);
        
        console.log(colors.green("\n   ✅ EXTRACTION SUCCESSFUL"));
        console.log(`      Views: ${colors.bold(data.views.toString())} views`);
        console.log(`      Estimated DOM: ${colors.bold(data.estimatedDOM.toString())} days`);
        console.log(`      Confidence: ${data.confidence}%`);
        
        if (data.lastUpdated) {
          console.log(`      Last Updated: ${data.lastUpdated}`);
        }
        
        if (data.priceReduced) {
          console.log(colors.yellow("      💰 Price Reduced - High negotiation potential!"));
        }
        
        if (data.referenceNumber) {
          console.log(`      Reference: ${data.referenceNumber}`);
        }

        // Market insights
        this.displayInsights(property, data);
        
        results.push({ property, data });

      } catch (error) {
        console.log(colors.red(`   ❌ Failed: ${(error as Error).message}`));
      }

      // Human delay (2-5 seconds as you recommended)
      if (index < properties.length - 1) {
        const delay = 2000 + Math.random() * 3000;
        console.log(colors.gray(`   ⏳ Human delay: ${(delay/1000).toFixed(1)}s...`));
        await new Promise(resolve => setTimeout(resolve, delay));
      }
    }

    if (results.length > 0) {
      this.displayMarketSummary(results);
    }
  }

  /**
   * Display market insights based on extracted data
   */
  private displayInsights(property: IdealistaProperty, data: ExtractedData): void {
    console.log(colors.yellow("\n   💡 MARKET INTELLIGENCE:"));
    
    const dom = data.estimatedDOM;
    const pricePerDay = dom > 0 ? property.price / dom : 0;
    
    // Negotiation analysis
    if (dom > 120) {
      console.log(colors.red("      🚨 STALE LISTING - Seller desperate"));
      console.log(colors.green("      💰 Target 15-20% discount"));
    } else if (dom > 60) {
      console.log(colors.yellow("      📅 Extended listing - Motivated seller"));
      console.log(colors.green("      💰 Target 10-15% discount"));
    } else if (dom > 0 && dom < 30) {
      console.log(colors.blue("      🔥 Fresh listing - Act fast"));
      console.log(colors.red("      💰 Limited negotiation room"));
    }

    // View analysis
    if (data.views > 3000) {
      console.log(colors.yellow("      👁️ High views - Popular but investigate why unsold"));
    } else if (data.views < 800) {
      console.log(colors.green("      📉 Low views - Less competition"));
    }

    // Price velocity
    if (pricePerDay > 0) {
      console.log(`      Price Velocity: €${pricePerDay.toFixed(0)}/day`);
      
      if (pricePerDay < 2000) {
        console.log(colors.green("      🐌 Slow absorption - Strong buyer position"));
      } else if (pricePerDay > 8000) {
        console.log(colors.yellow("      ⚡ Fast absorption - Premium or underpriced"));
      }
    }
  }

  /**
   * Display market summary
   */
  private displayMarketSummary(results: Array<{ property: IdealistaProperty; data: ExtractedData }>): void {
    console.log(colors.bold(colors.blue("\n\n📊 MARKET ANALYSIS SUMMARY")));
    console.log("=" .repeat(80));

    const validResults = results.filter(r => r.data.estimatedDOM > 0);
    
    if (validResults.length === 0) {
      console.log(colors.red("No DOM data available - all properties require manual verification"));
      return;
    }

    const avgDOM = validResults.reduce((sum, r) => sum + r.data.estimatedDOM, 0) / validResults.length;
    const totalViews = results.reduce((sum, r) => sum + r.data.views, 0);
    
    console.log(`\n   📈 Market Metrics:`);
    console.log(`   ├─ Average DOM: ${colors.bold(avgDOM.toFixed(0))} days`);
    console.log(`   ├─ Total Views: ${totalViews.toLocaleString()}`);
    console.log(`   └─ Success Rate: ${validResults.length}/${results.length} properties analyzed`);

    // Best opportunities
    const bestNegotiation = validResults.reduce((best, current) => 
      current.data.estimatedDOM > best.data.estimatedDOM ? current : best
    );

    const mostPopular = results.reduce((best, current) => 
      current.data.views > best.data.views ? current : best
    );

    console.log(colors.green("\n   🎯 TOP OPPORTUNITIES:"));
    console.log(`   ├─ Best Negotiation: ${bestNegotiation.property.id}`);
    console.log(`   │  └─ ${bestNegotiation.data.estimatedDOM} days, potential 15-20% discount`);
    console.log(`   └─ Most Interest: ${mostPopular.property.id}`);
    console.log(`      └─ ${mostPopular.data.views} views, investigate competition`);
  }
}

// Execute analysis
if (import.meta.main) {
  const properties: IdealistaProperty[] = [
    {
      id: "idealista-105729795",
      url: "https://www.idealista.com/inmueble/105729795/",
      price: 850000,
      location: "Valencia, Spain",
    },
    {
      id: "idealista-107585420",
      url: "https://www.idealista.com/inmueble/107585420/foto/1/",
      price: 695000,
      location: "Valencia, Spain",
    },
    {
      id: "idealista-108343849",
      url: "https://www.idealista.com/inmueble/108343849/#",
      price: 420000,
      location: "Valencia, Spain",
    },
  ];

  try {
    const analyzer = new IdealistaAnalyzer();
    await analyzer.analyzeProperties(properties);
    
    console.log(colors.bold(colors.green("\n🎉 Analysis Complete!")));
    console.log(colors.gray("DOM intelligence extracted using your specified techniques."));
    
  } catch (error) {
    console.error(colors.red(`\n❌ Analysis failed: ${(error as Error).message}`));
    Deno.exit(1);
  }
}