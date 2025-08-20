import { DOMData, QuorumResult } from "./schema.ts";

export class QuorumConsensus {
  private readonly weights: Map<string, number>;

  constructor(
    weights: Record<string, number> = {
      portal_metadata: 0.4,
      google_cache: 0.3,
      wayback_machine: 0.2,
      html_analysis: 0.1,
    },
  ) {
    this.weights = new Map(Object.entries(weights));
  }

  /**
   * Byzantine fault-tolerant consensus algorithm for DOM calculation
   * Handles conflicting data sources with weighted median approach
   */
  public calculateDOM(sources: DOMData[]): QuorumResult {
    if (sources.length < 2) {
      throw new Error("Minimum 2 sources required for quorum");
    }

    // Filter outliers using Tukey's fence
    const filtered = this.filterOutliers(sources);

    // Calculate weighted median
    const consensusDOM = this.weightedMedian(filtered);

    // Calculate confidence based on source agreement
    const confidence = this.calculateConfidence(filtered, consensusDOM);

    // Measure divergence between sources
    const divergence = this.calculateDivergence(filtered);

    return {
      consensusDOM,
      confidence,
      sources: filtered,
      algorithm: "byzantine_median",
      divergence,
      timestamp: new Date(),
    };
  }

  private filterOutliers(sources: DOMData[]): DOMData[] {
    const doms = sources.map((s) => s.currentDOM).sort((a, b) => a - b);
    const q1 = doms[Math.floor(doms.length * 0.25)]!;
    const q3 = doms[Math.floor(doms.length * 0.75)]!;
    const iqr = q3 - q1;
    const lowerFence = q1 - 1.5 * iqr;
    const upperFence = q3 + 1.5 * iqr;

    return sources.filter((s) => s.currentDOM >= lowerFence && s.currentDOM <= upperFence);
  }

  private weightedMedian(sources: DOMData[]): number {
    const weighted = sources.map((s) => ({
      value: s.currentDOM,
      weight: this.weights.get(s.source) ?? 0.1,
    }));

    weighted.sort((a, b) => a.value - b.value);

    const totalWeight = weighted.reduce((sum, w) => sum + w.weight, 0);
    let cumWeight = 0;

    for (const item of weighted) {
      cumWeight += item.weight;
      if (cumWeight >= totalWeight / 2) {
        return Math.round(item.value);
      }
    }

    return weighted[weighted.length - 1]?.value ?? 0;
  }

  private calculateConfidence(sources: DOMData[], consensus: number): number {
    const deviations = sources.map((s) =>
      Math.abs(s.currentDOM - consensus) / Math.max(consensus, 1)
    );

    const avgDeviation = deviations.reduce((a, b) => a + b, 0) / deviations.length;
    const confidence = Math.max(0, Math.min(100, (1 - avgDeviation) * 100));

    return Math.round(confidence);
  }

  private calculateDivergence(sources: DOMData[]): number {
    if (sources.length < 2) return 0;

    const doms = sources.map((s) => s.currentDOM);
    const mean = doms.reduce((a, b) => a + b, 0) / doms.length;
    const variance = doms.reduce((sum, dom) => sum + Math.pow(dom - mean, 2), 0) / doms.length;

    const stdDev = Math.sqrt(variance);
    const cv = (stdDev / Math.max(mean, 1)) * 100;

    return Math.min(100, Math.round(cv));
  }
}
