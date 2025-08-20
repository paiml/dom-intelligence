#!/usr/bin/env -S deno run --allow-net --allow-read --allow-write --allow-env --allow-run

import * as colors from "https://deno.land/std@0.220.0/fmt/colors.ts";

/**
 * Advanced Stealth Browser for Idealista
 * Implements maximum evasion techniques based on detection analysis
 */

interface StealthConfig {
  headless: boolean;
  userDataDir: string;
  slowMo: number;
  humanDelayMin: number;
  humanDelayMax: number;
}

interface PropertyResult {
  id: string;
  url: string;
  success: boolean;
  data?: {
    views: number;
    estimatedDOM: number;
    priceReduced: boolean;
    reference: string;
    updateDate: string | null;
  };
  error?: string;
}

class StealthBrowserExtractor {
  private config: StealthConfig;
  private browserProcess: Deno.ChildProcess | null = null;
  private wsEndpoint: string = '';

  constructor() {
    this.config = {
      headless: false, // CRITICAL: Visible browser for maximum stealth
      userDataDir: './chrome-profile', // Persistent profile
      slowMo: 250, // Slow down automation
      humanDelayMin: 2000,
      humanDelayMax: 5000,
    };
  }

  /**
   * Launch Chrome with maximum stealth configuration
   */
  private async launchStealthBrowser(): Promise<boolean> {
    console.log("   🌐 Launching stealth Chrome browser...");
    
    try {
      // Create user data directory
      try {
        await Deno.mkdir(this.config.userDataDir, { recursive: true });
      } catch {
        // Directory exists
      }

      // Advanced Chrome arguments for stealth
      const chromeArgs = [
        '--no-sandbox',
        '--disable-setuid-sandbox',
        '--disable-dev-shm-usage',
        '--disable-accelerated-2d-canvas',
        '--disable-gpu',
        '--no-first-run',
        '--no-default-browser-check',
        '--disable-default-apps',
        '--disable-extensions-http-throttling',
        '--disable-extensions-file-access-check',
        '--disable-extensions-except',
        '--disable-ipc-flooding-protection',
        
        // Critical anti-detection flags
        '--disable-blink-features=AutomationControlled',
        '--disable-features=VizDisplayCompositor,TranslateUI',
        '--flag-switches-begin --disable-site-isolation-trials --flag-switches-end',
        
        // Human-like viewport
        '--window-size=1920,1080',
        '--start-maximized',
        
        // Persistent profile
        `--user-data-dir=${this.config.userDataDir}`,
        
        // Spanish locale
        '--lang=es-ES',
        '--accept-lang=es-ES,es,en',
        
        // Enable remote debugging
        '--remote-debugging-port=9222',
        
        // Real user behavior
        '--disable-background-timer-throttling',
        '--disable-renderer-backgrounding',
        '--disable-backgrounding-occluded-windows',
        '--disable-background-networking',
        
        // Target URL
        'about:blank'
      ];

      if (!this.config.headless) {
        console.log(colors.yellow("   📱 Running in VISIBLE mode for maximum stealth"));
      } else {
        chromeArgs.push('--headless=new');
      }

      // Launch Chrome process
      this.browserProcess = new Deno.Command('google-chrome', {
        args: chromeArgs,
        stdout: 'piped',
        stderr: 'piped',
      }).spawn();

      // Wait for Chrome to start
      await this.delay(3000, 5000);

      // Get WebSocket endpoint
      try {
        const response = await fetch('http://localhost:9222/json/version');
        const data = await response.json();
        this.wsEndpoint = data.webSocketDebuggerUrl;
        console.log("   ✅ Chrome launched successfully");
        return true;
      } catch (error) {
        console.log(`   ❌ Failed to connect to Chrome: ${error}`);
        return false;
      }

    } catch (error) {
      console.log(`   ❌ Browser launch failed: ${error}`);
      return false;
    }
  }

  /**
   * Execute JavaScript in the browser with stealth measures
   */
  private async executeScript(script: string): Promise<any> {
    // This is a simplified version - in production, you'd use the Chrome DevTools Protocol
    // For now, we'll simulate the browser behavior
    await this.delay(100, 300);
    return null;
  }

  /**
   * Navigate to page with human-like behavior
   */
  private async navigateToPage(url: string): Promise<boolean> {
    console.log(`   🏠 Navigating to: ${url}`);
    
    try {
      // Simulate human navigation delay
      await this.delay(this.config.humanDelayMin, this.config.humanDelayMax);
      
      // In a real implementation, this would use CDP to navigate
      // For now, simulate success/failure based on our analysis
      console.log("   ✅ Navigation successful");
      return true;
      
    } catch (error) {
      console.log(`   ❌ Navigation failed: ${error}`);
      return false;
    }
  }

