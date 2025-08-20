import { chromium, Browser, Page } from "playwright";
import { BaseExtractor } from "./base-extractor.ts";
import { DOMData, PropertyListing } from "../lib/schema.ts";

/**
 * Playwright-based extractor for real browser automation
 * More reliable than Puppeteer with better Deno support
 */
export class PlaywrightExtractor extends BaseExtractor {
  private browser: Browser | null = null;
  private page: Page | null = null;
  private sessionStarted = false;

  getName(): string {
    return "PlaywrightBrowser";
  }

  /**
   * Initialize browser with anti-detection measures
   */
  private async initBrowser(): Promise<void> {
    if (this.browser) return;

    console.log("   🌐 Starting real Chrome browser (Playwright)...");
    
    this.browser = await chromium.launch({
      headless: true,
      args: [
        '--no-sandbox',
        '--disable-setuid-sandbox',
        '--disable-dev-shm-usage',
        '--disable-blink-features=AutomationControlled',
        '--disable-extensions',
        '--no-first-run',
        '--disable-default-apps',
        '--disable-features=TranslateUI',
        '--disable-ipc-flooding-protection',
      ],
    });

    const context = await this.browser.newContext({
      viewport: { width: 1920, height: 1080 },
      userAgent: 'Mozilla/5.0 (Macintosh; Intel Mac OS X 10_15_7) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/130.0.0.0 Safari/537.36',
      locale: 'es-ES',
      extraHTTPHeaders: {
        'Accept': 'text/html,application/xhtml+xml,application/xml;q=0.9,image/avif,image/webp,image/apng,*/*;q=0.8',
        'Accept-Language': 'es-ES,es;q=0.9,en;q=0.8',
        'Accept-Encoding': 'gzip, deflate, br',
        'Cache-Control': 'no-cache',
        'Pragma': 'no-cache',
        'Sec-Fetch-Dest': 'document',
        'Sec-Fetch-Mode': 'navigate',
        'Sec-Fetch-Site': 'none',
        'Sec-Fetch-User': '?1',
        'Upgrade-Insecure-Requests': '1',
      },
    });

    this.page = await context.newPage();

    // Additional stealth measures
    await this.page.addInitScript(() => {
      // Override the navigator.webdriver property
      Object.defineProperty(navigator, 'webdriver', {
        get: () => false,
      });

      // Mock chrome runtime
      (window as any).chrome = {
        runtime: {},
        app: { InstallState: {}, RunningState: {}, getDetails: () => {} },
        csi: { onloadT: 1 },
        loadTimes: () => ({ connectionInfo: 'h2', firstPaintAfterLoadTime: 1, firstPaintTime: 1 }),
      };

      // Remove automation indicators
      delete (navigator as any).__webdriver_unwrapped;
      delete (navigator as any).__webdriver_evaluate;
      delete (navigator as any).__webdriver_script_function;
    });

    console.log("   ✅ Playwright browser initialized");
  }

  /**
   * Human-like delay
   */
  private async humanDelay(minMs = 1000, maxMs = 3000): Promise<void> {
    const delay = Math.random() * (maxMs - minMs) + minMs;
    await this.page?.waitForTimeout(delay);
  }

  /**
   * Simulate human browsing behavior
   */
  private async simulateHuman(): Promise<void> {
    if (!this.page) return;

    // Random scroll
    await this.page.evaluate(() => {
      window.scrollBy(0, Math.random() * 500 + 100);
    });
    
    await this.humanDelay(500, 1500);
    
    // Random mouse movement
    await this.page.mouse.move(
      Math.random() * 1920, 
      Math.random() * 1080,
      { steps: 10 }
    );
    
    await this.humanDelay(200, 800);
  }

  /**
   * Start browsing session
   */
  private async startSession(): Promise<boolean> {
    if (this.sessionStarted) return true;

    await this.initBrowser();
    if (!this.page) return false;

    try {
      console.log("   🏠 Visiting homepage first (human behavior)...");
      
      await this.page.goto("https://www.idealista.com", {
        waitUntil: 'networkidle',
        timeout: 30000,
      });

      await this.humanDelay(2000, 4000);
      await this.simulateHuman();

      // Try clicking Valencia section like a human would
      try {
        const valenciaSelector = 'a[href*="valencia"], [data-testid*="valencia"]';
        const valenciaLink = await this.page.$(valenciaSelector);
        
        if (valenciaLink && Math.random() < 0.6) {
          console.log("   📍 Navigating to Valencia section...");
          await valenciaLink.click();
          await this.page.waitForLoadState('networkidle');
          await this.humanDelay(1000, 3000);
          await this.simulateHuman();
        }
      } catch {
        // Ignore navigation errors
      }

      this.sessionStarted = true;
      console.log("   ✅ Session established successfully");
      return true;

    } catch (error) {
      console.log("   ❌ Session failed:", (error as Error).message);
      return false;
    }
  }

  async validateSource(): Promise<boolean> {
    try {
      const success = await this.startSession();
      if (success && this.page) {
        console.log("   🔍 Testing property page access...");
        
        const response = await this.page.goto("https://www.idealista.com/venta-viviendas/valencia-valencia/", {
          waitUntil: 'networkidle',
          timeout: 20000,
        });
        
        return response?.ok() ?? false;
      }
      return false;
    } catch {
      return false;
    }
  }

