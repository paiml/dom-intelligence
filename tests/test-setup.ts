import { createMockFetch } from "./mocks/mock-responses.ts";

/**
 * Test environment setup
 * Replaces real fetch with mock fetch for all tests
 */

// Store the original fetch
const originalFetch = globalThis.fetch;

/**
 * Enable mock mode for tests
 */
export function enableMockMode() {
  Deno.env.set("TEST_MODE", "true");
  globalThis.fetch = createMockFetch() as typeof fetch;
}

/**
 * Disable mock mode and restore real fetch
 */
export function disableMockMode() {
  Deno.env.delete("TEST_MODE");
  globalThis.fetch = originalFetch;
}

/**
 * Check if we're in test mode
 */
export function isTestMode(): boolean {
  return Deno.env.get("TEST_MODE") === "true" || 
         Deno.env.get("CI") === "true" ||
         Deno.args.includes("--test");
}

// Auto-enable mock mode in test environment
if (isTestMode()) {
  enableMockMode();
  console.log("🧪 Test mode enabled - using mock responses");
}