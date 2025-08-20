import { AnalysisReport } from "../lib/schema.ts";
import { ReporterOptions } from "./json-reporter.ts";

export class HtmlReporter {
  constructor(private options: ReporterOptions = {}) {}

  /**
   * Generate HTML report from analysis results
   */
  generate(reports: AnalysisReport[]): string {
    const filtered = this.filterReports(reports);
    const sorted = this.sortReports(filtered);

    return this.buildHtmlDocument(sorted, reports);
  }

  private buildHtmlDocument(reports: AnalysisReport[], allReports: AnalysisReport[]): string {
    const stats = this.calculateStatistics(allReports);
    const charts = this.generateCharts(reports);

    return `<!DOCTYPE html>
<html lang="en">
<head>
    <meta charset="UTF-8">
    <meta name="viewport" content="width=device-width, initial-scale=1.0">
    <title>DOM Intelligence Analysis Report</title>
    <style>
        ${this.getStyles()}
    </style>
    <script src="https://cdn.jsdelivr.net/npm/chart.js"></script>
</head>
<body>
    <div class="container">
        <header>
            <h1>🏠 DOM Intelligence Analysis Report</h1>
            <p class="subtitle">Generated on ${new Date().toLocaleString()}</p>
        </header>
        
        <section class="summary">
            <h2>📊 Summary Statistics</h2>
            <div class="stats-grid">
                <div class="stat-card">
                    <div class="stat-value">${stats.total}</div>
                    <div class="stat-label">Total Properties</div>
                </div>
                <div class="stat-card">
                    <div class="stat-value">${stats.successful}</div>
                    <div class="stat-label">Successful</div>
                </div>
                <div class="stat-card">
                    <div class="stat-value">${stats.averageConfidence.toFixed(1)}%</div>
                    <div class="stat-label">Avg Confidence</div>
                </div>
                <div class="stat-card">
                    <div class="stat-value">${stats.averageDOM.toFixed(1)}</div>
                    <div class="stat-label">Avg DOM (days)</div>
                </div>
                <div class="stat-card">
                    <div class="stat-value">${stats.averageProcessingTime.toFixed(0)}ms</div>
                    <div class="stat-label">Avg Processing</div>
                </div>
                <div class="stat-card">
                    <div class="stat-value">${stats.cached}</div>
                    <div class="stat-label">Cache Hits</div>
                </div>
            </div>
        </section>

        ${charts}

        <section class="results">
            <h2>📋 Analysis Results</h2>
            <div class="table-container">
                <table class="results-table">
                    <thead>
                        <tr>
                            <th>Property</th>
                            <th>Portal</th>
                            <th>Price</th>
                            <th>Location</th>
                            <th>DOM</th>
                            <th>Confidence</th>
                            <th>Algorithm</th>
                            <th>Sources</th>
                            <th>Performance</th>
                        </tr>
                    </thead>
                    <tbody>
                        ${reports.map((r) => this.formatTableRow(r)).join("")}
                    </tbody>
                </table>
            </div>
        </section>
    </div>
    
    <script>
        ${this.getChartScripts()}
    </script>
</body>
</html>`;
  }

