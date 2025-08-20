import { AnalysisReport } from "../lib/schema.ts";
import { ReporterOptions } from "./json-reporter.ts";

export class CsvReporter {
  constructor(private options: ReporterOptions = {}) {}

  /**
   * Generate CSV report from analysis results
   */
  generate(reports: AnalysisReport[]): string {
    const filtered = this.filterReports(reports);
    const sorted = this.sortReports(filtered);

    const headers = this.getHeaders();
    const rows = sorted.map((report) => this.formatRow(report));

    return [headers, ...rows].join("\n");
  }

  /**
   * Generate summary CSV with aggregated statistics
   */
  generateSummary(reports: AnalysisReport[]): string {
    const stats = this.calculateStatistics(reports);

    const summaryRows = [
      ["Metric", "Value"],
      ["Total Properties", stats.total.toString()],
      ["Successful Analyses", stats.successful.toString()],
      ["Failed Analyses", stats.failed.toString()],
      ["Cache Hits", stats.cached.toString()],
      ["Average Confidence", `${stats.averageConfidence}%`],
      ["Average DOM", `${stats.averageDOM} days`],
      ["Average Processing Time", `${stats.averageProcessingTime.toFixed(2)}ms`],
      ["P95 Processing Time", `${stats.p95ProcessingTime.toFixed(2)}ms`],
    ];

    return summaryRows.map((row) => this.escapeRow(row)).join("\n");
  }

  /**
   * Generate portal breakdown CSV
   */
  generatePortalBreakdown(reports: AnalysisReport[]): string {
    const breakdown = this.getPortalBreakdown(reports);

    const rows = [
      ["Portal", "Count", "Success Rate", "Avg Confidence", "Avg DOM", "Avg Processing Time"],
    ];

    for (const [portal, data] of Object.entries(breakdown)) {
      rows.push([
        portal,
        data.count.toString(),
        `${(data.successRate * 100).toFixed(1)}%`,
        `${data.avgConfidence.toFixed(1)}%`,
        `${data.avgDOM.toFixed(1)} days`,
        `${data.avgProcessingTime.toFixed(2)}ms`,
      ]);
    }

    return rows.map((row) => this.escapeRow(row)).join("\n");
  }

  private getHeaders(): string {
    const baseHeaders = [
      "Property ID",
      "Portal",
      "URL",
      "Price",
      "Price per SqM",
      "Location",
      "Address",
      "Reference Number",
      "Consensus DOM",
      "Confidence %",
      "Algorithm",
      "Divergence %",
      "Sources Used",
      "Processing Time (ms)",
      "Cache Hit",
      "Error",
      "First Seen",
      "Last Modified",
    ];

    if (this.options.includeRawData) {
      baseHeaders.push(
        "Price History Count",
        "Extractor Results Count",
        "Source Types",
      );
    }

    return this.escapeRow(baseHeaders);
  }

  private formatRow(report: AnalysisReport): string {
    const baseData = [
      report.listing.id,
      report.listing.portal,
      report.listing.url,
      report.listing.price.toString(),
      report.listing.pricePerSqm?.toString() || "",
      report.listing.location,
      report.listing.address || "",
      report.listing.referenceNumber,
      report.result.consensusDOM.toString(),
      report.result.confidence.toString(),
      report.result.algorithm,
      report.result.divergence.toString(),
      report.result.sources.length.toString(),
      report.processingTime.toFixed(2),
      report.cacheHit.toString(),
      report.error || "",
      this.formatDate(report.result.sources[0]?.firstSeen),
      this.formatDate(report.result.sources[0]?.lastModified),
    ];

    if (this.options.includeRawData) {
      const allPriceHistory = report.extractorResults
        .flatMap((r) => r.priceHistory || [])
        .length;

      const sourceTypes = [...new Set(report.result.sources.map((s) => s.source))];

      baseData.push(
        allPriceHistory.toString(),
        report.extractorResults.length.toString(),
        sourceTypes.join(";"),
      );
    }

    return this.escapeRow(baseData);
  }

  private formatDate(date: Date | undefined): string {
    if (!date) return "";
    return date.toISOString().split("T")[0]!;
  }

  private escapeRow(row: string[]): string {
    return row.map((cell) => {
      // Escape quotes and wrap in quotes if contains comma, quote, or newline
      const escaped = cell.replace(/"/g, '""');
      if (escaped.includes(",") || escaped.includes('"') || escaped.includes("\n")) {
        return `"${escaped}"`;
      }
      return escaped;
    }).join(",");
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

  private calculateStatistics(reports: AnalysisReport[]): Record<string, number> {
    const successful = reports.filter((r) => !r.error);
    const times = reports.map((r) => r.processingTime).sort((a, b) => a - b);

    return {
      total: reports.length,
      successful: successful.length,
      failed: reports.length - successful.length,
      cached: reports.filter((r) => r.cacheHit).length,
      averageConfidence: successful.length > 0
        ? successful.reduce((sum, r) => sum + r.result.confidence, 0) / successful.length
        : 0,
      averageDOM: successful.length > 0
        ? successful.reduce((sum, r) => sum + r.result.consensusDOM, 0) / successful.length
        : 0,
      averageProcessingTime: times.reduce((a, b) => a + b, 0) / times.length,
      p95ProcessingTime: times[Math.floor(times.length * 0.95)] || 0,
    };
  }

  private getPortalBreakdown(reports: AnalysisReport[]): Record<string, Record<string, number>> {
    const breakdown: Record<string, Record<string, number>> = {};

    for (const report of reports) {
      const portal = report.listing.portal;

      if (!breakdown[portal]) {
        breakdown[portal] = {
          count: 0,
          successful: 0,
          totalConfidence: 0,
          totalDOM: 0,
          totalProcessingTime: 0,
        };
      }

      breakdown[portal].count++;
      breakdown[portal].totalProcessingTime += report.processingTime;

      if (!report.error) {
        breakdown[portal].successful++;
        breakdown[portal].totalConfidence += report.result.confidence;
        breakdown[portal].totalDOM += report.result.consensusDOM;
      }
    }

    // Calculate averages
    for (const [_portal, data] of Object.entries(breakdown)) {
      data.successRate = data.successful / data.count;
      data.avgConfidence = data.successful > 0 ? data.totalConfidence / data.successful : 0;
      data.avgDOM = data.successful > 0 ? data.totalDOM / data.successful : 0;
      data.avgProcessingTime = data.totalProcessingTime / data.count;
    }

    return breakdown;
  }
}
