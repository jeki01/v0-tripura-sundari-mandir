import type { MetadataRoute } from "next"
import { fetchPublishedBlogs } from "@/lib/api"
import { fetchDarshan, darshanId } from "@/lib/darshan"
import { fetchPress } from "@/lib/press"
import { fetchAartiItems } from "@/lib/aarti"

const BASE = "https://shreetripurasundari.com"

export default async function sitemap(): Promise<MetadataRoute.Sitemap> {
  const now = new Date().toISOString()

  const staticPages: MetadataRoute.Sitemap = [
    { url: BASE, lastModified: now, changeFrequency: "daily", priority: 1.0 },
    { url: `${BASE}/about`, lastModified: now, changeFrequency: "monthly", priority: 0.8 },
    { url: `${BASE}/history`, lastModified: now, changeFrequency: "monthly", priority: 0.8 },
    { url: `${BASE}/how-to-reach`, lastModified: now, changeFrequency: "monthly", priority: 0.7 },
    { url: `${BASE}/donation`, lastModified: now, changeFrequency: "monthly", priority: 0.8 },
    { url: `${BASE}/contact`, lastModified: now, changeFrequency: "monthly", priority: 0.7 },
    { url: `${BASE}/faq`, lastModified: now, changeFrequency: "monthly", priority: 0.6 },
    { url: `${BASE}/aarti-stuti`, lastModified: now, changeFrequency: "weekly", priority: 0.8 },
    { url: `${BASE}/estore`, lastModified: now, changeFrequency: "weekly", priority: 0.7 },
    { url: `${BASE}/shringar`, lastModified: now, changeFrequency: "weekly", priority: 0.7 },
    { url: `${BASE}/events`, lastModified: now, changeFrequency: "weekly", priority: 0.7 },
    { url: `${BASE}/festivals`, lastModified: now, changeFrequency: "monthly", priority: 0.6 },
    { url: `${BASE}/blog`, lastModified: now, changeFrequency: "weekly", priority: 0.7 },
    { url: `${BASE}/press-release`, lastModified: now, changeFrequency: "weekly", priority: 0.6 },
    { url: `${BASE}/temple-images`, lastModified: now, changeFrequency: "weekly", priority: 0.6 },
    { url: `${BASE}/trust-mandal`, lastModified: now, changeFrequency: "monthly", priority: 0.5 },
    { url: `${BASE}/vip-visitors-all`, lastModified: now, changeFrequency: "monthly", priority: 0.5 },
    { url: `${BASE}/grievance`, lastModified: now, changeFrequency: "monthly", priority: 0.4 },
    { url: `${BASE}/about-banswara`, lastModified: now, changeFrequency: "monthly", priority: 0.5 },
    { url: `${BASE}/about-rajasthan`, lastModified: now, changeFrequency: "monthly", priority: 0.5 },
    { url: `${BASE}/about-panchal-samaj`, lastModified: now, changeFrequency: "monthly", priority: 0.6 },
  ]

  // Dynamic routes — fetch from API, silently skip on failure
  const [darshan, blogs, press, aarti] = await Promise.all([
    fetchDarshan().catch(() => null),
    fetchPublishedBlogs().catch(() => []),
    fetchPress().catch(() => []),
    fetchAartiItems().catch(() => []),
  ])

  const dynamicPages: MetadataRoute.Sitemap = []

  if (darshan?.images?.length) {
    for (const img of darshan.images) {
      dynamicPages.push({
        url: `${BASE}/darshan/${darshanId(img)}`,
        lastModified: now,
        changeFrequency: "daily",
        priority: 0.9,
      })
    }
  }

  for (const blog of blogs) {
    if (blog.slug) {
      dynamicPages.push({
        url: `${BASE}/blog/${blog.slug}`,
        lastModified: blog.updatedAt || now,
        changeFrequency: "monthly",
        priority: 0.6,
      })
    }
  }

  for (const item of press) {
    if (item.id) {
      dynamicPages.push({
        url: `${BASE}/press-release/${item.id}`,
        lastModified: now,
        changeFrequency: "monthly",
        priority: 0.5,
      })
    }
  }

  for (const item of aarti) {
    if (item.id && item.kind) {
      dynamicPages.push({
        url: `${BASE}/aarti-stuti/${item.kind}/${item.id}`,
        lastModified: now,
        changeFrequency: "monthly",
        priority: 0.6,
      })
    }
  }

  return [...staticPages, ...dynamicPages]
}