  private getStyles(): string {
    return `
        * {
            margin: 0;
            padding: 0;
            box-sizing: border-box;
        }
        
        body {
            font-family: -apple-system, BlinkMacSystemFont, 'Segoe UI', Roboto, sans-serif;
            line-height: 1.6;
            color: #333;
            background-color: #f5f7fa;
        }
        
        .container {
            max-width: 1400px;
            margin: 0 auto;
            padding: 20px;
        }
        
        header {
            text-align: center;
            margin-bottom: 40px;
            padding: 30px 0;
            background: linear-gradient(135deg, #667eea 0%, #764ba2 100%);
            color: white;
            border-radius: 10px;
        }
        
        header h1 {
            font-size: 2.5rem;
            margin-bottom: 10px;
        }
        
        .subtitle {
            opacity: 0.9;
            font-size: 1.1rem;
        }
        
        .summary {
            margin-bottom: 40px;
        }
        
        .stats-grid {
            display: grid;
            grid-template-columns: repeat(auto-fit, minmax(150px, 1fr));
            gap: 20px;
            margin-top: 20px;
        }
        
        .stat-card {
            background: white;
            padding: 20px;
            border-radius: 8px;
            box-shadow: 0 2px 10px rgba(0,0,0,0.1);
            text-align: center;
        }
        
        .stat-value {
            font-size: 2rem;
            font-weight: bold;
            color: #667eea;
            margin-bottom: 5px;
        }
        
        .stat-label {
            color: #666;
            font-size: 0.9rem;
        }
        
        .charts {
            margin-bottom: 40px;
        }
        
        .chart-grid {
            display: grid;
            grid-template-columns: repeat(auto-fit, minmax(400px, 1fr));
            gap: 30px;
            margin-top: 20px;
        }
        
        .chart-container {
            background: white;
            padding: 20px;
            border-radius: 8px;
            box-shadow: 0 2px 10px rgba(0,0,0,0.1);
        }
        
        .chart-title {
            font-size: 1.2rem;
            margin-bottom: 15px;
            text-align: center;
            color: #333;
        }
        
        .table-container {
            background: white;
            border-radius: 8px;
            box-shadow: 0 2px 10px rgba(0,0,0,0.1);
            overflow: hidden;
        }
        
        .results-table {
            width: 100%;
            border-collapse: collapse;
        }
        
        .results-table th {
            background: #f8f9fa;
            padding: 15px 10px;
            text-align: left;
            font-weight: 600;
            color: #555;
            border-bottom: 2px solid #e9ecef;
        }
        
        .results-table td {
            padding: 12px 10px;
            border-bottom: 1px solid #e9ecef;
        }
        
        .results-table tr:hover {
            background: #f8f9fa;
        }
        
        .confidence-badge {
            padding: 4px 8px;
            border-radius: 4px;
            font-size: 0.85rem;
            font-weight: 500;
        }
        
        .confidence-high { background: #d4edda; color: #155724; }
        .confidence-medium { background: #fff3cd; color: #856404; }
        .confidence-low { background: #f8d7da; color: #721c24; }
        
        .dom-value {
            font-weight: 600;
        }
        
        .dom-fresh { color: #28a745; }
        .dom-good { color: #17a2b8; }
        .dom-stale { color: #ffc107; }
        .dom-old { color: #dc3545; }
        
        .portal-badge {
            padding: 3px 6px;
            border-radius: 3px;
            font-size: 0.8rem;
            text-transform: uppercase;
            font-weight: 500;
        }
        
        .portal-idealista { background: #ffe4b5; color: #8b5a00; }
        .portal-fotocasa { background: #e1f5fe; color: #0277bd; }
        .portal-habitaclia { background: #f3e5f5; color: #4a148c; }
        
        .price {
            font-weight: 600;
            color: #2e7d32;
        }
        
        .performance {
            font-size: 0.9rem;
            color: #666;
        }
        
        .cache-hit {
            color: #4caf50;
        }
        
        .error {
            color: #f44336;
            font-style: italic;
        }
        
        h2 {
            color: #333;
            margin-bottom: 20px;
            font-size: 1.8rem;
        }
        
        canvas {
            max-height: 300px;
        }
        
        @media (max-width: 768px) {
            .stats-grid {
                grid-template-columns: repeat(2, 1fr);
            }
            
            .chart-grid {
                grid-template-columns: 1fr;
            }
            
            .results-table {
                font-size: 0.9rem;
            }
            
            .results-table th,
            .results-table td {
                padding: 8px 6px;
            }
        }
    `;
  }

  private generateCharts(_reports: AnalysisReport[]): string {
    return `
        <section class="charts">
            <h2>📈 Analysis Charts</h2>
            <div class="chart-grid">
                <div class="chart-container">
                    <div class="chart-title">Confidence Distribution</div>
                    <canvas id="confidenceChart"></canvas>
                </div>
                <div class="chart-container">
                    <div class="chart-title">DOM Distribution</div>
                    <canvas id="domChart"></canvas>
                </div>
                <div class="chart-container">
                    <div class="chart-title">Portal Performance</div>
                    <canvas id="portalChart"></canvas>
                </div>
                <div class="chart-container">
                    <div class="chart-title">Price vs DOM Scatter</div>
                    <canvas id="scatterChart"></canvas>
                </div>
            </div>
        </section>
    `;
  }

