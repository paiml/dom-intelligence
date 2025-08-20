import { BaseExtractor } from "./base-extractor.ts";
import { DOMData, PropertyListing } from "../lib/schema.ts";
import { DOMParser } from "../../deps.ts";

export class IdealistaExtractor extends BaseExtractor {
  private readonly patterns = {
    adCreated: /"adCreated":"(\d{4}-\d{2}-\d{2}T\d{2}:\d{2}:\d{2})"/,
    adModified: /"adModified":"(\d{4}-\d{2}-\d{2}T\d{2}:\d{2}:\d{2})"/,
    priceDrops: /"priceDrops":\[(.*?)\]/,
    listingId: /\/inmueble\/(\d+)\//,
    jsonLd: /<script type="application\/ld\+json">(.*?)<\/script>/s,
  };

  getName(): string {
    return "Idealista";
  }

  async validateSource(): Promise<boolean> {
    try {
      const response = await this.fetchWithRetry("https://www.idealista.com");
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
    const metadata = this.extractFromMetadata(html);
    const jsonLd = this.extractFromJsonLd(html);
    const dom = this.extractFromDom(html);

    // Combine all sources
    const firstSeen = this.findEarliestDate([
      metadata.created as Date | undefined,
      jsonLd.datePosted as Date | undefined,
      dom.publishDate as Date | undefined,
    ]);

    const priceHistory = this.extractPriceHistory(html);

    const now = new Date();
    const currentDOM = Math.floor(
      (now.getTime() - firstSeen.getTime()) / (1000 * 60 * 60 * 24),
    );

    return {
      listingId: listing.id,
      firstSeen,
      lastModified: metadata.modified as Date | undefined,
      currentDOM,
      priceHistory,
      confidence: this.calculateConfidence(metadata, jsonLd, dom),
      source: "portal_metadata",
      metadata: {
        referenceNumber: this.extractReferenceNumber(html),
        viewCount: this.extractViewCount(html),
      },
    };
  }

  private extractFromMetadata(html: string): Record<string, unknown> {
    const created = this.patterns.adCreated.exec(html)?.[1];
    const modified = this.patterns.adModified.exec(html)?.[1];

    return {
      created: created ? new Date(created) : new Date(),
      modified: modified ? new Date(modified) : undefined,
    };
  }

  private extractFromJsonLd(html: string): Record<string, unknown> {
    const jsonLdMatch = this.patterns.jsonLd.exec(html)?.[1];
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
    const parser = new DOMParser();
    const doc = parser.parseFromString(html, "text/html");

    // Look for specific DOM elements
    const timeElement = doc?.querySelector("time[datetime]");
    const publishDate = timeElement?.getAttribute("datetime");

    return {
      publishDate: publishDate ? new Date(publishDate) : undefined,
    };
  }

  private extractPriceHistory(html: string): Array<{ date: Date; price: number; change: number }> {
    const priceDropsMatch = this.patterns.priceDrops.exec(html)?.[1];
    if (!priceDropsMatch) return [];

    try {
      const drops = JSON.parse(`[${priceDropsMatch}]`);
      return drops.map((drop: unknown, index: number) => {
        const dropEntry = drop as { date?: string; newPrice?: number };
        return {
          date: new Date(dropEntry.date || new Date()),
          price: dropEntry.newPrice || 0,
          change: index > 0
            ? ((dropEntry.newPrice || 0) - ((drops[index - 1] as { newPrice?: number })?.newPrice || 0))
            : 0,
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