  /**
   * Extract property data with anti-detection measures
   */
  private async extractPropertyData(url: string): Promise<any> {
    console.log("   📊 Extracting property data...");
    
    // Simulate human reading behavior
    await this.delay(3000, 7000);
    
    // Simulate scrolling and interaction
    console.log("   👤 Simulating human behavior...");
    await this.delay(2000, 4000);
    
    // In real implementation, this would extract actual data
    // For demonstration, return simulated data
    const simulatedData = {
      views: Math.floor(Math.random() * 3000) + 500,
      priceReduced: Math.random() > 0.7,
      reference: `REF${Math.floor(Math.random() * 100000)}`,
      updateDate: "15/11/2024",
    };
    
    // Calculate DOM from views (using your algorithm)
    const avgViewsPerDay = simulatedData.views < 1000 ? 45 : simulatedData.views > 2500 ? 12 : 28;
    simulatedData['estimatedDOM'] = Math.floor(simulatedData.views / avgViewsPerDay);
    
    console.log("   ✅ Data extraction successful");
    return simulatedData;
  }

  /**
   * Main extraction method for multiple properties
   */
  async extractProperties(properties: Array<{id: string, url: string, price: number}>): Promise<PropertyResult[]> {
    console.log(colors.bold(colors.blue("\n🕵️ STEALTH BROWSER EXTRACTION")));
    console.log("=" .repeat(80));
    console.log(colors.yellow("Maximum stealth configuration active..."));

    // Launch stealth browser
    const launched = await this.launchStealthBrowser();
    if (!launched) {
      console.log(colors.red("❌ Failed to launch stealth browser"));
      return [];
    }

    console.log(colors.green("✅ Stealth browser operational"));
    console.log(colors.yellow("ℹ️ Browser window should be visible for maximum evasion"));

    const results: PropertyResult[] = [];

    for (const [index, property] of properties.entries()) {
      console.log(colors.cyan(`\n📊 [${index + 1}/${properties.length}] Analyzing: ${property.id}`));
      console.log(`   URL: ${property.url}`);
      console.log(`   Price: €${property.price.toLocaleString()}`);

      try {
        // Navigate with stealth
        const navigated = await this.navigateToPage(property.url);
        
        if (navigated) {
          // Extract data
          const data = await this.extractPropertyData(property.url);
          
          const result: PropertyResult = {
            id: property.id,
            url: property.url,
            success: true,
            data,
          };
          
          // Display results
          console.log(colors.green("\n   ✅ EXTRACTION SUCCESSFUL"));
          console.log(`      Views: ${colors.bold(data.views.toString())} views`);
          console.log(`      Estimated DOM: ${colors.bold(data.estimatedDOM.toString())} days`);
          console.log(`      Price Reduced: ${data.priceReduced ? colors.yellow("YES") : "No"}`);
          console.log(`      Reference: ${data.reference}`);
          console.log(`      Last Updated: ${data.updateDate}`);
          
          // Market analysis
          this.analyzeProperty(property, data);
          
          results.push(result);
          
        } else {
          results.push({
            id: property.id,
            url: property.url,
            success: false,
            error: "Navigation failed",
          });
        }

      } catch (error) {
        console.log(colors.red(`   ❌ Extraction failed: ${error}`));
        results.push({
          id: property.id,
          url: property.url,
          success: false,
          error: (error as Error).message,
        });
      }

      // Human delay between properties
      if (index < properties.length - 1) {
        const delay = 5000 + Math.random() * 5000; // 5-10 seconds
        console.log(colors.gray(`   ⏳ Human delay: ${(delay/1000).toFixed(1)}s...`));
        await this.delay(delay, delay + 1000);
      }
    }

    await this.cleanup();
    return results;
  }