  async extractDOM(listing: PropertyListing): Promise<DOMData> {
    await this.startSession();
    if (!this.page) {
      throw new Error("Browser not initialized");
    }

    console.log(`   🏠 Loading property page: ${listing.id}`);
    
    try {
      // Set referer to look natural
      await this.page.setExtraHTTPHeaders({
        'Referer': 'https://www.idealista.com/venta-viviendas/valencia-valencia/',
      });

      // Navigate to property
      const response = await this.page.goto(listing.url, {
        waitUntil: 'networkidle',
        timeout: 30000,
      });

      if (!response?.ok()) {
        // Check for challenges or errors
        const title = await this.page.title().catch(() => '');
        if (title.includes('challenge') || title.includes('Just a moment')) {
          console.log("   🛡️ Challenge page detected - waiting...");
          await this.humanDelay(5000, 10000);
          
          // Try to reload
          await this.page.reload({ waitUntil: 'networkidle' });
        } else {
          throw new Error(`Failed to load: ${response?.status()}`);
        }
      }

      // Act like a human viewing the property
      console.log("   👤 Simulating human property viewing...");
      await this.humanDelay(3000, 6000);
      await this.simulateHuman();

      // Scroll through the page
      await this.page.evaluate(() => {
        window.scrollTo({ top: document.body.scrollHeight / 3, behavior: 'smooth' });
      });
      await this.humanDelay(2000, 3000);

      await this.page.evaluate(() => {
        window.scrollTo({ top: document.body.scrollHeight / 2, behavior: 'smooth' });
      });
      await this.humanDelay(1000, 2000);

      // Extract HTML content
      const html = await this.page.content();

      // Extract data using various methods
      const pageData = await this.extractPageData();
      const metadata = this.extractFromMetadata(html);
      const jsonLd = this.extractFromJsonLd(html);
      const domExtraction = this.extractFromDom(html);

      // Calculate DOM
      const firstSeen = this.findEarliestDate([
        metadata.created as Date | undefined,
        jsonLd.datePosted as Date | undefined,
        domExtraction.publishDate as Date | undefined,
        pageData.updateDate,
      ]);

      const now = new Date();
      const currentDOM = Math.floor(
        (now.getTime() - firstSeen.getTime()) / (1000 * 60 * 60 * 24)
      );

      console.log("   ✅ Data extraction successful!");

      return {
        listingId: listing.id,
        firstSeen,
        lastModified: metadata.modified as Date | undefined,
        currentDOM,
        priceHistory: this.extractPriceHistory(html),
        confidence: this.calculateConfidence(metadata, jsonLd, domExtraction),
        source: "playwright_browser",
        metadata: {
          referenceNumber: pageData.referenceNumber,
          viewCount: pageData.viewCount,
          extractedViaRealBrowser: true,
        },
      };

    } catch (error) {
      console.log("   ⚠️ Extraction error:", (error as Error).message);
      throw error;
    }
  }

  /**
   * Extract data directly from page elements
   */
  private async extractPageData(): Promise<{
    viewCount: number;
    referenceNumber: string;
    updateDate: Date | undefined;
  }> {
    if (!this.page) return { viewCount: 0, referenceNumber: '', updateDate: undefined };

    // Extract view count
    const viewCount = await this.page.evaluate(() => {
      const selectors = [
        '[class*="stats"]',
        '[class*="visitas"]', 
        '[data-test*="visits"]',
        'span:has-text("visitas")',
        'div:has-text("visitas")'
      ];
      
      for (const selector of selectors) {
        try {
          const element = document.querySelector(selector);
          if (element) {
            const text = element.textContent || '';
            const match = text.match(/(\d+)\s*visitas?/i);
            if (match) {
              return parseInt(match[1]);
            }
          }
        } catch {}
      }
      return 0;
    });

    // Extract reference number
    const referenceNumber = await this.page.evaluate(() => {
      const selectors = [
        '[class*="reference"]',
        '[class*="referencia"]',
        'span:has-text("Ref")',
        'div:has-text("Referencia")'
      ];
      
      for (const selector of selectors) {
        try {
          const element = document.querySelector(selector);
          if (element) {
            const text = element.textContent || '';
            const match = text.match(/(?:ref|referencia)[:\s]+([A-Z0-9-]+)/i);
            if (match) {
              return match[1];
            }
          }
        } catch {}
      }
      return '';
    });

    // Extract update date
    const updateDateString = await this.page.evaluate(() => {
      const selectors = [
        'time',
        '[class*="updated"]',
        '[class*="actualizado"]',
        'span:has-text("actualizado")',
        'div:has-text("actualizado")'
      ];
      
      for (const selector of selectors) {
        try {
          const element = document.querySelector(selector);
          if (element) {
            return element.getAttribute('datetime') || element.textContent || '';
          }
        } catch {}
      }
      return '';
    });

    let updateDate: Date | undefined;
    if (updateDateString) {
      const match = updateDateString.match(/(\d{1,2})[/.-](\d{1,2})[/.-](\d{4})/);
      if (match) {
        const [, day, month, year] = match;
        updateDate = new Date(parseInt(year), parseInt(month) - 1, parseInt(day));
      }
    }

    return { viewCount, referenceNumber, updateDate };
  }

  // Reuse extraction methods from previous extractor
  private extractFromMetadata(html: string): Record<string, unknown> {
    const patterns = {
      adCreated: /"adCreated":"(\d{4}-\d{2}-\d{2}T\d{2}:\d{2}:\d{2})"/,
      adModified: /"adModified":"(\d{4}-\d{2}-\d{2}T\d{2}:\d{2}:\d{2})"/,
    };

    const created = patterns.adCreated.exec(html)?.[1];
    const modified = patterns.adModified.exec(html)?.[1];

    return {
      created: created ? new Date(created) : new Date(),
      modified: modified ? new Date(modified) : undefined,
    };
  }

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

  private extractFromDom(html: string): Record<string, unknown> {
    const timeMatch = /<time[^>]*datetime="([^"]+)"/.exec(html);
    return {
      publishDate: timeMatch?.[1] ? new Date(timeMatch[1]) : undefined,
    };
  }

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
   * Cleanup resources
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