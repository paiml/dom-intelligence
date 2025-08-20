import { BaseExtractor } from "./base-extractor.ts";
import { DOMData, PropertyListing } from "../lib/schema.ts";
import { DOMParser, Element } from "../../deps.ts";

export class HabitacliaExtractor extends BaseExtractor {
  private readonly patterns = {
    propertyData: /window\.__INITIAL_STATE__\s*=\s*({.*?});/s,
    adDate: /"created_at":"([^"]+)"/,
    updateDate: /"updated_at":"([^"]+)"/,
    propertyId: /\/anuncio-(\d+)/,
    jsonLd: /<script type="application\/ld\+json"[^>]*>(.*?)<\/script>/gs,
  };

  getName(): string {
    return "Habitaclia";
  }

  async validateSource(): Promise<boolean> {
    try {
      const response = await this.fetchWithRetry("https://www.habitaclia.com");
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
    const windowData = this.extractFromWindowState(html);
    const jsonLdData = this.extractFromJsonLd(html);
    const domData = this.extractFromDom(html);

    // Combine all sources to find earliest date
    const firstSeen = this.findEarliestDate([
      windowData.createdAt as Date | undefined,
      jsonLdData.datePublished as Date | undefined,
      domData.publishDate as Date | undefined,
    ]);

    const now = new Date();
    const currentDOM = Math.floor(
      (now.getTime() - firstSeen.getTime()) / (1000 * 60 * 60 * 24),
    );

    return {
      listingId: listing.id,
      firstSeen,
      lastModified: (windowData.updatedAt as Date | undefined) || (jsonLdData.dateModified as Date | undefined),
      currentDOM,
      priceHistory: this.extractPriceHistory(windowData, html),
      confidence: this.calculateConfidence(windowData, jsonLdData, domData),
      source: "portal_metadata",
      metadata: {
        propertyId: this.extractPropertyId(html),
        location: windowData.location || listing.location,
        features: this.extractPropertyFeatures(windowData),
      },
    };
  }

  private extractFromWindowState(html: string): Record<string, unknown> {
    const match = this.patterns.propertyData.exec(html);
    if (!match) return {};

    try {
      const data = JSON.parse(match[1]!);

      // Navigate the nested structure to find property data
      const property = data.property || data.ad || data.listing;
      if (!property) return {};

      return {
        createdAt: property.created_at ? new Date(property.created_at) : undefined,
        updatedAt: property.updated_at ? new Date(property.updated_at) : undefined,
        price: property.price || property.rent_price,
        location: property.location || property.address,
        features: property.features || property.characteristics,
        priceHistory: property.price_history || [],
      };
    } catch {
      return {};
    }
  }

  private extractFromJsonLd(html: string): Record<string, unknown> {
    const jsonLdMatches = Array.from(html.matchAll(this.patterns.jsonLd));

    for (const match of jsonLdMatches) {
      try {
        const data = JSON.parse(match[1]!);

        // Handle different JSON-LD schemas
        if (
          data["@type"] === "RealEstateListing" ||
          data["@type"] === "Apartment" ||
          data["@type"] === "House"
        ) {
          return {
            datePublished: data.datePublished ? new Date(data.datePublished) : undefined,
            dateModified: data.dateModified ? new Date(data.dateModified) : undefined,
            price: data.offers?.price || data.price,
            address: data.address,
          };
        }
      } catch {
        continue;
      }
    }

    return {};
  }

  private extractFromDom(html: string): Record<string, unknown> {
    const parser = new DOMParser();
    const doc = parser.parseFromString(html, "text/html");

    // Look for publication date in various formats
    const timeElements = doc?.querySelectorAll("time[datetime]");
    const metaElements = doc?.querySelectorAll('meta[name*="date"], meta[property*="date"]');

    const dates: Date[] = [];

    // Extract from time elements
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

    // Extract from meta elements
    if (metaElements) {
      for (const metaEl of metaElements) {
        const element = metaEl as Element;
        const content = element.getAttribute("content");
        if (content) {
          const date = new Date(content);
          if (!isNaN(date.getTime())) {
            dates.push(date);
          }
        }
      }
    }

    return {
      publishDate: dates.length > 0 ? dates[0] : undefined,
      allDates: dates,
    };
  }

  private extractPriceHistory(
    windowData: Record<string, unknown>,
    html: string,
  ): Array<{ date: Date; price: number; change: number }> {
    // First try to get from window state
    if (windowData.priceHistory && Array.isArray(windowData.priceHistory)) {
      return (windowData.priceHistory as unknown[]).map((entry: unknown, index: number) => {
        const historyEntry = entry as {
          date?: string;
          created_at?: string;
          price?: number;
          amount?: number;
        };
        return {
          date: new Date(historyEntry.date || historyEntry.created_at || new Date()),
          price: historyEntry.price || historyEntry.amount || 0,
          change: index > 0
            ? ((historyEntry.price || 0) -
              (((windowData.priceHistory as unknown[])[index - 1] as { price?: number })?.price || 0))
            : 0,
        };
      });
    }

    // Fallback to HTML pattern matching
    const priceHistoryMatch = html.match(/"price_changes":\[(.*?)\]/);
    if (!priceHistoryMatch) return [];

    try {
      const history = JSON.parse(`[${priceHistoryMatch[1]}]`);
      return history.map((entry: unknown, index: number) => {
        const historyEntry = entry as {
          date?: string;
          new_price?: number;
          price?: number;
          price_diff?: number;
        };
        return {
          date: new Date(historyEntry.date || new Date()),
          price: historyEntry.new_price || historyEntry.price || 0,
          change: historyEntry.price_diff ||
            (index > 0
              ? ((historyEntry.price || 0) - ((history[index - 1] as { price?: number })?.price || 0))
              : 0),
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
      fallback.setDate(fallback.getDate() - 45); // Assume 45 days old if no date found
      return fallback;
    }

    return validDates.reduce((earliest, date) => date < earliest ? date : earliest);
  }

  private calculateConfidence(...sources: Record<string, unknown>[]): number {
    const validSources = sources.filter((s) => s && Object.keys(s).length > 0).length;

    const baseConfidence = (validSources / sources.length) * 100;

    // Adjust confidence based on data quality
    const hasWindowData = sources[0] && Object.keys(sources[0]).length > 0;
    const hasJsonLd = sources[1] && Object.keys(sources[1]).length > 0;
    const hasDomData = sources[2] && Object.keys(sources[2]).length > 0;

    let adjustment = 0;
    if (hasWindowData) adjustment += 25; // Window state data is most reliable for Habitaclia
    if (hasJsonLd) adjustment += 15; // JSON-LD is moderately reliable
    if (hasDomData) adjustment += 5; // DOM data is least reliable

    return Math.min(100, Math.round(baseConfidence + adjustment));
  }

  private extractPropertyId(html: string): string {
    const match = this.patterns.propertyId.exec(html);
    return match?.[1] || "";
  }

  private extractPropertyFeatures(windowData: Record<string, unknown>): string[] {
    if (!windowData.features) return [];

    const features: string[] = [];

    // Handle different feature formats
    if (Array.isArray(windowData.features)) {
      features.push(...windowData.features);
    } else if (typeof windowData.features === "object") {
      // Extract feature names from object keys or values
      for (const [key, value] of Object.entries(windowData.features)) {
        if (typeof value === "boolean" && value) {
          features.push(key);
        } else if (typeof value === "string" && value) {
          features.push(`${key}: ${value}`);
        }
      }
    }

    return features.filter((f) => f && f.length > 0);
  }
}