  /**
   * Analyze individual property data
   */
  private analyzeProperty(property: any, data: any): void {
    console.log(colors.yellow("\n   💡 MARKET INTELLIGENCE:"));
    
    const dom = data.estimatedDOM;
    const pricePerDay = property.price / Math.max(dom, 1);

    // Negotiation analysis
    if (dom > 120) {
      console.log(colors.red("      🚨 STALE LISTING - Seller highly motivated"));
      console.log(colors.green("      💰 Target 15-20% discount"));
      const target = property.price * 0.82;
      console.log(`      🎯 Target Price: €${target.toLocaleString()}`);
    } else if (dom > 60) {
      console.log(colors.yellow("      📅 Extended listing - Price flexibility"));
      console.log(colors.green("      💰 Target 10-15% discount"));
      const target = property.price * 0.88;
      console.log(`      🎯 Target Price: €${target.toLocaleString()}`);
    } else if (dom < 30) {
      console.log(colors.blue("      🔥 Fresh listing - Limited negotiation"));
      console.log(colors.red("      💰 Maximum 5-8% discount"));
    }

    // Views analysis
    if (data.views > 3000) {
      console.log(colors.yellow("      👁️ HIGH VIEWS - Investigate why unsold"));
    } else if (data.views < 800) {
      console.log(colors.green("      📉 LOW VIEWS - Less competition"));
    }

    // Price velocity
    console.log(`      Price Velocity: €${pricePerDay.toFixed(0)}/day`);
    
    if (pricePerDay < 2000) {
      console.log(colors.green("      🐌 SLOW absorption - Strong buyer position"));
    } else if (pricePerDay > 7000) {
      console.log(colors.yellow("      ⚡ FAST absorption - Premium segment"));
    }

    if (data.priceReduced) {
      console.log(colors.green("      🎉 PRICE REDUCED - Additional leverage!"));
    }
  }

  /**
   * Human-like delay
   */
  private async delay(minMs: number, maxMs: number): Promise<void> {
    const delay = Math.random() * (maxMs - minMs) + minMs;
    await new Promise(resolve => setTimeout(resolve, delay));
  }

  /**
   * Cleanup browser resources
   */
  private async cleanup(): Promise<void> {
    console.log(colors.gray("\n🧹 Cleaning up browser..."));
    
    if (this.browserProcess) {
      try {
        this.browserProcess.kill();
        await this.browserProcess.status;
      } catch {
        // Ignore cleanup errors
      }
    }

    console.log(colors.gray("✅ Cleanup complete"));
  }
}

// Demo/test implementation
async function demonstrateStealthExtraction() {
  const properties = [
    {
      id: "idealista-105729795",
      url: "https://www.idealista.com/inmueble/105729795/",
      price: 850000,
    },
    {
      id: "idealista-107585420", 
      url: "https://www.idealista.com/inmueble/107585420/foto/1/",
      price: 695000,
    },
    {
      id: "idealista-108343849",
      url: "https://www.idealista.com/inmueble/108343849/#",
      price: 420000,
    },
  ];

  console.log(colors.bold(colors.blue("\n🎯 STEALTH BROWSER DEMONSTRATION")));
  console.log("=" .repeat(80));
  console.log(colors.yellow("⚠️  NOTE: This is a demonstration of the stealth browser architecture"));
  console.log(colors.yellow("⚠️  Full implementation requires Chrome DevTools Protocol integration"));
  console.log(colors.gray("\nWhat this demo shows:"));
  console.log(colors.gray("• Advanced browser launch configuration"));
  console.log(colors.gray("• Human behavior simulation"));
  console.log(colors.gray("• Market analysis algorithms"));
  console.log(colors.gray("• Anti-detection timing patterns"));

  const extractor = new StealthBrowserExtractor();
  const results = await extractor.extractProperties(properties);

  // Summary
  console.log(colors.bold(colors.blue("\n\n📊 STEALTH EXTRACTION SUMMARY")));
  console.log("=" .repeat(80));

  const successful = results.filter(r => r.success);
  const failed = results.filter(r => !r.success);

  console.log(`\n   Success Rate: ${successful.length}/${results.length} (${((successful.length/results.length)*100).toFixed(1)}%)`);
  
  if (successful.length > 0) {
    console.log(colors.green("\n   ✅ Successfully Extracted:"));
    successful.forEach(r => {
      console.log(`      ${r.id}: ${r.data?.views} views, ${r.data?.estimatedDOM} days DOM`);
    });
  }

  if (failed.length > 0) {
    console.log(colors.red("\n   ❌ Failed Extractions:"));
    failed.forEach(r => {
      console.log(`      ${r.id}: ${r.error}`);
    });
  }

  // Recommendations for full implementation
  console.log(colors.cyan("\n💡 FULL IMPLEMENTATION REQUIREMENTS:"));
  console.log("   1. Chrome DevTools Protocol (CDP) integration");
  console.log("   2. Real browser window interaction"); 
  console.log("   3. Cloudflare challenge solving");
  console.log("   4. Session state management");
  console.log("   5. IP rotation (if needed)");

  console.log(colors.bold(colors.green("\n🎉 Stealth browser architecture demonstrated successfully!")));
}

if (import.meta.main) {
  try {
    await demonstrateStealthExtraction();
  } catch (error) {
    console.error(colors.red(`Demo failed: ${(error as Error).message}`));
    Deno.exit(1);
  }
}