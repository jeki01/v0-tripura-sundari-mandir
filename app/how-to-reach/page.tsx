import type { Metadata } from "next"
import LocationContactSection from "@/components/location-contact-section"
import Header from "@/components/header"
import Footer from "@/components/footer"
import NavigationHandler from "@/components/navigation-handler"
import ScrollProgress from "@/components/scroll-progress"
import Link from "next/link"
import { Button } from "@/components/ui/button"

export const metadata: Metadata = {
  title: "मंदिर कैसे पहुँचें — How to Reach Tripura Sundari Mandir Banswara",
  description:
    "माँ त्रिपुरा सुंदरी मंदिर बांसवाड़ा कैसे पहुँचें — रेल, बस, हवाई और सड़क मार्ग की पूरी जानकारी। नजदीकी रेलवे स्टेशन, बस स्टैंड और एयरपोर्ट।",
  alternates: { canonical: "/how-to-reach" },
}

export default function ContactUsPage() {
  return (
    <div className="min-h-screen bg-[#FFF4E6]">
      <ScrollProgress />
      <Header />
      <NavigationHandler />
      <main className="site-container py-8 md:py-12">
        <div className="flex justify-end mb-8">
          <Link href="/" passHref>
            <Button className="bg-[#FF6B00] hover:bg-[#B30000] text-white">Back to Home</Button>
          </Link>
        </div>
        <LocationContactSection />
      </main>
      <Footer />
    </div>
  )
}
