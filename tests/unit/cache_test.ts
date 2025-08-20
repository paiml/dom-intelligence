import { assertEquals, describe, it } from "../../deps.ts";
import { LRUCache } from "../../scripts/lib/cache.ts";

describe("LRUCache", () => {
  it("should store and retrieve values", () => {
    const cache = new LRUCache<string, number>(3);

    cache.set("key1", 100);
    assertEquals(cache.get("key1"), 100);
  });

  it("should return undefined for missing keys", () => {
    const cache = new LRUCache<string, number>(3);

    assertEquals(cache.get("missing"), undefined);
  });

  it("should evict LRU items when full", () => {
    const cache = new LRUCache<string, number>(2);

    cache.set("key1", 1);
    cache.set("key2", 2);
    cache.set("key3", 3); // Should evict key1

    assertEquals(cache.get("key1"), undefined);
    assertEquals(cache.get("key2"), 2);
    assertEquals(cache.get("key3"), 3);
  });

  it("should update access order on get", () => {
    const cache = new LRUCache<string, number>(2);

    cache.set("key1", 1);
    cache.set("key2", 2);

    // Access key1 to make it most recently used
    cache.get("key1");

    cache.set("key3", 3); // Should evict key2, not key1

    assertEquals(cache.get("key1"), 1);
    assertEquals(cache.get("key2"), undefined);
    assertEquals(cache.get("key3"), 3);
  });

  it("should handle TTL expiration", async () => {
    const cache = new LRUCache<string, number>(10, 50); // 50ms TTL

    cache.set("key1", 100);
    assertEquals(cache.get("key1"), 100);

    // Wait for expiration
    await new Promise((resolve) => setTimeout(resolve, 60));

    assertEquals(cache.get("key1"), undefined);
  });

  it("should provide cache statistics", () => {
    const cache = new LRUCache<string, number>(10);

    cache.set("key1", 1);
    cache.set("key2", 2);
    cache.get("key1");
    cache.get("key1");

    const stats = cache.getStats();
    assertEquals(stats.size, 2);
    assertEquals(stats.maxSize, 10);
    assertEquals(typeof stats.memoryUsage, "number");
  });
});
