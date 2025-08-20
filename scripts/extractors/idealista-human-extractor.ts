import { BaseExtractor } from "./base-extractor.ts";
import { DOMData, PropertyListing } from "../lib/schema.ts";

/**
 * Human-like Idealista extractor for personal use
 * Mimics normal browser behavior for occasional property lookups
 */
export class IdealistaHumanExtractor extends BaseExtractor {
  private cookies: Map<string, string> = new Map();
  private lastRequestTime = 0;
  private sessionStarted = false;

  getName(): string {
    return "IdealistaHuman";
  }

  /**
   * Wait like a human would between actions
   */
  private async humanDelay(minSeconds = 2, maxSeconds = 5): Promise<void> {
    const delay = Math.random() * (maxSeconds - minSeconds) + minSeconds;
    console.log(`   ⏳ Waiting ${delay.toFixed(1)}s (like a human would)...`);
    await new Promise(resolve => setTimeout(resolve, delay * 1000));
  }

  /**
   * Get realistic browser headers that match actual Chrome
   */
  private getHumanHeaders(referer?: string): Headers {
    const headers = new Headers({
      "Accept": "text/html,application/xhtml+xml,application/xml;q=0.9,image/avif,image/webp,image/apng,*/*;q=0.8,application/signed-exchange;v=b3;q=0.7",
      "Accept-Encoding": "gzip, deflate, br, zstd",
      "Accept-Language": "es-ES,es;q=0.9,en;q=0.8,ca;q=0.7",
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
      "User-Agent": "Mozilla/5.0 (Macintosh; Intel Mac OS X 10_15_7) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/130.0.0.0 Safari/537.36",
    });

    // Add cookies if we have them
    if (this.cookies.size > 0) {
      const cookieString = Array.from(this.cookies.entries())
        .map(([key, value]) => `${key}=${value}`)
        .join("; ");
      headers.set("Cookie", cookieString);
    }

    if (referer) {
      headers.set("Referer", referer);
    }

    return headers;
  }

  /**
   * Start a browsing session like a human would (visit homepage first)
   */
  private async startSession(): Promise<boolean> {
    if (this.sessionStarted) return true;

    console.log("   🌐 Starting browsing session (visiting homepage first, like a human)...");
    
    try {
      // First visit the homepage like a normal user
      const response = await fetch("https://www.idealista.com", {
        headers: this.getHumanHeaders(),
        redirect: "follow",
      });

      // Store any cookies
      const setCookies = response.headers.get("set-cookie");
      if (setCookies) {
        this.parseCookies(setCookies);
      }

      if (response.ok) {
        await response.text(); // Consume body
        this.sessionStarted = true;
        console.log("   ✅ Session established");
        
        // Human would look around a bit
        await this.humanDelay(1, 3);
        return true;
      }

      console.log("   ⚠️ Homepage returned:", response.status);
      await response.text(); // Consume body
      return false;
    } catch (error) {
      console.log("   ❌ Session start failed:", (error as Error).message);
      return false;
    }
  }

  /**
   * Parse and store cookies from response
   */
  private parseCookies(setCookieHeader: string): void {
    const cookies = setCookieHeader.split(",").map(c => c.trim());
    for (const cookie of cookies) {
      const [keyValue] = cookie.split(";");
      const [key, value] = keyValue?.split("=") || [];
      if (key && value) {
        this.cookies.set(key.trim(), value.trim());
      }
    }
  }

  async validateSource(): Promise<boolean> {
    // Start a session first
    if (!await this.startSession()) {
      return false;
    }

    try {
      // Visit a search page like a user would
      await this.humanDelay(2, 4);
      console.log("   🔍 Checking Valencia properties (like a human browsing)...");
      
      const response = await fetch("https://www.idealista.com/venta-viviendas/valencia-valencia/", {
        headers: this.getHumanHeaders("https://www.idealista.com"),
      });

      const setCookies = response.headers.get("set-cookie");
      if (setCookies) {
        this.parseCookies(setCookies);
      }

      await response.text(); // Always consume response
      return response.ok;
    } catch {
      return false;
    }
  }

