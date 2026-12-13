import Header from "@/components/header"
import Footer from "@/components/footer"
import ScrollProgress from "@/components/scroll-progress"
import HeroSection from "@/components/hero-section"
import QuickLinksSection from "@/components/quick-links-section"
import AajKeDarshan from "@/components/aaj-ke-darshan"
import ExploreCardsSection from "@/components/explore-cards-section"
import TempleTimingsSection from "@/components/temple-timings-section"
import TempleStructureSection from "@/components/divya-swaroop"
import ShringarScheduleSection from "@/components/shringar-schedule-section"
import LiveDarshanSection from "@/components/live-darshan-section"
import HowToReachSection from "@/components/HowToReachSection"
import ContactSection from "@/components/contact-us"
import DosDontsSection from "@/components/do-dont-section"
import FaqSection from "@/components/faqs-section"
import type { Metadata } from "next"
import { fetchSocialLinks, SITE_URL } from "@/lib/api"
import { fetchDarshan, previewImageUrl } from "@/lib/darshan"

// Static page re-generated at most once a minute (footer/contact links come from the DB)
export const revalidate = 60

// When today's darshan has been uploaded, links to the home page (WhatsApp, Facebook, ...) preview that picture
export async function generateMetadata(): Promise<Metadata> {
  const darshan = await fetchDarshan()
  if (!darshan.images.length) return {}
  const image = previewImageUrl(darshan.images[0], SITE_URL)
  const title = "आज के दर्शन — श्री त्रिपुरा सुंदरी मंदिर"
  return {
    openGraph: {
      title,
      description: darshan.caption,
      url: SITE_URL,
      siteName: "Shree Tripura Sundari Mandir & Panchal Samaj",
      type: "website",
      images: [{ url: image, alt: title }],
    },
    twitter: { card: "summary_large_image", title, description: darshan.caption, images: [image] },
  }
}

const divineImages = [
  {
    src: "/images/divine/ma-swarup-1.jpg",
    alt: "माँ त्रिपुरा सुंदरी का पूर्ण दिव्य स्वरूप - 18 भुजाओं सहित",
    caption: "माँ का पूर्ण दिव्य स्वरूप - 18 भुजाओं सहित",
  },
  {
    src: "/images/divine/ma-swarup-4.jpg",
    alt: "सुनहरे प्रभामंडल के साथ माँ का दिव्य रूप",
    caption: "सुनहरे प्रभामंडल के साथ दिव्य रूप",
  },
  {
    src: "/images/divine/ma-face-4.jpg",
    alt: "माँ के दिव्य मुखारविंद का निकट दर्शन",
    caption: "दिव्य मुखारविंद का निकट दर्शन",
  },
  {
    src: "/images/divine/ma-swarup-5.jpg",
    alt: "स्वर्ण आभूषणों से सुसज्जित माँ का मुख",
    caption: "स्वर्ण आभूषणों से सुसज्जित मुख",
  },
  {
    src: "/images/divine/ma-face-3.jpg",
    alt: "माँ के नेत्रों का दिव्य तेज",
    caption: "माँ के नेत्रों का दिव्य तेज",
  },
]

const NAV_ITEMS = [
  { name: "दान करें", url: "https://shreetripurasundari.com/donation" },
  { name: "संपर्क", url: "https://shreetripurasundari.com/contact" },
  { name: "मंदिर परिचय", url: "https://shreetripurasundari.com/about" },
  { name: "इतिहास", url: "https://shreetripurasundari.com/history" },
  { name: "कैसे पहुँचें", url: "https://shreetripurasundari.com/how-to-reach" },
  { name: "कार्यक्रम", url: "https://shreetripurasundari.com/events" },
  { name: "आरती एवं स्तुति", url: "https://shreetripurasundari.com/aarti-stuti" },
  { name: "पूजा एवं अनुष्ठान", url: "https://shreetripurasundari.com/estore" },
  { name: "FAQ", url: "https://shreetripurasundari.com/faq" },
]

function SiteNavJsonLd() {
  const ld = {
    "@context": "https://schema.org",
    "@type": "SiteNavigationElement",
    name: NAV_ITEMS.map((n) => n.name),
    url: NAV_ITEMS.map((n) => n.url),
  }
  return <script type="application/ld+json" dangerouslySetInnerHTML={{ __html: JSON.stringify(ld) }} />
}

export default async function HomePage() {
  const socialLinks = await fetchSocialLinks()
  return (
    <div className="min-h-screen bg-[#FFF4E6]">
      <ScrollProgress />
      <Header />
      <SiteNavJsonLd />
      <main role="main">
        <HeroSection />
        <QuickLinksSection />
        <AajKeDarshan />
        <ExploreCardsSection />
        <TempleTimingsSection />
        <TempleStructureSection divineImages={divineImages} />
        <ShringarScheduleSection />
        <LiveDarshanSection socialLinks={socialLinks} />
        <HowToReachSection />
        <ContactSection socialLinks={socialLinks} />
        <DosDontsSection />
        <FaqSection />
      </main>
      <Footer />
    </div>
  )
}
