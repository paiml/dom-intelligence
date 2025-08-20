import { z } from "../../deps.ts";

// Property listing schema
export const PropertyListingSchema = z.object({
  id: z.string().min(1),
  url: z.string().url(),
  portal: z.enum(["idealista", "fotocasa", "habitaclia", "lucasfox"]),
  referenceNumber: z.string(),
  price: z.number().positive(),
  pricePerSqm: z.number().positive().optional(),
  location: z.string(),
  address: z.string().optional(),
  extractedAt: z.date(),
  rawHtml: z.string().optional(),
});

export type PropertyListing = z.infer<typeof PropertyListingSchema>;

// DOM data schema
export const DOMDataSchema = z.object({
  listingId: z.string(),
  firstSeen: z.date(),
  lastModified: z.date().optional(),
  currentDOM: z.number().int().min(0),
  priceHistory: z.array(z.object({
    date: z.date(),
    price: z.number().positive(),
    change: z.number(),
  })),
  confidence: z.number().min(0).max(100),
  source: z.enum([
    "portal_metadata",
    "google_cache",
    "wayback_machine",
    "html_analysis",
    "api_response",
  ]),
  metadata: z.record(z.unknown()).optional(),
});

export type DOMData = z.infer<typeof DOMDataSchema>;

// Quorum result schema
export const QuorumResultSchema = z.object({
  consensusDOM: z.number().int().min(0),
  confidence: z.number().min(0).max(100),
  sources: z.array(DOMDataSchema),
  algorithm: z.enum([
    "byzantine_median",
    "weighted_average",
    "majority_vote",
    "cached_result",
    "single_source_fallback",
    "error",
  ]),
  divergence: z.number().min(0).max(100),
  timestamp: z.date(),
});

export type QuorumResult = z.infer<typeof QuorumResultSchema>;

// Analysis report schema
export const AnalysisReportSchema = z.object({
  listing: PropertyListingSchema,
  result: QuorumResultSchema,
  extractorResults: z.array(DOMDataSchema),
  processingTime: z.number(),
  cacheHit: z.boolean(),
  error: z.string().optional(),
});

export type AnalysisReport = z.infer<typeof AnalysisReportSchema>;

// Configuration schema
export const ConfigSchema = z.object({
  portals: z.object({
    idealista: z.object({
      enabled: z.boolean(),
      rateLimit: z.number().int().positive(),
      userAgent: z.string(),
    }),
    fotocasa: z.object({
      enabled: z.boolean(),
      rateLimit: z.number().int().positive(),
      userAgent: z.string(),
    }),
    habitaclia: z.object({
      enabled: z.boolean(),
      rateLimit: z.number().int().positive(),
      userAgent: z.string(),
    }),
  }),
  quorum: z.object({
    minimumSources: z.number().int().min(2).max(5),
    confidenceThreshold: z.number().min(0).max(100),
    weights: z.object({
      portalSource: z.number().min(0).max(1),
      googleCache: z.number().min(0).max(1),
      waybackMachine: z.number().min(0).max(1),
      metadata: z.number().min(0).max(1),
    }),
  }),
  cache: z.object({
    type: z.enum(["sqlite", "redis", "memory"]),
    ttl: z.number().int().positive(),
    maxSize: z.number().int().positive(),
  }),
});

export type Config = z.infer<typeof ConfigSchema>;
