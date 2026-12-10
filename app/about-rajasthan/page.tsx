import type { Metadata } from "next"
import { PageShell, RichBody, EmptyNote } from "@/components/cms"
import { fetchContent, hasContent } from "@/lib/api"

export const dynamic = "force-dynamic"

export const metadata: Metadata = {
  title: "राजस्थान के बारे में — About Rajasthan | Tripura Sundari Mandir",
  description:
    "राजस्थान की जानकारी — प्रमुख मंदिर, शक्तिपीठ, संस्कृति और पर्यटन। माँ त्रिपुरा सुंदरी मंदिर राजस्थान के प्रमुख शक्तिपीठों में से एक है।",
  alternates: { canonical: "/about-rajasthan" },
}

export default async function AboutRajasthanPage() {
  const c = await fetchContent("about-rajasthan")
  return (
    <PageShell heading={c?.title || "राजस्थान के बारे में (About Rajasthan)"}>
      {hasContent(c) ? <RichBody html={c.html} /> : <EmptyNote />}
    </PageShell>
  )
}
