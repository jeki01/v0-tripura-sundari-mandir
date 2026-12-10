import type { Metadata } from "next"
import { ChevronDown } from "lucide-react"
import { PageShell, EmptyNote } from "@/components/cms"
import BreadcrumbJsonLd from "@/components/breadcrumb-jsonld"
import { fetchContent } from "@/lib/api"

export const dynamic = "force-dynamic"

export const metadata: Metadata = {
  title: "सामान्य प्रश्न (FAQ) | श्री त्रिपुरा सुंदरी मंदिर बांसवाड़ा",
  description: "श्री त्रिपुरा सुंदरी मंदिर दर्शन, समय, सुविधाओं और कैसे पहुँचें से जुड़े अक्सर पूछे जाने वाले प्रश्न।",
  alternates: { canonical: "/faq" },
  openGraph: {
    title: "सामान्य प्रश्न — FAQ | Tripura Sundari Mandir",
    description: "मंदिर दर्शन, समय, सुविधाओं और यात्रा से जुड़े प्रश्नों के उत्तर।",
    url: "https://shreetripurasundari.com/faq",
  },
}

function FaqJsonLd({ items }: { items: { question: string; answer: string }[] }) {
  if (!items.length) return null
  const ld = {
    "@context": "https://schema.org",
    "@type": "FAQPage",
    mainEntity: items.map((f) => ({
      "@type": "Question",
      name: f.question,
      acceptedAnswer: { "@type": "Answer", text: f.answer },
    })),
  }
  return <script type="application/ld+json" dangerouslySetInnerHTML={{ __html: JSON.stringify(ld) }} />
}

export default async function FaqPage() {
  const c = await fetchContent("faq")
  const items: any[] = Array.isArray(c?.items) ? c.items : []
  return (
    <PageShell heading={c?.title || "सामान्य प्रश्न (FAQ)"} subtitle="दर्शन, समय और सुविधाओं से जुड़े आपके प्रश्न" eyebrow="FAQ">
      <BreadcrumbJsonLd crumbs={[{ name: "सामान्य प्रश्न", path: "/faq" }]} />
      <FaqJsonLd items={items.filter((f: any) => f.question && f.answer)} />
      {items.length === 0 ? (
        <EmptyNote />
      ) : (
        <div className="temple-card mx-auto max-w-3xl divide-y divide-[#C8941A]/25 p-2 sm:p-4">
          {items.map((f, i) => (
            <details key={i} className="group">
              <summary className="flex cursor-pointer list-none items-center justify-between gap-4 px-3 py-4 [&::-webkit-details-marker]:hidden">
                <span className="font-medium text-[#3A2A1A] group-open:text-[#B30000]">{f.question}</span>
                <ChevronDown size={20} className="shrink-0 text-[#B30000] transition-transform duration-300 group-open:rotate-180" />
              </summary>
              <p className="whitespace-pre-line px-3 pb-4 leading-relaxed text-[#5A4636]">{f.answer}</p>
            </details>
          ))}
        </div>
      )}
    </PageShell>
  )
}