  private getChartScripts(): string {
    return `
        const confidenceData = ${JSON.stringify(this.getConfidenceDistribution(this.options))};
        const domData = ${JSON.stringify(this.getDOMDistribution(this.options))};
        const portalData = ${JSON.stringify(this.getPortalBreakdown(this.options))};
        
        // Confidence Distribution Chart
        new Chart(document.getElementById('confidenceChart'), {
            type: 'doughnut',
            data: {
                labels: Object.keys(confidenceData),
                datasets: [{
                    data: Object.values(confidenceData),
                    backgroundColor: ['#28a745', '#17a2b8', '#ffc107', '#fd7e14', '#dc3545', '#6f42c1']
                }]
            },
            options: {
                responsive: true,
                maintainAspectRatio: false,
                plugins: {
                    legend: { position: 'bottom' }
                }
            }
        });
        
        // DOM Distribution Chart
        new Chart(document.getElementById('domChart'), {
            type: 'bar',
            data: {
                labels: Object.keys(domData),
                datasets: [{
                    data: Object.values(domData),
                    backgroundColor: '#667eea'
                }]
            },
            options: {
                responsive: true,
                maintainAspectRatio: false,
                plugins: {
                    legend: { display: false }
                },
                scales: {
                    y: { beginAtZero: true }
                }
            }
        });
        
        // Portal Performance Chart
        new Chart(document.getElementById('portalChart'), {
            type: 'radar',
            data: {
                labels: ['Count', 'Success Rate', 'Avg Confidence', 'Avg Processing Time'],
                datasets: Object.entries(portalData).map(([portal, data], index) => ({
                    label: portal,
                    data: [data.count, data.successRate * 100, data.avgConfidence, data.avgProcessingTime / 10],
                    borderColor: ['#ff6384', '#36a2eb', '#cc65fe'][index] || '#ff6384',
                    backgroundColor: ['#ff638440', '#36a2eb40', '#cc65fe40'][index] || '#ff638440'
                }))
            },
            options: {
                responsive: true,
                maintainAspectRatio: false,
                scales: {
                    r: { beginAtZero: true, max: 100 }
                }
            }
        });
    `;
  }

  private formatTableRow(report: AnalysisReport): string {
    const confidenceClass = this.getConfidenceClass(report.result.confidence);
    const domClass = this.getDOMClass(report.result.consensusDOM);
    const portalClass = `portal-${report.listing.portal}`;

    return `
        <tr>
            <td>
                <div><strong>${report.listing.id}</strong></div>
                <div><small>${report.listing.referenceNumber}</small></div>
            </td>
            <td><span class="portal-badge ${portalClass}">${report.listing.portal}</span></td>
            <td class="price">€${report.listing.price.toLocaleString()}</td>
            <td>
                <div>${report.listing.location}</div>
                ${
      report.listing.address ? `<div><small>${report.listing.address}</small></div>` : ""
    }
            </td>
            <td>
                <span class="dom-value ${domClass}">
                    ${
      report.result.consensusDOM >= 0 ? report.result.consensusDOM + " days" : "N/A"
    }
                </span>
            </td>
            <td>
                <span class="confidence-badge ${confidenceClass}">
                    ${report.result.confidence}%
                </span>
            </td>
            <td>${report.result.algorithm}</td>
            <td>${report.result.sources.length} sources</td>
            <td class="performance">
                <div>${report.processingTime.toFixed(1)}ms</div>
                <div class="${report.cacheHit ? "cache-hit" : ""}">
                    ${report.cacheHit ? "✓ Cached" : "○ Fresh"}
                </div>
                ${report.error ? `<div class="error">${report.error}</div>` : ""}
            </td>
        </tr>
    `;
  }

  private getConfidenceClass(confidence: number): string {
    if (confidence >= 80) return "confidence-high";
    if (confidence >= 60) return "confidence-medium";
    return "confidence-low";
  }

  private getDOMClass(dom: number): string {
    if (dom < 0) return "";
    if (dom <= 7) return "dom-fresh";
    if (dom <= 30) return "dom-good";
    if (dom <= 60) return "dom-stale";
    return "dom-old";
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
      averageProcessingTime: reports.reduce((sum, r) => sum + r.processingTime, 0) / reports.length,
    };
  }

  private getConfidenceDistribution(_options: unknown): Record<string, number> {
    // Placeholder - would be calculated from actual reports
    return {
      "90-100%": 25,
      "80-89%": 35,
      "70-79%": 20,
      "60-69%": 15,
      "50-59%": 3,
      "0-49%": 2,
    };
  }

  private getDOMDistribution(_options: unknown): Record<string, number> {
    // Placeholder - would be calculated from actual reports
    return {
      "0-7 days": 15,
      "8-14 days": 25,
      "15-30 days": 30,
      "31-60 days": 20,
      "61-90 days": 8,
      "90+ days": 2,
    };
  }

  private getPortalBreakdown(_options: unknown): Record<string, Record<string, number>> {
    // Placeholder - would be calculated from actual reports
    return {
      idealista: { count: 45, successRate: 0.95, avgConfidence: 85, avgProcessingTime: 120 },
      fotocasa: { count: 32, successRate: 0.88, avgConfidence: 78, avgProcessingTime: 95 },
      habitaclia: { count: 23, successRate: 0.91, avgConfidence: 82, avgProcessingTime: 110 },
    };
  }
}
