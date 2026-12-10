const BASE = "https://shreetripurasundari.com"

export type Crumb = { name: string; path: string }

export default function BreadcrumbJsonLd({ crumbs }: { crumbs: Crumb[] }) {
  const items = [{ name: "मुख्य पृष्ठ", path: "" }, ...crumbs]
  const ld = {
    "@context": "https://schema.org",
    "@type": "BreadcrumbList",
    itemListElement: items.map((c, i) => ({
      "@type": "ListItem",
      position: i + 1,
      name: c.name,
      item: `${BASE}${c.path}`,
    })),
  }
  return <script type="application/ld+json" dangerouslySetInnerHTML={{ __html: JSON.stringify(ld) }} />
}
