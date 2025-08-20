/**
 * LRU Cache implementation with TTL support
 * Optimized for DOM Intelligence caching needs
 */
export interface CacheEntry<T> {
  value: T;
  timestamp: number;
  accessCount: number;
}

export class LRUCache<K, V> {
  private cache = new Map<K, CacheEntry<V>>();
  private accessOrder: K[] = [];

  constructor(
    private readonly maxSize: number = 1000,
    private readonly ttlMs: number = 86400000, // 24 hours
  ) {}

  /**
   * Get value from cache
   */
  get(key: K): V | undefined {
    const entry = this.cache.get(key);

    if (!entry) {
      return undefined;
    }

    // Check if expired
    if (Date.now() - entry.timestamp > this.ttlMs) {
      this.delete(key);
      return undefined;
    }

    // Update access order and count
    entry.accessCount++;
    this.moveToFront(key);

    return entry.value;
  }

  /**
   * Set value in cache
   */
  set(key: K, value: V): void {
    const existing = this.cache.get(key);

    if (existing) {
      // Update existing entry
      existing.value = value;
      existing.timestamp = Date.now();
      existing.accessCount++;
      this.moveToFront(key);
    } else {
      // Add new entry
      if (this.cache.size >= this.maxSize) {
        this.evictLRU();
      }

      this.cache.set(key, {
        value,
        timestamp: Date.now(),
        accessCount: 1,
      });

      this.accessOrder.unshift(key);
    }
  }

  /**
   * Delete key from cache
   */
  delete(key: K): boolean {
    const deleted = this.cache.delete(key);
    if (deleted) {
      const index = this.accessOrder.indexOf(key);
      if (index > -1) {
        this.accessOrder.splice(index, 1);
      }
    }
    return deleted;
  }

  /**
   * Check if key exists in cache
   */
  has(key: K): boolean {
    return this.cache.has(key) && this.get(key) !== undefined;
  }

  /**
   * Clear all entries
   */
  clear(): void {
    this.cache.clear();
    this.accessOrder = [];
  }

  /**
   * Get cache size
   */
  get size(): number {
    return this.cache.size;
  }

  /**
   * Get hit rate
   */
  getHitRate(): number {
    const stats = this.getStats();
    return stats.hitRate;
  }

  /**
   * Get cache statistics
   */
  getStats() {
    let hitCount = 0;
    let totalAccess = 0;

    for (const entry of this.cache.values()) {
      hitCount += entry.accessCount;
      totalAccess += entry.accessCount;
    }

    return {
      size: this.cache.size,
      maxSize: this.maxSize,
      hitRate: totalAccess > 0 ? hitCount / totalAccess : 0,
      memoryUsage: this.estimateMemoryUsage(),
    };
  }

  private moveToFront(key: K): void {
    const index = this.accessOrder.indexOf(key);
    if (index > -1) {
      this.accessOrder.splice(index, 1);
    }
    this.accessOrder.unshift(key);
  }

  private evictLRU(): void {
    const lruKey = this.accessOrder.pop();
    if (lruKey) {
      this.cache.delete(lruKey);
    }
  }

  private estimateMemoryUsage(): number {
    // Rough estimation of memory usage in bytes
    let totalSize = 0;

    for (const [key, entry] of this.cache.entries()) {
      // Estimate size of key and value
      const keySize = typeof key === "string" ? key.length * 2 : 8;
      const valueSize = JSON.stringify(entry.value).length * 2;
      totalSize += keySize + valueSize + 24; // 24 bytes for entry overhead
    }

    return totalSize;
  }
}
