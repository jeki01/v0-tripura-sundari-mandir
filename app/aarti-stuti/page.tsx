import { PageShell, EmptyNote } from "@/components/cms"
import AartiBrowser from "@/components/aarti-browser"
import { fetchAartiItems } from "@/lib/aarti"

export const revalidate = 60

export const metadata = {
  title: "आरती एवं स्तुति | श्री त्रिपुरा सुंदरी मंदिर बांसवाड़ा",
  description: "माँ त्रिपुरा सुंदरी की आरती, मंत्र, साधना, स्तोत्र एवं भक्ति — वीडियो और लेख। तारताई माता आरती।",
  alternates: { canonical: "/aarti-stuti" },
  openGraph: {
    title: "आरती एवं स्तुति — Tripura Sundari Aarti & Stuti",
    description: "माँ त्रिपुरा सुंदरी (तारताई माता) की आरती, मंत्र, साधना और स्तोत्र — वीडियो और लेख।",
    url: "https://shreetripurasundari.com/aarti-stuti",
  },
}

export default async function AartiStutiPage() {
  const items = await fetchAartiItems()
  return (
    <PageShell heading="आरती एवं स्तुति" subtitle="आरती, मंत्र, साधना, स्तोत्र एवं भक्ति — वीडियो और लेख" eyebrow="Aarti & Stuti">
      {items.length === 0 ? <EmptyNote text="आरती एवं स्तुति की सामग्री शीघ्र ही यहाँ उपलब्ध होगी।" /> : <AartiBrowser items={items} />}
    </PageShell>
  )
}
