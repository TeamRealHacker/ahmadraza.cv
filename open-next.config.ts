import { defineCloudflareConfig } from "@opennextjs/cloudflare";
import kvIncrementalCache from "@opennextjs/cloudflare/overrides/incremental-cache/kv-incremental-cache";
import memoryQueue from "@opennextjs/cloudflare/overrides/queue/memory-queue";

/**
 * Cloudflare Workers adapter config. See CLOUDFLARE.md for the deploy steps.
 * ISR pages (home, /work, case studies) and the hourly GitHub fetch cache live
 * in Workers KV (binding NEXT_INC_CACHE_KV); revalidation runs in-process.
 */
export default defineCloudflareConfig({
  incrementalCache: kvIncrementalCache,
  queue: memoryQueue,
});
