import Link from "next/link"
import { Flower2, CreditCard, ClipboardCheck, CalendarCheck } from "lucide-react"
import { PageShell } from "@/components/cms"
import ShringarBooking from "@/components/shringar-booking"
import ShringarStatus from "@/components/shringar-status"
import { fetchShringarAvailability } from "@/lib/api"

export const dynamic = "force-dynamic"

export const metadata = {
  title: "श्रृंगार बुकिंग — Shringar Booking | श्री त्रिपुरा सुंदरी मंदिर",
  description: "माँ त्रिपुरा सुंदरी के श्रृंगार की ऑनलाइन बुकिंग — उपलब्ध तिथि चुनें, ₹2,100 भुगतान करें, रसीद पाएँ।",
  alternates: { canonical: "/shringar" },
  openGraph: {
    title: "श्रृंगार बुकिंग — Shringar Booking",
    description: "माँ त्रिपुरा सुंदरी मंदिर में ऑनलाइन श्रृंगार बुकिंग। तिथि चुनें और भुगतान करें।",
    url: "https://shreetripurasundari.com/shringar",
  },
}

const steps = [
  { icon: CalendarCheck, title: "तिथि व स्लॉट चुनें", text: "कैलेंडर से तिथि चुनें — प्रतिदिन 2 स्लॉट: प्रातः दर्शन और मध्यान्तर" },
  { icon: ClipboardCheck, title: "विवरण भरें", text: "नाम, मोबाइल नंबर और ईमेल दर्ज करें" },
  { icon: CreditCard, title: "₹2,100 भुगतान करें", text: "ऑनलाइन भुगतान करें — बुकिंग तुरंत पुष्ट और रसीद ईमेल पर" },
]

export default async function ShringarPage() {
  const initial = await fetchShringarAvailability()
  return (
    <PageShell heading="श्रृंगार बुकिंग" subtitle="माँ त्रिपुरा सुंदरी के श्रृंगार की सेवा — ₹2,100 भुगतान के साथ बुकिंग करें" eyebrow="Shringar Booking">
      <div className="mx-auto max-w-5xl space-y-12">
        <ol className="grid gap-4 sm:grid-cols-3">
          {steps.map(({ icon: Icon, title, text }, i) => (
            <li key={title} className="temple-card flex items-start gap-4 p-5">
              <span className="flex h-12 w-12 shrink-0 items-center justify-center rounded-full bg-gradient-to-br from-[#B30000] to-[#FF6B00] text-[#FFE27A] ring-2 ring-[#FFD700]/70 ring-offset-2 ring-offset-[#FFFDF6]">
                <Icon size={22} />
              </span>
              <div>
                <p className="font-display text-lg text-[#8F0000]">
                  {i + 1}. {title}
                </p>
                <p className="mt-1 text-sm leading-relaxed text-[#3A2A1A]">{text}</p>
              </div>
            </li>
          ))}
        </ol>

        <ShringarBooking initial={initial} />

        <ShringarStatus />

        <p className="mx-auto flex max-w-3xl items-start gap-3 rounded-xl border border-[#E0A100]/50 bg-[#FFF9E8] px-5 py-4 text-sm leading-relaxed text-[#5A4636]">
          <Flower2 size={22} className="mt-0.5 shrink-0 text-[#B30000]" />
          <span>
            नवरात्रि अष्टमी तथा कार्तिक पूर्णिमा के दिन श्रृंगार केवल मंदिर ट्रस्ट द्वारा किया जाता है। अधिक जानकारी के लिए{" "}
            <Link href="/contact" className="font-semibold text-[#B30000] underline">
              संपर्क पृष्ठ
            </Link>{" "}
            देखें।
          </span>
        </p>
      </div>
    </PageShell>
  )
}
