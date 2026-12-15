import type { MetadataRoute } from "next"
import { siteConfig } from "@/config/site"

/** Public pages only; everything behind login stays out. */
export default function sitemap(): MetadataRoute.Sitemap {
  return ["", "/about", "/register", "/login"].map((path) => ({
    url: `${siteConfig.url}${path}`,
    changeFrequency: path === "" ? "weekly" : "monthly",
    priority: path === "" ? 1 : 0.6,
  }))
}
