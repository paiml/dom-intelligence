# CLAUDE.md

This file provides guidance to Claude Code (claude.ai/code) when working with code in this repository.

## Project Overview

DOM Intelligence System - A Byzantine fault-tolerant consensus system for extracting temporal metadata (Days on Market) from Spanish real estate portals. The system achieves sub-100ms p95 latency through parallel extraction pipelines and implements a modified Raft consensus algorithm with weighted voting.

## Development Environment

### Runtime and Dependencies

- **Runtime**: Deno 1.40+ (TypeScript native, V8 isolates)
- **Dependencies**: Managed via `deps.ts` with lock file (`deno.lock`)
- **Architecture**: No Node.js/npm - uses Deno's module system with URLs

### Common Development Commands

```bash
# Install dependencies and cache them
deno cache deps.ts

# Development with hot reload
deno task dev

# Run tests with coverage
deno task test
make test

# Run specific test types
make test-property      # Property-based tests
make test-coverage      # Generate coverage report (requires 80%+ threshold)

# Code quality
make format            # Format code with deno fmt
make lint              # Lint with deno lint
make check             # Type checking
make validate          # Run all validations (format + lint + check + test)

# Build binary
make deploy            # Creates dist/dom-intelligence binary
```

## High-Level Architecture

The system implements a Byzantine fault-tolerant consensus mechanism across multiple data sources:

```
┌─────────────┐     ┌──────────────┐     ┌─────────────┐
│   Portal    │────▶│  Extraction  │────▶│   Quorum    │
│   Scraper   │     │   Pipeline   │     │  Consensus  │
└─────────────┘     └──────────────┘     └─────────────┘
```

### Core Components

- **Extractors** (`scripts/extractors/`): Portal-specific scrapers (Idealista, Fotocasa, Habitaclia)
- **Quorum System** (`scripts/lib/quorum.ts`): Byzantine fault-tolerant consensus with weighted median
- **Rate Limiting** (`scripts/lib/rate-limiter.ts`): Token bucket algorithm per portal
- **Caching** (`scripts/lib/cache.ts`): LRU cache with segmentation
- **Schema Validation** (`scripts/lib/schema.ts`): Zod schemas for all data structures

### Performance Requirements

- **p95 latency**: <100ms for single property analysis
- **Throughput**: >100 properties/sec with connection pooling
- **Accuracy**: 94% within ±3 day window
- **Memory**: <100MB for 10k cached properties

## Key Patterns and Conventions

### Error Handling

```typescript
// Exponential backoff with jitter for 429 rate limits
async function withRetry<T>(fn: () => Promise<T>, maxRetries = 3): Promise<T>;

// Circuit breaker pattern for unreliable portals
const result = await circuitBreaker.execute(() => extractor.extract(url));
```

### Consensus Algorithm

```typescript
// Byzantine fault tolerance with weighted median (O(n log n))
function consensus(sources: DOMData[]): QuorumResult {
  const filtered = filterOutliers(sources); // Tukey's fence outlier removal
  const weighted = applySourceWeights(filtered); // Historical accuracy weights
  return weightedMedian(weighted); // Stable consensus value
}
```

### Rate Limiting

All portal interactions must use the rate limiter:

```typescript
await this.rateLimiter.acquire(); // Token bucket with per-portal limits
const response = await this.fetchWithRetry(url);
```

## Testing Strategy

### Coverage Requirements

- **Minimum line coverage**: 80% (enforced in CI)
- **Property-based testing**: Used for consensus algorithm invariants
- **Integration tests**: Mock portal responses, no live scraping in tests

### Test Structure

```
tests/
├── unit/           # Pure function tests, no I/O
├── integration/    # Component interaction with mocks  
├── property/       # QuickCheck-style invariant testing
└── fixtures/       # Test data and mock responses
```

### Property Test Examples

```typescript
// Consensus monotonicity: result always within input range
property("consensus preserves bounds", fc.array(fc.integer(0, 365), { minLength: 2 }), (doms) => {
  const result = consensus(doms);
  return result >= Math.min(...doms) && result <= Math.max(...doms);
});
```

## Configuration

System uses hierarchical JSON configuration:

- `config/default.json` - Development defaults
- `config/production.json` - Production overrides
- `.env` - Environment-specific secrets

### Key Configuration Areas

- **Portal rate limits**: Requests per second, burst capacity
- **Consensus thresholds**: Minimum sources, confidence levels
- **Cache settings**: TTL, max size, segment count
- **Weights**: Source reliability scoring (portal_metadata: 0.4, google_cache: 0.3, etc.)

## Legal and Ethical Constraints

- **Rate limiting mandatory**: Respect portal ToS and server resources
- **No data storage**: System extracts temporal metadata only, doesn't cache property details
- **Defensive use only**: Information gathering for buyer protection, not automated trading
- **User agent rotation**: Prevent detection/blocking
