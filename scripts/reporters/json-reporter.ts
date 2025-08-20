import { AnalysisReport } from "../lib/schema.ts";

export interface ReporterOptions {
  format?: "pretty" | "compact";
  includeRawData?: boolean;
  sortBy?: "dom" | "confidence" | "price" | "location";
  filterBy?: {
    minConfidence?: number;
    maxDOM?: number;
    portals?: string[];
  };
}

export class JsonReporter {
  constructor(private options: ReporterOptions = {}) {}

  /**
   * Generate JSON report from analysis results
   */
  generate(reports: AnalysisReport[]): string {
    const filtered = this.filterReports(reports);
    const sorted = this.sortReports(filtered);
    const data = this.formatReports(sorted);

    const reportData = {
      metadata: {
        generatedAt: new Date().toISOString(),
        totalProperties: reports.length,
        filteredProperties: filtered.length,
        averageConfidence: this.calculateAverageConfidence(filtered),
        averageDOM: this.calculateAverageDOM(filtered),
        processingStats: this.calculateProcessingStats(reports),
      },
      results: data,
    };

    return this.options.format === "pretty"
      ? JSON.stringify(reportData, null, 2)
      : JSON.stringify(reportData);
  }

  /**
   * Generate summary statistics
   */
  generateSummary(reports: AnalysisReport[]): string {
    const stats = {
      total: reports.length,
      successful: reports.filter((r) => !r.error).length,
      failed: reports.filter((r) => r.error).length,
      cached: reports.filter((r) => r.cacheHit).length,
      averageProcessingTime: reports.reduce((sum, r) => sum + r.processingTime, 0) / reports.length,
      confidenceDistribution: this.getConfidenceDistribution(reports),
      domDistribution: this.getDOMDistribution(reports),
      portalBreakdown: this.getPortalBreakdown(reports),
    };

    return JSON.stringify(stats, null, 2);
  }

  private filterReports(reports: AnalysisReport[]): AnalysisReport[] {
    let filtered = reports;

    if (this.options.filterBy?.minConfidence) {
      filtered = filtered.filter((r) =>
        r.result.confidence >= this.options.filterBy!.minConfidence!
      );
    }

    if (this.options.filterBy?.maxDOM) {
      filtered = filtered.filter((r) => r.result.consensusDOM <= this.options.filterBy!.maxDOM!);
    }

    if (this.options.filterBy?.portals) {
      filtered = filtered.filter((r) => this.options.filterBy!.portals!.includes(r.listing.portal));
    }

    return filtered;
  }

  private sortReports(reports: AnalysisReport[]): AnalysisReport[] {
    const sortBy = this.options.sortBy || "dom";

    return [...reports].sort((a, b) => {
      switch (sortBy) {
        case "dom":
          return b.result.consensusDOM - a.result.consensusDOM;
        case "confidence":
          return b.result.confidence - a.result.confidence;
        case "price":
          return b.listing.price - a.listing.price;
        case "location":
          return a.listing.location.localeCompare(b.listing.location);
        default:
          return 0;
      }
    });
  }

  private formatReports(reports: AnalysisReport[]): Array<Record<string, unknown>> {
    return reports.map((report) => {
      const formatted = {
        property: {
          id: report.listing.id,
          url: report.listing.url,
          portal: report.listing.portal,
          price: report.listing.price,
          pricePerSqm: report.listing.pricePerSqm,
          location: report.listing.location,
          address: report.listing.address,
        },
        domAnalysis: {
          consensusDOM: report.result.consensusDOM,
          confidence: report.result.confidence,
          algorithm: report.result.algorithm,
          divergence: report.result.divergence,
          sourcesUsed: report.result.sources.length,
        },
        performance: {
          processingTime: report.processingTime,
          cacheHit: report.cacheHit,
        },
        error: report.error,
      };

      if (this.options.includeRawData) {
        Object.assign(formatted, {
          rawSources: report.extractorResults,
          quorumDetails: report.result,
        });
      }

      return formatted;
    });
  }

  private calculateAverageConfidence(reports: AnalysisReport[]): number {
    if (reports.length === 0) return 0;
    const sum = reports.reduce((acc, r) => acc + r.result.confidence, 0);
    return Math.round(sum / reports.length);
  }

  private calculateAverageDOM(reports: AnalysisReport[]): number {
    if (reports.length === 0) return 0;
    const validReports = reports.filter((r) => r.result.consensusDOM >= 0);
    if (validReports.length === 0) return 0;

    const sum = validReports.reduce((acc, r) => acc + r.result.consensusDOM, 0);
    return Math.round(sum / validReports.length);
  }

  private calculateProcessingStats(reports: AnalysisReport[]): Record<string, number> {
    const times = reports.map((r) => r.processingTime);
    times.sort((a, b) => a - b);

    return {
      min: Math.min(...times),
      max: Math.max(...times),
      average: times.reduce((a, b) => a + b, 0) / times.length,
      p50: times[Math.floor(times.length * 0.5)] || 0,
      p95: times[Math.floor(times.length * 0.95)] || 0,
    };
  }

  private getConfidenceDistribution(reports: AnalysisReport[]): Record<string, number> {
    const distribution: Record<string, number> = {
      "90-100": 0,
      "80-89": 0,
      "70-79": 0,
      "60-69": 0,
      "50-59": 0,
      "0-49": 0,
    };

    for (const report of reports) {
      const confidence = report.result.confidence;
      if (confidence >= 90) distribution["90-100"]++;
      else if (confidence >= 80) distribution["80-89"]++;
      else if (confidence >= 70) distribution["70-79"]++;
      else if (confidence >= 60) distribution["60-69"]++;
      else if (confidence >= 50) distribution["50-59"]++;
      else distribution["0-49"]++;
    }

    return distribution;
  }

  private getDOMDistribution(reports: AnalysisReport[]): Record<string, number> {
    const distribution: Record<string, number> = {
      "0-7": 0,
      "8-14": 0,
      "15-30": 0,
      "31-60": 0,
      "61-90": 0,
      "90+": 0,
    };

    for (const report of reports) {
      const dom = report.result.consensusDOM;
      if (dom < 0) continue;

      if (dom <= 7) distribution["0-7"]++;
      else if (dom <= 14) distribution["8-14"]++;
      else if (dom <= 30) distribution["15-30"]++;
      else if (dom <= 60) distribution["31-60"]++;
      else if (dom <= 90) distribution["61-90"]++;
      else distribution["90+"]++;
    }

    return distribution;
  }

  private getPortalBreakdown(reports: AnalysisReport[]): Record<string, number> {
    const breakdown: Record<string, number> = {};

    for (const report of reports) {
      const portal = report.listing.portal;
      breakdown[portal] = (breakdown[portal] || 0) + 1;
    }

    return breakdown;
  }
}
