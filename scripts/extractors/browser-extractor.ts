import puppeteer, { Browser, Page } from "puppeteer";
import { BaseExtractor } from "./base-extractor.ts";
import { DOMData, PropertyListing } from "../lib/schema.ts";

/**
 * Real browser-based extractor that circumvents bot detection
 * Uses Puppeteer with stealth techniques for human-like browsing
 */
export class BrowserExtractor extends BaseExtractor {
  private browser: Browser | null = null;
  private page: Page | null = null;
  private sessionStarted = false;

  getName(): string {
    return "Browser";
  }

  /**
   * Initialize browser with stealth configuration
   */
  private async initBrowser(): Promise<void> {
    if (this.browser) return;

    console.log("   🌐 Starting real browser (Chrome)...");
    
    this.browser = await puppeteer.launch({
      headless: true, // Set to false for debugging
      args: [
        '--no-sandbox',
        '--disable-setuid-sandbox',
        '--disable-dev-shm-usage',
        '--disable-accelerated-2d-canvas',
        '--no-first-run',
        '--no-zygote',
        '--disable-gpu',
        '--disable-web-security',
        '--disable-features=VizDisplayCompositor',
        // Anti-detection measures
        '--disable-blink-features=AutomationControlled',
        '--disable-extensions',
        '--disable-plugins',
        '--disable-images', // Faster loading
        '--disable-javascript-harmony-shipping',
        '--user-agent=Mozilla/5.0 (Macintosh; Intel Mac OS X 10_15_7) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/130.0.0.0 Safari/537.36',
      ],
      defaultViewport: {
        width: 1920,
        height: 1080,
      },
      timeout: 30000,
    });

    this.page = await this.browser.newPage();
    
    // Additional stealth measures
    await this.page.evaluateOnNewDocument(() => {
      // Remove webdriver property
      Object.defineProperty(navigator, 'webdriver', {
        get: () => false,
      });
      
      // Mock plugins
      Object.defineProperty(navigator, 'plugins', {
        get: () => [1, 2, 3, 4, 5],
      });
      
      // Mock languages
      Object.defineProperty(navigator, 'languages', {
        get: () => ['es-ES', 'es', 'en'],
      });
      
      // Mock chrome property
      (window as any).chrome = {
        runtime: {},
      };
      
      // Override permissions API
      const originalQuery = window.navigator.permissions.query;
      window.navigator.permissions.query = (parameters) =>
        parameters.name === 'notifications'
          ? Promise.resolve({ state: Notification.permission })
          : originalQuery(parameters);
    });

    // Set realistic headers
    await this.page.setExtraHTTPHeaders({
      'Accept': 'text/html,application/xhtml+xml,application/xml;q=0.9,image/avif,image/webp,image/apng,*/*;q=0.8,application/signed-exchange;v=b3;q=0.7',
      'Accept-Encoding': 'gzip, deflate, br',
      'Accept-Language': 'es-ES,es;q=0.9,en;q=0.8',
      'Cache-Control': 'no-cache',
      'Pragma': 'no-cache',
      'Sec-Ch-Ua': '"Chromium";v="130", "Google Chrome";v="130", "Not?A_Brand";v="99"',
      'Sec-Ch-Ua-Mobile': '?0',
      'Sec-Ch-Ua-Platform': '"macOS"',
      'Sec-Fetch-Dest': 'document',
      'Sec-Fetch-Mode': 'navigate',
      'Sec-Fetch-Site': 'none',
      'Sec-Fetch-User': '?1',
      'Upgrade-Insecure-Requests': '1',
    });

    console.log("   ✅ Browser initialized with stealth configuration");
  }

  /**
   * Human-like delay between actions
   */
  private async humanDelay(minMs = 1000, maxMs = 3000): Promise<void> {
    const delay = Math.random() * (maxMs - minMs) + minMs;
    await new Promise(resolve => setTimeout(resolve, delay));
  }

  /**
   * Simulate human-like mouse movements and scrolling
   */
  private async simulateHumanBehavior(): Promise<void> {
    if (!this.page) return;

    // Random scroll
    await this.page.evaluate(() => {
      window.scrollBy(0, Math.random() * 500 + 100);
    });
    
    await this.humanDelay(500, 1500);
    
    // Random mouse movement
    const viewport = this.page.viewport();
    if (viewport) {
      const x = Math.random() * viewport.width;
      const y = Math.random() * viewport.height;
      await this.page.mouse.move(x, y, { steps: 10 });
    }
    
    await this.humanDelay(200, 800);
  }

