import type { Metadata } from "next"
import { PageShell, RichBody, EmptyNote } from "@/components/cms"
import { fetchContent, hasContent } from "@/lib/api"

export const dynamic = "force-dynamic"

export const metadata: Metadata = {
  title: "बांसवाड़ा के बारे में — About Banswara | Tripura Sundari Mandir",
  description:
    "बांसवाड़ा जिले की जानकारी — इतिहास, भूगोल, संस्कृति और दर्शनीय स्थल। माँ त्रिपुरा सुंदरी मंदिर बांसवाड़ा का प्रमुख शक्तिपीठ है।",
  alternates: { canonical: "/about-banswara" },
}

export default async function AboutBanswaraPage() {
  const c = await fetchContent("about-banswara")
  return (
    <PageShell heading={c?.title || "बांसवाड़ा के बारे में (About Banswara)"}>
      {hasContent(c) ? <RichBody html={c.html} /> : <EmptyNote />}
    </PageShell>
  )
}
