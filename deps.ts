// Standard library
export * as colors from "https://deno.land/std@0.220.0/fmt/colors.ts";
export * as path from "https://deno.land/std@0.220.0/path/mod.ts";
export * as fs from "https://deno.land/std@0.220.0/fs/mod.ts";
export * as datetime from "https://deno.land/std@0.220.0/datetime/mod.ts";
export * as dotenv from "https://deno.land/std@0.220.0/dotenv/mod.ts";
export { parseArgs } from "https://deno.land/std@0.220.0/cli/parse_args.ts";

// Third-party
export { z } from "https://deno.land/x/zod@v3.22.4/mod.ts";
export { DOMParser, Element } from "https://deno.land/x/deno_dom@v0.1.43/deno-dom-wasm.ts";
// Removed SQLite dependency for now - will add when needed
// Removed Redis and Cron for basic setup - will add when needed
// Removed p_limit for basic setup - will add when needed

// Testing
export {
  assertEquals,
  assertExists,
  assertRejects,
  assert,
} from "https://deno.land/std@0.220.0/assert/mod.ts";
// Property-based testing - commented for basic setup
// export * as fc from "https://cdn.skypack.dev/fast-check@3.15.0?dts";
export { afterEach, beforeEach, describe, it } from "https://deno.land/std@0.220.0/testing/bdd.ts";
export { assertSpyCalls, spy, stub } from "https://deno.land/std@0.220.0/testing/mock.ts";