  async extractDOM(listing: PropertyListing): Promise<DOMData> {
    // Ensure we have a session
    if (!this.sessionStarted) {
      await this.startSession();
    }

    // Rate limit ourselves like a human
    const timeSinceLastRequest = Date.now() - this.lastRequestTime;
    if (timeSinceLastRequest < 3000) {
      await this.humanDelay(3, 6);
    }

    console.log(`   🏠 Viewing property ${listing.referenceNumber} (like a regular user)...`);

    try {
      // Maybe visit a search page first sometimes (30% chance)
      if (Math.random() < 0.3 && this.sessionStarted) {
        console.log("   📋 Browsing search results first...");
        const searchUrl = "https://www.idealista.com/venta-viviendas/valencia-valencia/";
        const searchResponse = await fetch(searchUrl, {
          headers: this.getHumanHeaders("https://www.idealista.com"),
        });
        await searchResponse.text();
        await this.humanDelay(2, 4);
      }

      // Now visit the actual property
      const response = await fetch(listing.url, {
        headers: this.getHumanHeaders(
          this.sessionStarted ? "https://www.idealista.com/venta-viviendas/valencia-valencia/" : undefined
        ),
        redirect: "follow",
      });

      this.lastRequestTime = Date.now();

      // Update cookies
      const setCookies = response.headers.get("set-cookie");
      if (setCookies) {
        this.parseCookies(setCookies);
      }

      if (!response.ok) {
        const text = await response.text();
        
        // Check if we got a challenge page
        if (text.includes("cf-browser-verification") || text.includes("checking your browser")) {
          console.log("   🛡️ Cloudflare challenge detected - would need real browser");
          throw new Error("Cloudflare challenge - browser required");
        }
        
        throw new Error(`HTTP ${response.status}: ${response.statusText}`);
      }

      const html = await response.text();
      
      // Extract data using the same logic as original extractor
      const metadata = this.extractFromMetadata(html);
      const jsonLd = this.extractFromJsonLd(html);
      const dom = this.extractFromDom(html);

      const firstSeen = this.findEarliestDate([
        metadata.created as Date | undefined,
        jsonLd.datePosted as Date | undefined,
        dom.publishDate as Date | undefined,
      ]);

      const now = new Date();
      const currentDOM = Math.floor(
        (now.getTime() - firstSeen.getTime()) / (1000 * 60 * 60 * 24)
      );

      console.log("   ✅ Successfully extracted property data");

      return {
        listingId: listing.id,
        firstSeen,
        lastModified: metadata.modified as Date | undefined,
        currentDOM,
        priceHistory: this.extractPriceHistory(html),
        confidence: this.calculateConfidence(metadata, jsonLd, dom),
        source: "portal_metadata",
        metadata: {
          referenceNumber: this.extractReferenceNumber(html),
          viewCount: this.extractViewCount(html),
          cookies: this.cookies.size, // Track if we're maintaining session
        },
      };
    } catch (error) {
      const errorMessage = (error as Error).message;
      console.log("   ⚠️ Extraction failed:", errorMessage);
      
      // Maybe our session expired, try to restart
      if (errorMessage.includes("403")) {
        console.log("   🔄 Session might have expired, will retry next time");
        this.sessionStarted = false;
        this.cookies.clear();
      }
      
      throw error;
    }
  }

  // Rest of methods remain the same as original IdealistaExtractor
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

  private extractReferenceNumber(html: string): string {
    const match = html.match(/referencia[: ]+([A-Z0-9-]+)/i);
    return match?.[1] ?? "";
  }

  private extractViewCount(html: string): number {
    const match = html.match(/(\d+)\s*visitas/i);
    return parseInt(match?.[1] ?? "0");
  }
}