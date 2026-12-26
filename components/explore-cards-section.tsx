import Link from "next/link"
import { Calendar, Camera, Flower2, MessageSquareWarning, Sparkles, ShoppingBag, type LucideIcon } from "lucide-react"
import CmsImage from "@/components/cms-image"
import ExploreCarousel from "@/components/explore-carousel"
import { fetchContent, isManaged } from "@/lib/api"
import { fetchAartiItems } from "@/lib/aarti"

type Card = { href: string; icon: LucideIcon; title: string; english: string; note: string; image: string }

const first = (list: unknown): any[] => (Array.isArray(list) ? list.filter(Boolean) : [])

async function loadCards(): Promise<Card[]> {
  const [events, gallery, aarti] = await Promise.all([
    fetchContent("events", { revalidate: 60 }),
    fetchContent("gallery", { revalidate: 60 }),
    fetchAartiItems().catch(() => []),
  ])

  const today = new Date().toLocaleDateString("en-CA", { timeZone: "Asia/Kolkata" })
  const evs = first(events?.items).filter((e) => e.name)
  const withPic = (e: any) => first(e.images)[0]
  const upcoming = evs.filter((e) => withPic(e) && (!e.date || e.date >= today)).sort((a, b) => (a.date || "9999").localeCompare(b.date || "9999"))[0]
  const anyEvent = upcoming || evs.find(withPic)
  const nextEvent = evs.filter((e) => !e.date || e.date >= today).sort((a, b) => (a.date || "9999").localeCompare(b.date || "9999"))[0]

  const gal = isManaged(gallery) ? first(gallery?.items).find((g) => g.image) : null
  const aartiPic = aarti.find((a) => a.image)

  return [
    {
      href: "/events",
      icon: Calendar,
      title: "कार्यक्रम",
      english: "Events",
      note: nextEvent?.name || "मंदिर एवं समाज के आयोजन",
      image: anyEvent ? withPic(anyEvent) : "/images/hero/hero-temple-complex.jpg",
    },
    {
      href: "/temple-images",
      icon: Camera,
      title: "गैलरी",
      english: "Gallery",
      note: "मंदिर की सुंदर तस्वीरें",
      image: gal?.image || "/images/temple-2.jpg",
    },
    {
      href: "/shringar-booking",
      icon: Sparkles,
      title: "श्रृंगार बुकिंग",
      english: "Shringar Booking",
      note: "माताजी के श्रृंगार की ऑनलाइन बुकिंग",
      image: "/images/shringar/mangalwar-tuesday.jpg",
    },
    {
      href: "/#online-pujas",
      icon: ShoppingBag,
      title: "ऑनलाइन पूजा",
      english: "Online Pujas",
      note: "घर बैठे पूजा बुक करें",
      image: "/images/divine/ma-swarup-1.jpg",
    },
    {
      href: "/aarti-stuti",
      icon: Flower2,
      title: "आरती एवं स्तुति",
      english: "Aarti & Stuti",
      note: aarti[0]?.title || "आरती, मंत्र, स्तोत्र एवं भक्ति",
      image: aartiPic?.image || "/images/divine/ma-face-4.jpg",
    },
    {
      href: "/grievance",
      icon: MessageSquareWarning,
      title: "शिकायत निवारण",
      english: "Grievance",
      note: "अपनी बात हम तक पहुँचाएँ",
      image: "/images/hero/hero-visitor-area.jpg",
    },
  ]
}

function ExploreCard({ href, icon: Icon, title, english, note, image }: Card) {
  return (
    <Link
      href={href}
      className="group relative block aspect-[4/5] overflow-hidden lg:aspect-square rounded-2xl border border-[#C8941A]/40 bg-[#5A0000] shadow-lg transition-all duration-500"
    >
      <CmsImage src={image} alt="" sizes="(min-width: 1024px) 300px, (min-width: 768px) 270px, 68vw" className="object-cover transition-transform duration-700 group-hover:scale-110" />
      <span className="absolute inset-0 bg-gradient-to-t from-[#1A0505] via-[#1A0505]/40 to-transparent" aria-hidden="true" />
      <span className="absolute left-3 top-3 flex h-10 w-10 items-center justify-center rounded-full bg-gradient-to-br from-[#B30000] to-[#FF6B00] text-[#FFE27A] ring-2 ring-[#FFD700]/60 shadow-lg">
        <Icon size={20} />
      </span>
      <span className="absolute inset-x-0 bottom-0 p-4">
        <span className="block font-display text-xl leading-tight text-[#FFE27A] drop-shadow-sm">{title}</span>
        <span className="block text-xs tracking-wide text-[#FFE9B8]/90">{english}</span>
        <span className="mt-1.5 line-clamp-1 block text-xs text-white/80">{note}</span>
      </span>
    </Link>
  )
}

export default async function ExploreCardsSection() {
  const cards = await loadCards()
  return (
    <section className="bg-jali py-8 md:py-12" aria-label="और देखें">
      <div className="site-container">
        <ExploreCarousel label="मंदिर के अनुभाग">
          {cards.map((card) => (
            <ExploreCard key={card.href} {...card} />
          ))}
        </ExploreCarousel>
      </div>
    </section>
  )
}
