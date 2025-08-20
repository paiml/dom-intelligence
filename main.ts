#!/usr/bin/env -S deno run --allow-net --allow-read --allow-write

import { parseArgs } from "./deps.ts";
import { DOMAnalyzer } from "./scripts/analyzer.ts";
import { JsonReporter } from "./scripts/reporters/json-reporter.ts";
import { CsvReporter } from "./scripts/reporters/csv-reporter.ts";
import { HtmlReporter } from "./scripts/reporters/html-reporter.ts";
import { PropertyListing } from "./scripts/lib/schema.ts";

interface CliOptions {
  help?: boolean;
  input?: string;
  output?: string;
  format?: "json" | "csv" | "html";
  portal?: "idealista" | "fotocasa" | "habitaclia" | "all";
  minConfidence?: number;
  maxDom?: number;
  pretty?: boolean;
  includeRaw?: boolean;
  sortBy?: "dom" | "confidence" | "price" | "location";
  summary?: boolean;
  validate?: boolean;
  cache?: boolean;
  verbose?: boolean;
  demo?: boolean;
}

const DEFAULT_OPTIONS: Partial<CliOptions> = {
  format: "json",
  portal: "all",
  pretty: true,
  cache: true,
  verbose: false,
};

async function main(): Promise<void> {
  const args = parseArgs(Deno.args, {
    string: ["input", "output", "format", "portal", "sortBy"],
    boolean: ["help", "pretty", "includeRaw", "summary", "validate", "cache", "verbose", "demo"],
    alias: {
      h: "help",
      i: "input", 
      o: "output",
      f: "format",
      p: "portal",
      v: "verbose",
    },
    default: DEFAULT_OPTIONS,
  });

  const options = args as unknown as CliOptions;

  if (options.help) {
    showHelp();
    return;
  }

  if (options.demo) {
    await runDemo(options);
    return;
  }

  if (options.validate) {
    await validateExtractors(options);
    return;
  }

  if (!options.input) {
    console.error("❌ Error: Input file required. Use --help for usage information.");
    Deno.exit(1);
  }

  try {
    await processAnalysis(options);
  } catch (error: unknown) {
    console.error("❌ Error:", (error as Error).message);
    if (options.verbose) {
      console.error((error as Error).stack);
    }
    Deno.exit(1);
  }
}

async function processAnalysis(options: CliOptions): Promise<void> {
  const analyzer = new DOMAnalyzer();
  
  if (options.verbose) {
    console.log("🔍 Loading input data...");
  }

  const listings = await loadInputData(options.input!);
  
  if (options.verbose) {
    console.log(`📊 Loaded ${listings.length} property listings`);
    console.log(`🏠 Portals: ${[...new Set(listings.map(l => l.portal))].join(", ")}`);
  }

  // Filter by portal if specified
  let filteredListings = listings;
  if (options.portal && options.portal !== "all") {
    filteredListings = listings.filter(l => l.portal === options.portal);
    if (options.verbose) {
      console.log(`🔽 Filtered to ${filteredListings.length} ${options.portal} listings`);
    }
  }

  if (filteredListings.length === 0) {
    console.warn("⚠️  No listings to process after filtering");
    return;
  }

  if (options.verbose) {
    console.log("🚀 Starting DOM analysis...");
    console.time("Analysis completed");
  }

  const reports = await analyzer.analyzeListings(filteredListings);
  
  if (options.verbose) {
    console.timeEnd("Analysis completed");
    const stats = analyzer.getStatistics();
    console.log(`📈 Cache hits: ${stats.cacheSize}, Hit rate: ${(stats.cacheHitRate * 100 || 0).toFixed(1)}%`);
  }

  // Generate and output report
  await generateReport(reports, options);
}

async function loadInputData(inputPath: string): Promise<PropertyListing[]> {
  try {
    const content = await Deno.readTextFile(inputPath);
    const data = JSON.parse(content);
    
    if (!Array.isArray(data)) {
      throw new Error("Input file must contain an array of PropertyListing objects");
    }
    
    // Basic validation
    for (const [index, item] of data.entries()) {
      if (!item.id || !item.url || !item.portal) {
        throw new Error(`Invalid listing at index ${index}: missing required fields`);
      }
    }
    
    return data;
  } catch (error: unknown) {
    if (error instanceof Deno.errors.NotFound) {
      throw new Error(`Input file not found: ${inputPath}`);
    }
    throw error;
  }
}

async function generateReport(reports: any[], options: CliOptions): Promise<void> {
  const reporterOptions = {
    format: options.pretty ? "pretty" : "compact",
    includeRawData: options.includeRaw,
    sortBy: options.sortBy,
    filterBy: {
      minConfidence: options.minConfidence,
      maxDOM: options.maxDom,
      portals: options.portal === "all" ? undefined : [options.portal!],
    },
  };

  let output: string;
  let extension: string;

  switch (options.format) {
    case "csv":
      const csvReporter = new CsvReporter(reporterOptions);
      output = options.summary 
        ? csvReporter.generateSummary(reports)
        : csvReporter.generate(reports);
      extension = ".csv";
      break;
      
    case "html":
      const htmlReporter = new HtmlReporter(reporterOptions);
      output = htmlReporter.generate(reports);
      extension = ".html";
      break;
      
    case "json":
    default:
      const jsonReporter = new JsonReporter(reporterOptions);
      output = options.summary
        ? jsonReporter.generateSummary(reports)
        : jsonReporter.generate(reports);
      extension = ".json";
      break;
  }

  if (options.output) {
    await Deno.writeTextFile(options.output, output);
    if (options.verbose) {
      console.log(`✅ Report saved to: ${options.output}`);
    }
  } else {
    console.log(output);
  }
}

