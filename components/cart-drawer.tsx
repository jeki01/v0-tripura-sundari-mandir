"use client"

import { useState } from "react"
import { X, Minus, Plus, Trash2, ShoppingBag, Loader2, CheckCircle2, XCircle, ArrowLeft, ChevronRight, CalendarDays } from "lucide-react"
import { useCart } from "@/components/cart-context"
import { load } from "@cashfreepayments/cashfree-js"
import Link from "next/link"

const API_BASE = process.env.NEXT_PUBLIC_API_URL || "https://backend.shreetripurasundari.com"
const MANDIR_API_KEY = process.env.NEXT_PUBLIC_MANDIR_API_KEY || ""

type Step = "cart" | "checkout" | "paying" | "success" | "failed"

export default function CartDrawer() {
  const { items, removeItem, updateQuantity, clearCart, totalAmount, totalItems, isOpen, setIsOpen } = useCart()
  const [step, setStep] = useState<Step>("cart")
  const [name, setName] = useState("")
  const [phone, setPhone] = useState("")
  const [email, setEmail] = useState("")
  const [serviceDate, setServiceDate] = useState("")
  const [errorMsg, setErrorMsg] = useState("")
  const [orderId, setOrderId] = useState("")

  if (!isOpen) return null

  const close = () => {
    setIsOpen(false)
    if (step === "success" || step === "failed") {
      setStep("cart")
      setName("")
      setPhone("")
      setEmail("")
      setServiceDate("")
      setErrorMsg("")
    }
  }

  const goBack = () => {
    if (step === "checkout") setStep("cart")
    else if (step === "failed") setStep("checkout")
  }

  async function handleCheckout(e: React.FormEvent) {
    e.preventDefault()
    setErrorMsg("")

    if (!name.trim()) { setErrorMsg("नाम दर्ज करें"); return }
    const cleanPhone = phone.replace(/\D/g, "")
    if (cleanPhone.length < 10) { setErrorMsg("सही फ़ोन नंबर दर्ज करें"); return }
    if (!email.includes("@")) { setErrorMsg("सही ईमेल दर्ज करें"); return }
    if (!serviceDate) { setErrorMsg("सेवा की तिथि चुनें"); return }

    setStep("paying")

    try {
      const res = await fetch(`${API_BASE}/estore-orders/create-order`, {
        method: "POST",
        headers: { "Content-Type": "application/json", "X-Api-Key": MANDIR_API_KEY },
        body: JSON.stringify({
          items: items.map((i) => ({ name: i.name, price: i.price, quantity: i.quantity })),
          name: name.trim(),
          phone: cleanPhone,
          email: email.trim(),
          serviceDate,
        }),
      })
      const data = await res.json()

      if (!data.success) {
        setErrorMsg(data.message || "ऑर्डर बनाने में त्रुटि हुई")
        setStep("checkout")
        return
      }

      setOrderId(data.order_id)

      const cashfree = await load({ mode: data.cf_env === "production" ? "production" : "sandbox" })
      if (!cashfree) {
        setErrorMsg("पेमेंट गेटवे लोड नहीं हो सका।")
        setStep("checkout")
        return
      }

      const checkoutResult = await cashfree.checkout({
        paymentSessionId: data.payment_session_id,
        redirectTarget: "_modal",
      })

      if (checkoutResult.error) {
        setErrorMsg(checkoutResult.error.message || "भुगतान में त्रुटि हुई।")
        setStep("checkout")
        return
      }

      if (checkoutResult.paymentDetails) {
        await pollStatus(data.order_id)
      }
    } catch {
      setErrorMsg("कुछ गलत हो गया। कृपया पुनः प्रयास करें।")
      setStep("checkout")
    }
  }

  async function pollStatus(oid: string) {
    for (let i = 0; i < 10; i++) {
      try {
        const res = await fetch(`${API_BASE}/estore-orders/check/${oid}`, {
          headers: { "X-Api-Key": MANDIR_API_KEY },
        })
        const data = await res.json()
        if (data.success && data.data) {
          if (data.data.status === "PAID") {
            clearCart()
            setStep("success")
            return
          }
          if (["FAILED", "DROPPED"].includes(data.data.status)) {
            setStep("failed")
            return
          }
        }
      } catch {}
      await new Promise((r) => setTimeout(r, i < 3 ? 2000 : 5000))
    }
    setStep("failed")
  }

  return (
    <>
      {/* Backdrop */}
      <div className="fixed inset-0 z-50 bg-black/50 backdrop-blur-sm" onClick={close} />

      {/* Drawer */}
      <div className="fixed right-0 top-0 z-50 flex h-full w-full max-w-md flex-col bg-[#FFF8EE] shadow-2xl">
        {/* Header */}
        <div className="flex items-center gap-3 bg-gradient-to-r from-[#8F0000] via-[#B30000] to-[#D95500] px-4 py-3.5">
          {(step === "checkout" || step === "failed") && (
            <button onClick={goBack} className="rounded-full p-1 text-[#FFE9B8] hover:bg-white/20">
              <ArrowLeft size={20} />
            </button>
          )}
          <h2 className="flex flex-1 items-center gap-2 font-display text-lg text-[#FFE27A]">
            <ShoppingBag size={20} />
            {step === "cart" && `कार्ट (${totalItems})`}
            {step === "checkout" && "भुगतान विवरण"}
            {step === "paying" && "भुगतान हो रहा है..."}
            {step === "success" && "बुकिंग सफल!"}
            {step === "failed" && "भुगतान असफल"}
          </h2>
          <button onClick={close} className="rounded-full p-1.5 text-[#FFE9B8] hover:bg-white/20">
            <X size={20} />
          </button>
        </div>

        {/* Body */}
        <div className="flex-1 overflow-y-auto">

          {/* ── CART STEP ── */}
          {step === "cart" && (
            <div className="flex h-full flex-col">
              {items.length === 0 ? (
                <div className="flex flex-1 flex-col items-center justify-center gap-4 p-8">
                  <ShoppingBag size={56} className="text-[#C8941A]/30" />
                  <p className="text-center text-[#5A4636]/60">आपका कार्ट खाली है</p>
                  <Link
                    href="/estore"
                    onClick={close}
                    className="inline-flex items-center gap-2 rounded-full bg-gradient-to-b from-[#B30000] to-[#8F0000] px-6 py-2.5 text-sm font-semibold text-white shadow transition hover:-translate-y-0.5"
                  >
                    सेवाएँ देखें
                    <ChevronRight size={16} />
                  </Link>
                </div>
              ) : (
                <div className="flex flex-1 flex-col">
                  {/* Item list */}
                  <div className="flex-1 space-y-0 divide-y divide-[#C8941A]/15 p-4">
                    {items.map((item) => (
                      <div key={item.name} className="flex gap-3 py-3 first:pt-0 last:pb-0">
                        {/* Info */}
                        <div className="min-w-0 flex-1">
                          <p className="truncate text-sm font-semibold text-[#3A2A1A]">{item.name}</p>
                          <p className="mt-0.5 text-sm font-bold text-[#C25400]">₹{item.price.toLocaleString("en-IN")}</p>

                          {/* Quantity controls */}
                          <div className="mt-2 flex items-center gap-3">
                            <div className="inline-flex items-center overflow-hidden rounded-lg border border-[#C8941A]/30">
                              <button
                                onClick={() => updateQuantity(item.name, item.quantity - 1)}
                                className="flex h-8 w-8 items-center justify-center bg-[#FFF3DC] text-[#8F0000] transition hover:bg-[#FFE9B8]"
                              >
                                <Minus size={14} />
                              </button>
                              <span className="flex h-8 w-9 items-center justify-center bg-white text-sm font-bold text-[#3A2A1A]">
                                {item.quantity}
                              </span>
                              <button
                                onClick={() => updateQuantity(item.name, item.quantity + 1)}
                                className="flex h-8 w-8 items-center justify-center bg-[#FFF3DC] text-[#8F0000] transition hover:bg-[#FFE9B8]"
                              >
                                <Plus size={14} />
                              </button>
                            </div>
                            <span className="text-xs font-medium text-[#5A4636]/60">
                              कुल: ₹{(item.price * item.quantity).toLocaleString("en-IN")}
                            </span>
                          </div>
                        </div>

                        {/* Remove button */}
                        <button
                          onClick={() => removeItem(item.name)}
                          className="mt-1 flex h-8 w-8 shrink-0 items-center justify-center rounded-full text-[#8F0000]/40 transition hover:bg-red-50 hover:text-red-600"
                          aria-label="हटाएँ"
                        >
                          <Trash2 size={16} />
                        </button>
                      </div>
                    ))}
                  </div>

                  {/* "Add more" link */}
                  <div className="border-t border-[#C8941A]/15 px-4 py-3">
                    <Link
                      href="/estore"
                      onClick={close}
                      className="inline-flex items-center gap-1 text-sm font-semibold text-[#B30000] hover:text-[#8F0000]"
                    >
                      + और सेवाएँ जोड़ें
                    </Link>
                  </div>
                </div>
              )}
            </div>
          )}

          {/* ── CHECKOUT STEP ── */}
          {(step === "checkout" || step === "paying") && (
            <form onSubmit={handleCheckout} className="space-y-4 p-5">
              {/* Order summary */}
              <div className="space-y-1 rounded-xl border border-[#C8941A]/20 bg-white p-4">
                <h3 className="mb-2 text-xs font-bold uppercase tracking-wider text-[#5A4636]/50">ऑर्डर सारांश</h3>
                {items.map((item) => (
                  <div key={item.name} className="flex justify-between py-1.5 text-sm">
                    <span className="text-[#3A2A1A]">{item.name} <span className="text-[#5A4636]/50">× {item.quantity}</span></span>
                    <span className="font-semibold text-[#3A2A1A]">₹{(item.price * item.quantity).toLocaleString("en-IN")}</span>
                  </div>
                ))}
                <div className="mt-2 flex justify-between border-t border-[#C8941A]/20 pt-2">
                  <span className="text-sm font-bold text-[#3A2A1A]">कुल राशि</span>
                  <span className="text-base font-bold text-[#8F0000]">₹{totalAmount.toLocaleString("en-IN")}</span>
                </div>
              </div>

              {/* Form fields */}
              <div className="space-y-3">
                <div>
                  <label className="mb-1 block text-xs font-medium text-[#5A4636]/70">नाम *</label>
                  <input
                    type="text"
                    placeholder="आपका नाम"
                    value={name}
                    onChange={(e) => setName(e.target.value)}
                    disabled={step === "paying"}
                    className="w-full rounded-lg border border-[#C8941A]/30 bg-white px-4 py-3 text-sm text-[#3A2A1A] placeholder:text-[#5A4636]/40 focus:border-[#B30000] focus:outline-none focus:ring-1 focus:ring-[#B30000] disabled:opacity-50"
                  />
                </div>
                <div>
                  <label className="mb-1 block text-xs font-medium text-[#5A4636]/70">फ़ोन नंबर *</label>
                  <input
                    type="tel"
                    placeholder="10 अंकों का मोबाइल नंबर"
                    value={phone}
                    onChange={(e) => setPhone(e.target.value)}
                    disabled={step === "paying"}
                    className="w-full rounded-lg border border-[#C8941A]/30 bg-white px-4 py-3 text-sm text-[#3A2A1A] placeholder:text-[#5A4636]/40 focus:border-[#B30000] focus:outline-none focus:ring-1 focus:ring-[#B30000] disabled:opacity-50"
                  />
                </div>
                <div>
                  <label className="mb-1 block text-xs font-medium text-[#5A4636]/70">ईमेल *</label>
                  <input
                    type="email"
                    placeholder="your@email.com"
                    value={email}
                    onChange={(e) => setEmail(e.target.value)}
                    disabled={step === "paying"}
                    className="w-full rounded-lg border border-[#C8941A]/30 bg-white px-4 py-3 text-sm text-[#3A2A1A] placeholder:text-[#5A4636]/40 focus:border-[#B30000] focus:outline-none focus:ring-1 focus:ring-[#B30000] disabled:opacity-50"
                  />
                </div>
                <div>
                  <label className="mb-1 flex items-center gap-1.5 text-xs font-medium text-[#5A4636]/70">
                    <CalendarDays size={13} className="text-[#C25400]" />
                    सेवा की तिथि चुनें *
                  </label>
                  <input
                    type="date"
                    value={serviceDate}
                    onChange={(e) => setServiceDate(e.target.value)}
                    min={new Date().toISOString().split("T")[0]}
                    disabled={step === "paying"}
                    className="w-full rounded-lg border border-[#C8941A]/30 bg-white px-4 py-3 text-sm text-[#3A2A1A] focus:border-[#B30000] focus:outline-none focus:ring-1 focus:ring-[#B30000] disabled:opacity-50"
                  />
                </div>
              </div>

              {errorMsg && (
                <p className="rounded-lg bg-red-50 px-4 py-2.5 text-sm font-medium text-red-700">{errorMsg}</p>
              )}

              <button
                type="submit"
                disabled={step === "paying"}
                className="flex w-full items-center justify-center gap-2 rounded-full bg-gradient-to-b from-[#B30000] to-[#8F0000] py-3.5 text-base font-bold text-white shadow-lg transition hover:-translate-y-0.5 disabled:opacity-60"
              >
                {step === "paying" ? (
                  <>
                    <Loader2 size={18} className="animate-spin" />
                    भुगतान हो रहा है...
                  </>
                ) : (
                  <>₹{totalAmount.toLocaleString("en-IN")} भुगतान करें</>
                )}
              </button>
            </form>
          )}

          {/* ── SUCCESS STEP ── */}
          {step === "success" && (
            <div className="flex flex-col items-center gap-4 p-8 text-center">
              <div className="flex h-20 w-20 items-center justify-center rounded-full bg-green-50">
                <CheckCircle2 size={48} className="text-green-600" />
              </div>
              <h3 className="text-xl font-bold text-[#3A2A1A]">बुकिंग सफल!</h3>
              <p className="text-sm text-[#5A4636]">
                आपकी बुकिंग सफलतापूर्वक हो गई है। पुष्टि आपके ईमेल पर भेज दी गई है।
              </p>
              {orderId && (
                <p className="rounded-lg bg-[#FFE9B8] px-4 py-2 text-sm font-semibold text-[#8F0000]">
                  ऑर्डर ID: {orderId}
                </p>
              )}
              <button
                onClick={close}
                className="mt-4 rounded-full bg-gradient-to-b from-[#B30000] to-[#8F0000] px-8 py-3 font-semibold text-white shadow transition hover:-translate-y-0.5"
              >
                बंद करें
              </button>
            </div>
          )}

          {/* ── FAILED STEP ── */}
          {step === "failed" && (
            <div className="flex flex-col items-center gap-4 p-8 text-center">
              <div className="flex h-20 w-20 items-center justify-center rounded-full bg-red-50">
                <XCircle size={48} className="text-red-500" />
              </div>
              <h3 className="text-xl font-bold text-[#3A2A1A]">भुगतान असफल</h3>
              <p className="text-sm text-[#5A4636]">भुगतान में कोई त्रुटि हुई। कृपया पुनः प्रयास करें।</p>
              <button
                onClick={() => setStep("checkout")}
                className="mt-4 rounded-full bg-gradient-to-b from-[#B30000] to-[#8F0000] px-8 py-3 font-semibold text-white shadow transition hover:-translate-y-0.5"
              >
                पुनः प्रयास करें
              </button>
            </div>
          )}
        </div>

        {/* ── STICKY FOOTER (cart step only) ── */}
        {step === "cart" && items.length > 0 && (
          <div className="border-t border-[#C8941A]/20 bg-white shadow-[0_-4px_12px_rgba(0,0,0,0.06)]">
            {/* Subtotal row */}
            <div className="flex items-center justify-between px-5 py-3">
              <div>
                <p className="text-xs text-[#5A4636]/60">{totalItems} सेवा{totalItems > 1 ? "एँ" : ""} चुनी</p>
                <p className="text-lg font-bold text-[#8F0000]">₹{totalAmount.toLocaleString("en-IN")}</p>
              </div>
              <button
                onClick={() => setStep("checkout")}
                className="flex items-center gap-2 rounded-full bg-gradient-to-b from-[#B30000] to-[#8F0000] px-7 py-3 text-sm font-bold text-white shadow-lg transition hover:-translate-y-0.5"
              >
                आगे बढ़ें
                <ChevronRight size={16} />
              </button>
            </div>
          </div>
        )}
      </div>
    </>
  )
}
