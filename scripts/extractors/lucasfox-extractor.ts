import { BaseExtractor } from "./base-extractor.ts";
import { DOMData, PropertyListing } from "../lib/schema.ts";
import { DOMParser, Element } from "../../deps.ts";

export class LucasFoxExtractor extends BaseExtractor {
  private readonly patterns = {
    publishDate: /"datePublished":"(\d{4}-\d{2}-\d{2}T\d{2}:\d{2}:\d{2})"/,
    modifiedDate: /"dateModified":"(\d{4}-\d{2}-\d{2}T\d{2}:\d{2}:\d{2})"/,
    propertyRef: /ref:\s*([A-Z0-9]+)/i,
    jsonLd: /<script type="application\/ld\+json"[^>]*>(.*?)<\/script>/gs,
    metaProperty: /<meta property="([^"]+)" content="([^"]*)"/g,
  };

  getName(): string {
    return "LucasFox";
  }

  async validateSource(): Promise<boolean> {
    try {
      const response = await this.fetchWithRetry("https://www.lucasfox.com");
      await response.text(); // Consume response body to prevent leaks
      return response.ok;
    } catch {
      return false;
    }
  }

  async extractDOM(listing: PropertyListing): Promise<DOMData> {
    const response = await this.fetchWithRetry(listing.url);
    const html = await response.text();
    
    // Try multiple extraction methods
    const jsonData = this.extractFromJsonLd(html);
    const metaData = this.extractFromMeta(html);
    const structuredData = this.extractFromStructuredData(html);
    
    // Combine all sources to find earliest date
    const firstSeen = this.findEarliestDate([
      jsonData.datePublished as Date | undefined,
      metaData.publishDate as Date | undefined,
      structuredData.createdDate as Date | undefined,
    ]);

    const now = new Date();
    const currentDOM = Math.floor(
      (now.getTime() - firstSeen.getTime()) / (1000 * 60 * 60 * 24),
    );

    return {
      listingId: listing.id,
      firstSeen,
      lastModified: (jsonData.dateModified as Date | undefined) || (metaData.modifiedDate as Date | undefined),
      currentDOM,
      priceHistory: this.extractPriceHistory(html),
      confidence: this.calculateConfidence(jsonData, metaData, structuredData),
      source: "portal_metadata",
      metadata: {
        propertyRef: this.extractPropertyReference(html),
        features: this.extractFeatures(html),
      },
    };
  }

  private extractFromJsonLd(html: string): Record<string, unknown> {
    const jsonLdMatches = Array.from(html.matchAll(this.patterns.jsonLd));
    
    for (const match of jsonLdMatches) {
      try {
        const data = JSON.parse(match[1]!);
        if (data["@type"] === "RealEstateListing" || data["@type"] === "Product") {
          return {
            datePublished: data.datePublished ? new Date(data.datePublished) : undefined,
            dateModified: data.dateModified ? new Date(data.dateModified) : undefined,
            price: data.offers?.price || data.price,
          };
        }
      } catch {
        continue;
      }
    }
    
    return {};
  }

  private extractFromMeta(html: string): Record<string, unknown> {
    const metaMatches = Array.from(html.matchAll(this.patterns.metaProperty));
    const metaData: Record<string, string> = {};
    
    for (const match of metaMatches) {
      const property = match[1]!;
      const content = match[2]!;
      metaData[property] = content;
    }
    
    return {
      publishDate: metaData["article:published_time"] 
        ? new Date(metaData["article:published_time"]) 
        : undefined,
      modifiedDate: metaData["article:modified_time"] 
        ? new Date(metaData["article:modified_time"]) 
        : undefined,
    };
  }

  private extractFromStructuredData(html: string): Record<string, unknown> {
    const parser = new DOMParser();
    const doc = parser.parseFromString(html, "text/html");
    
    // Look for structured data in various formats
    const timeElements = doc?.querySelectorAll("time[datetime]");
    const dates: Date[] = [];
    
    if (timeElements) {
      for (const timeEl of timeElements) {
        const element = timeEl as Element;
        const datetime = element.getAttribute("datetime");
        if (datetime) {
          const date = new Date(datetime);
          if (!isNaN(date.getTime())) {
            dates.push(date);
          }
        }
      }
    }
    
    // Look for LucasFox specific date patterns
    const datePattern = /first listed[:\s]+(\d{1,2}[\/\-]\d{1,2}[\/\-]\d{4})/i;
    const dateMatch = html.match(datePattern);
    if (dateMatch) {
      const date = new Date(dateMatch[1]!);
      if (!isNaN(date.getTime())) {
        dates.push(date);
      }
    }
    
    return {
      createdDate: dates.length > 0 ? dates[0] : undefined,
      allDates: dates,
    };
  }

  private extractPriceHistory(html: string): Array<{date: Date, price: number, change: number}> {
    // LucasFox doesn't typically show price history in HTML, but check for any patterns
    const priceHistoryMatch = html.match(/"price_history":\[(.*?)\]/);
    if (!priceHistoryMatch) return [];
    
    try {
      const history = JSON.parse(`[${priceHistoryMatch[1]}]`);
      return history.map((entry: unknown, index: number) => {
        const priceEntry = entry as { date?: string; price?: number; amount?: number };
        return {
          date: new Date(priceEntry.date || new Date()),
          price: priceEntry.price || priceEntry.amount || 0,
          change: index > 0 ? ((priceEntry.price || 0) - ((history[index - 1] as { price?: number })?.price || 0)) : 0,
        };
      });
    } catch {
      return [];
    }
  }

  private findEarliestDate(dates: (Date | undefined)[]): Date {
    const validDates = dates.filter((d): d is Date => d instanceof Date && !isNaN(d.getTime()));
    if (validDates.length === 0) {
      // Fallback to current date minus a reasonable default
      const fallback = new Date();
      fallback.setDate(fallback.getDate() - 30); // Assume 30 days old if no date found
      return fallback;
    }
    
    return validDates.reduce((earliest, date) => 
      date < earliest ? date : earliest
    );
  }

  private calculateConfidence(...sources: Record<string, unknown>[]): number {
    const validSources = sources.filter(s => 
      s && Object.keys(s).length > 0
    ).length;
    
    const baseConfidence = (validSources / sources.length) * 100;
    
    // Adjust confidence based on data quality
    const hasJsonLd = sources[0] && Object.keys(sources[0]).length > 0;
    const hasMeta = sources[1] && Object.keys(sources[1]).length > 0;
    const hasStructured = sources[2] && Object.keys(sources[2]).length > 0;
    
    let adjustment = 0;
    if (hasJsonLd) adjustment += 20; // JSON-LD is most reliable
    if (hasMeta) adjustment += 10;   // Meta tags are moderately reliable
    if (hasStructured) adjustment += 5; // Structured data is somewhat reliable
    
    return Math.min(100, Math.round(baseConfidence + adjustment));
  }

  private extractPropertyReference(html: string): string {
    const refMatch = this.patterns.propertyRef.exec(html);
    return refMatch?.[1] || "";
  }

  private extractFeatures(html: string): string[] {
    const parser = new DOMParser();
    const doc = parser.parseFromString(html, "text/html");
    
    const features: string[] = [];
    
    // Look for common feature indicators in LucasFox
    const featureSelectors = [
      '.property-features li',
      '.features-list li',
      '[data-feature]',
      '.amenities li'
    ];
    
    for (const selector of featureSelectors) {
      const elements = doc?.querySelectorAll(selector);
      if (elements) {
        for (const el of elements) {
          const text = el.textContent?.trim();
          if (text && text.length > 0) {
            features.push(text);
          }
        }
      }
    }
    
    return features;
  }
}