  /**
   * Start browsing session by visiting homepage first
   */
  private async startSession(): Promise<boolean> {
    if (this.sessionStarted) return true;

    await this.initBrowser();
    if (!this.page) return false;

    console.log("   🏠 Starting session - visiting homepage like a human...");
    
    try {
      // Visit homepage first
      await this.page.goto("https://www.idealista.com", {
        waitUntil: 'networkidle0',
        timeout: 30000,
      });

      // Simulate human behavior on homepage
      await this.humanDelay(2000, 4000);
      await this.simulateHumanBehavior();
      
      // Maybe click on Valencia link like a real user would
      try {
        const valenciaLink = await this.page.$('a[href*="valencia"]');
        if (valenciaLink && Math.random() < 0.7) {
          console.log("   📍 Clicking Valencia link (human behavior)...");
          await valenciaLink.click();
          await this.page.waitForNavigation({ waitUntil: 'networkidle0' });
          await this.humanDelay(1000, 3000);
          await this.simulateHumanBehavior();
        }
      } catch {
        // Ignore click failures
      }

      this.sessionStarted = true;
      console.log("   ✅ Browser session established");
      return true;

    } catch (error) {
      console.log("   ❌ Session start failed:", (error as Error).message);
      return false;
    }
  }

  async validateSource(): Promise<boolean> {
    try {
      const success = await this.startSession();
      if (success && this.page) {
        // Try visiting a search page
        console.log("   🔍 Testing search page access...");
        const response = await this.page.goto("https://www.idealista.com/venta-viviendas/valencia-valencia/", {
          waitUntil: 'networkidle0',
          timeout: 20000,
        });
        return response?.ok() ?? false;
      }
      return false;
    } catch (error) {
      console.log("   ⚠️ Validation error:", (error as Error).message);
      return false;
    }
  }

  async extractDOM(listing: PropertyListing): Promise<DOMData> {
    await this.startSession();
    if (!this.page) {
      throw new Error("Browser not initialized");
    }

    console.log(`   🏠 Navigating to property ${listing.id}...`);
    
    try {
      // Add referer to look like we came from search
      await this.page.setExtraHTTPHeaders({
        'Referer': 'https://www.idealista.com/venta-viviendas/valencia-valencia/',
      });

      // Navigate to property page
      const response = await this.page.goto(listing.url, {
        waitUntil: 'networkidle0',
        timeout: 30000,
      });

      if (!response?.ok()) {
        // Check for Cloudflare challenge
        const title = await this.page.title();
        if (title.includes('challenge') || title.includes('verificación')) {
          console.log("   🛡️ Cloudflare challenge detected - waiting...");
          await this.humanDelay(5000, 8000);
          await this.page.reload({ waitUntil: 'networkidle0' });
        } else {
          throw new Error(`HTTP ${response?.status()}: Failed to load page`);
        }
      }

      // Simulate human reading behavior
      await this.humanDelay(2000, 5000);
      await this.simulateHumanBehavior();

      // Scroll to see more content
      await this.page.evaluate(() => {
        window.scrollTo(0, document.body.scrollHeight / 2);
      });
      await this.humanDelay(1000, 2000);

      // Extract data using multiple methods
      const html = await this.page.content();
      const metadata = this.extractFromMetadata(html);
      const jsonLd = this.extractFromJsonLd(html);
      const domExtraction = this.extractFromDom(html);
      
      // Try to get additional data from page
      const viewCount = await this.extractViewCountFromPage();
      const updateDate = await this.extractUpdateDateFromPage();

      // Calculate DOM
      const firstSeen = this.findEarliestDate([
        metadata.created as Date | undefined,
        jsonLd.datePosted as Date | undefined,
        domExtraction.publishDate as Date | undefined,
        updateDate,
      ]);

      const now = new Date();
      const currentDOM = Math.floor(
        (now.getTime() - firstSeen.getTime()) / (1000 * 60 * 60 * 24)
      );

      console.log("   ✅ Successfully extracted data from browser");

      return {
        listingId: listing.id,
        firstSeen,
        lastModified: metadata.modified as Date | undefined,
        currentDOM,
        priceHistory: this.extractPriceHistory(html),
        confidence: this.calculateConfidence(metadata, jsonLd, domExtraction),
        source: "browser_extraction",
        metadata: {
          referenceNumber: await this.extractReferenceFromPage(),
          viewCount,
          browserUsed: true,
        },
      };

    } catch (error) {
      console.log("   ⚠️ Browser extraction failed:", (error as Error).message);
      throw error;
    }
  }

  /**
   * Extract view count from page elements
   */
  private async extractViewCountFromPage(): Promise<number> {
    if (!this.page) return 0;

    try {
      const viewCount = await this.page.$eval(
        '[class*="stats"], [class*="visitas"], [data-test*="visits"]',
        (el) => {
          const text = el.textContent || '';
          const match = text.match(/(\d+)\s*visitas?/i);
          return match ? parseInt(match[1]) : 0;
        }
      ).catch(() => 0);

      return viewCount;
    } catch {
      return 0;
    }
  }

