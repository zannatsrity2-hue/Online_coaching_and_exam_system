import { cacheLife } from "next/cache"
import { api } from "@/lib/api"

/**
 * Home-page content for server components (stats, teachers, testimonials, FAQ).
 * Cached so the public pages stay prerendered and fast; refreshed every hour.
 */
export async function getPublicContent() {
  "use cache"
  cacheLife("hours")
  return api.site.publicContent()
}