async function validateExtractors(options: CliOptions): Promise<void> {
  const analyzer = new DOMAnalyzer();
  
  if (options.verbose) {
    console.log("🔧 Validating extractors...");
  }

  const results = await analyzer.validateExtractors();
  
  console.log("🏠 Extractor Validation Results:");
  for (const [name, isValid] of Object.entries(results)) {
    const status = isValid ? "✅ Online" : "❌ Offline";
    console.log(`  ${name.padEnd(12)} ${status}`);
  }
  
  const allValid = Object.values(results).every(v => v);
  if (!allValid) {
    console.warn("\n⚠️  Some extractors are offline. This may affect analysis accuracy.");
  }
}

async function runDemo(options: CliOptions): Promise<void> {
  console.log("🚀 DOM Intelligence Demo");
  console.log("========================\n");
  
  // Create sample listings
  const sampleListings: PropertyListing[] = [
    {
      id: "demo-1",
      url: "https://www.idealista.com/inmueble/12345/",
      portal: "idealista",
      referenceNumber: "REF-12345",
      price: 450000,
      pricePerSqm: 3200,
      location: "Madrid, Salamanca",
      address: "Calle Serrano, 123",
      extractedAt: new Date(),
    },
    {
      id: "demo-2", 
      url: "https://www.fotocasa.es/es/comprar/vivienda/madrid/67890/",
      portal: "fotocasa",
      referenceNumber: "REF-67890",
      price: 380000,
      pricePerSqm: 2850,
      location: "Madrid, Centro",
      address: "Gran Via, 45",
      extractedAt: new Date(),
    },
    {
      id: "demo-3",
      url: "https://www.habitaclia.com/anuncio-54321",
      portal: "habitaclia", 
      referenceNumber: "REF-54321",
      price: 320000,
      pricePerSqm: 2400,
      location: "Madrid, Malasaña",
      address: "Calle Fuencarral, 89",
      extractedAt: new Date(),
    },
  ];

  console.log("📊 Sample listings created:");
  for (const listing of sampleListings) {
    console.log(`  • ${listing.id}: ${listing.portal} - €${listing.price.toLocaleString()} (${listing.location})`);
  }
  
  console.log("\n🔍 Note: Demo mode uses mock data since actual extraction requires network access.");
  console.log("For real analysis, prepare a JSON file with PropertyListing objects and use:");
  console.log("  deno run --allow-net --allow-read --allow-write main.ts -i listings.json -o report.json\n");
  
  if (options.verbose) {
    console.log("💡 Available CLI options:");
    console.log("  --format json|csv|html   Output format");
    console.log("  --portal idealista|fotocasa|habitaclia|all   Filter by portal");
    console.log("  --minConfidence N        Minimum confidence threshold");
    console.log("  --maxDom N              Maximum DOM (days on market)");
    console.log("  --sortBy dom|confidence|price|location   Sort results");
    console.log("  --summary               Generate summary statistics only");
    console.log("  --validate              Check extractor health");
    console.log("  --pretty                Pretty-print JSON output");
    console.log("  --includeRaw            Include raw extraction data");
    console.log("  --verbose               Verbose logging");
  }
}

function showHelp(): void {
  console.log(`
🏠 DOM Intelligence - Real Estate DOM Analysis Tool

USAGE:
  deno run --allow-net --allow-read --allow-write main.ts [OPTIONS]

OPTIONS:
  -i, --input <file>      Input JSON file with PropertyListing array [required]
  -o, --output <file>     Output file (default: stdout)
  -f, --format <type>     Output format: json, csv, html (default: json)
  -p, --portal <name>     Filter by portal: idealista, fotocasa, habitaclia, all (default: all)
      --minConfidence <n> Minimum confidence threshold (0-100)
      --maxDom <n>        Maximum DOM in days
      --sortBy <field>    Sort by: dom, confidence, price, location (default: dom)
      --summary           Generate summary statistics only
      --validate          Validate extractor health and exit
      --pretty            Pretty-print JSON output (default: true)
      --includeRaw        Include raw extraction data in output
      --demo              Run demo mode with sample data
  -v, --verbose           Enable verbose logging
  -h, --help              Show this help message

EXAMPLES:
  # Analyze all listings and output JSON
  deno run --allow-net --allow-read --allow-write main.ts -i listings.json

  # Generate HTML report for Idealista only
  deno run --allow-net --allow-read --allow-write main.ts -i data.json -o report.html -f html -p idealista

  # CSV summary with high-confidence results only
  deno run --allow-net --allow-read --allow-write main.ts -i data.json -f csv --summary --minConfidence 80

  # Validate extractor health
  deno run --allow-net main.ts --validate

  # Run demo mode
  deno run main.ts --demo

INPUT FORMAT:
  Input file should contain a JSON array of PropertyListing objects:
  [
    {
      "id": "listing-1",
      "url": "https://www.idealista.com/inmueble/12345/",
      "portal": "idealista",
      "referenceNumber": "REF-12345",
      "price": 450000,
      "pricePerSqm": 3200,
      "location": "Madrid, Centro",
      "address": "Calle Mayor, 123",
      "extractedAt": "2024-01-01T00:00:00.000Z"
    }
  ]

For more information, see: https://github.com/your-org/dom-intelligence
`);
}

if (import.meta.main) {
  await main();
}