  /**
   * Extract update date from page
   */
  private async extractUpdateDateFromPage(): Promise<Date | undefined> {
    if (!this.page) return undefined;

    try {
      const dateText = await this.page.$eval(
        '[class*="updated"], [class*="actualizado"], time',
        (el) => el.textContent || el.getAttribute('datetime') || ''
      ).catch(() => '');

      if (dateText) {
        // Try to parse various date formats
        const dateMatch = dateText.match(/(\d{1,2})[\/.-](\d{1,2})[\/.-](\d{4})/);
        if (dateMatch) {
          const [, day, month, year] = dateMatch;
          return new Date(parseInt(year), parseInt(month) - 1, parseInt(day));
        }
      }
    } catch {
      // Ignore extraction errors
    }

    return undefined;
  }

  /**
   * Extract reference number from page
   */
  private async extractReferenceFromPage(): Promise<string> {
    if (!this.page) return '';

    try {
      const refNumber = await this.page.$eval(
        '[class*="reference"], [class*="referencia"]',
        (el) => {
          const text = el.textContent || '';
          const match = text.match(/(?:ref|referencia)[:\\s]+([A-Z0-9-]+)/i);
          return match ? match[1] : '';
        }
      ).catch(() => '');

      return refNumber;
    } catch {
      return '';
    }
  }

  /**
   * Extract data from metadata (same as human extractor)
   */
  private extractFromMetadata(html: string): Record<string, unknown> {
    const patterns = {
      adCreated: /"adCreated":"(\\d{4}-\\d{2}-\\d{2}T\\d{2}:\\d{2}:\\d{2})"/,
      adModified: /"adModified":"(\\d{4}-\\d{2}-\\d{2}T\\d{2}:\\d{2}:\\d{2})"/,
    };

    const created = patterns.adCreated.exec(html)?.[1];
    const modified = patterns.adModified.exec(html)?.[1];

    return {
      created: created ? new Date(created) : new Date(),
      modified: modified ? new Date(modified) : undefined,
    };
  }

  /**
   * Extract from JSON-LD
   */
  private extractFromJsonLd(html: string): Record<string, unknown> {
    const jsonLdMatch = /<script type="application\/ld\+json">(.*?)<\/script>/s.exec(html)?.[1];
    if (!jsonLdMatch) return {};

    try {
      const data = JSON.parse(jsonLdMatch);
      return {
        datePosted: data.datePosted ? new Date(data.datePosted) : undefined,
        price: data.offers?.price,
      };
    } catch {
      return {};
    }
  }

  /**
   * Extract from DOM elements
   */
  private extractFromDom(html: string): Record<string, unknown> {
    const timeMatch = /<time[^>]*datetime="([^"]+)"/.exec(html);
    return {
      publishDate: timeMatch?.[1] ? new Date(timeMatch[1]) : undefined,
    };
  }

  /**
   * Extract price history
   */
  private extractPriceHistory(html: string): Array<{ date: Date; price: number; change: number }> {
    const priceDropsMatch = /"priceDrops":\[(.*?)\]/.exec(html)?.[1];
    if (!priceDropsMatch) return [];

    try {
      const drops = JSON.parse(`[${priceDropsMatch}]`);
      return drops.map((drop: unknown, index: number) => {
        const dropEntry = drop as { date?: string; newPrice?: number };
        return {
          date: new Date(dropEntry.date || new Date()),
          price: dropEntry.newPrice || 0,
          change: index > 0 ? ((dropEntry.newPrice || 0) - ((drops[index - 1] as { newPrice?: number })?.newPrice || 0)) : 0,
        };
      });
    } catch {
      return [];
    }
  }

  /**
   * Utility methods
   */
  private findEarliestDate(dates: (Date | undefined)[]): Date {
    const validDates = dates.filter((d): d is Date => d instanceof Date && !isNaN(d.getTime()));
    if (validDates.length === 0) return new Date();
    return validDates.reduce((earliest, date) => date < earliest ? date : earliest);
  }

  private calculateConfidence(...sources: Record<string, unknown>[]): number {
    const validSources = sources.filter((s) => s && Object.keys(s).length > 0).length;
    return Math.round((validSources / sources.length) * 100);
  }

  /**
   * Cleanup browser resources
   */
  async cleanup(): Promise<void> {
    if (this.page) {
      await this.page.close();
      this.page = null;
    }
    if (this.browser) {
      await this.browser.close();
      this.browser = null;
    }
    this.sessionStarted = false;
  }
}