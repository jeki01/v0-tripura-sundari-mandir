"use client"

import { useState } from "react"
import { Heart, Loader2, CheckCircle2, XCircle, X, ChevronRight } from "lucide-react"
import { load } from "@cashfreepayments/cashfree-js"

const API_BASE = process.env.NEXT_PUBLIC_API_URL || "https://backend.shreetripurasundari.com"
const MANDIR_API_KEY = process.env.NEXT_PUBLIC_MANDIR_API_KEY || ""

const SEVA_OPTIONS = [
  { label: "माताजी की आरती", icon: "🪔", amount: 11 },
  { label: "माताजी का हार", icon: "💐", amount: 51 },
  { label: "माताजी का प्रसाद", icon: "🍚", amount: 101 },
  { label: "माताजी का श्रृंगार", icon: "✨", amount: 251 },
]

const QUICK_AMOUNTS = [11, 51, 101, 251, 501, 1100]

type Step = "options" | "form" | "paying" | "success" | "failed"

export default function NityaSamarpan({ renderTrigger }: { renderTrigger?: (open: () => void) => React.ReactNode } = {}) {
  const [open, setOpen] = useState(false)
  const [step, setStep] = useState<Step>("options")
  const [selectedSeva, setSelectedSeva] = useState("")
  const [amount, setAmount] = useState("")
  const [customAmount, setCustomAmount] = useState("")
  const [name, setName] = useState("")
  const [phone, setPhone] = useState("")
  const [email, setEmail] = useState("")
  const [errorMsg, setErrorMsg] = useState("")
  const [orderId, setOrderId] = useState("")

  const reset = () => {
    setStep("options")
    setSelectedSeva("")
    setAmount("")
    setCustomAmount("")
    setName("")
    setPhone("")
    setEmail("")
    setErrorMsg("")
    setOrderId("")
  }

  const close = () => {
    setOpen(false)
    if (step === "success" || step === "failed") reset()
  }

  const selectSeva = (seva: typeof SEVA_OPTIONS[0]) => {
    setSelectedSeva(seva.label)
    setAmount(String(seva.amount))
    setCustomAmount("")
    setStep("form")
  }

  const selectQuickAmount = (amt: number) => {
    setAmount(String(amt))
    setCustomAmount("")
  }

  const handleCustomAmount = (val: string) => {
    const clean = val.replace(/\D/g, "")
    setCustomAmount(clean)
    setAmount(clean)
  }

  async function handleSubmit(e: React.FormEvent) {
    e.preventDefault()
    setErrorMsg("")

    const numAmount = Number(amount)
    if (!numAmount || numAmount < 1 || numAmount > 100000) {
      setErrorMsg("₹1 से ₹1,00,000 के बीच राशि दर्ज करें")
      return
    }
    if (!name.trim()) { setErrorMsg("नाम दर्ज करें"); return }
    const cleanPhone = phone.replace(/\D/g, "")
    if (cleanPhone.length < 10) { setErrorMsg("सही फ़ोन नंबर दर्ज करें"); return }
    if (!email.includes("@")) { setErrorMsg("सही ईमेल दर्ज करें"); return }

    setStep("paying")

    try {
      const res = await fetch(`${API_BASE}/donations/create-order`, {
        method: "POST",
        headers: { "Content-Type": "application/json", "X-Api-Key": MANDIR_API_KEY },
        body: JSON.stringify({
          amount: numAmount,
          name: name.trim(),
          phone: cleanPhone,
          email: email.trim(),
          note: selectedSeva || "नित्य समर्पण",
          returnUrl: window.location.origin + "/donation",
        }),
      })
      const data = await res.json()

      if (!data.success) {
        setErrorMsg(data.message || "ऑर्डर बनाने में त्रुटि हुई")
        setStep("form")
        return
      }

      setOrderId(data.order_id)

      const cashfree = await load({ mode: data.cf_env === "production" ? "production" : "sandbox" })
      if (!cashfree) {
        setErrorMsg("पेमेंट गेटवे लोड नहीं हो सका।")
        setStep("form")
        return
      }

      const checkoutResult = await cashfree.checkout({
        paymentSessionId: data.payment_session_id,
        redirectTarget: "_modal",
      })

      if (checkoutResult.error) {
        setErrorMsg(checkoutResult.error.message || "भुगतान में त्रुटि हुई।")
        setStep("form")
        return
      }

      if (checkoutResult.paymentDetails) {
        await pollStatus(data.order_id)
      }
    } catch {
      setErrorMsg("कुछ गलत हो गया। कृपया पुनः प्रयास करें।")
      setStep("form")
    }
  }

  async function pollStatus(oid: string) {
    for (let i = 0; i < 10; i++) {
      try {
        const res = await fetch(`${API_BASE}/donations/check/${oid}`, {
          headers: { "X-Api-Key": MANDIR_API_KEY },
        })
        const data = await res.json()
        if (data.success && data.data) {
          if (data.data.status === "PAID") { setStep("success"); return }
          if (["FAILED", "DROPPED"].includes(data.data.status)) { setStep("failed"); return }
        }
      } catch {}
      await new Promise((r) => setTimeout(r, i < 3 ? 2000 : 5000))
    }
    setStep("failed")
  }

  return (
    <>
      {/* Trigger button */}
      {renderTrigger ? renderTrigger(() => setOpen(true)) : (
        <button
          onClick={() => setOpen(true)}
          className="group mt-5 inline-flex items-center gap-2.5 rounded-full bg-gradient-to-r from-[#8F0000] via-[#B30000] to-[#D95500] px-6 py-3 text-sm font-bold text-white shadow-[0_4px_16px_-4px_rgba(143,0,0,0.5)] transition hover:-translate-y-0.5 hover:shadow-[0_8px_24px_-4px_rgba(143,0,0,0.6)] sm:text-base"
        >
          <Heart size={18} className="fill-[#FFD700] text-[#FFD700] transition-transform group-hover:scale-110" />
          नित्य समर्पण
          <ChevronRight size={16} className="text-[#FFE9B8]" />
        </button>
      )}

      {/* Modal */}
      {open && (
        <>
          <div className="fixed inset-0 z-50 bg-black/50 backdrop-blur-sm" onClick={close} />
          <div className="fixed inset-0 z-50 flex items-center justify-center p-4">
            <div className="relative w-full max-w-md overflow-hidden rounded-2xl bg-[#FFF8EE] shadow-2xl">
              {/* Header */}
              <div className="bg-gradient-to-r from-[#8F0000] via-[#B30000] to-[#D95500] px-5 py-4 text-center">
                <p className="text-xs tracking-widest text-[#FFE27A]">॥ श्री त्रिपुरासुन्दरी नमः ॥</p>
                <h2 className="mt-1 font-display text-xl text-white">नित्य समर्पण</h2>
                <p className="mt-0.5 text-xs text-[#FFE9B8]">माताजी की सेवा में अपना योगदान दें</p>
                <button onClick={close} className="absolute right-3 top-3 rounded-full p-1.5 text-[#FFE9B8] hover:bg-white/20">
                  <X size={18} />
                </button>
              </div>

              <div className="max-h-[70vh] overflow-y-auto">
                {/* ── SEVA OPTIONS ── */}
                {step === "options" && (
                  <div className="p-5 space-y-4">
                    <p className="text-center text-sm font-medium text-[#5A4636]">सेवा चुनें</p>
                    <div className="grid grid-cols-2 gap-3">
                      {SEVA_OPTIONS.map((seva) => (
                        <button
                          key={seva.label}
                          onClick={() => selectSeva(seva)}
                          className="flex flex-col items-center gap-2 rounded-xl border border-[#C8941A]/25 bg-white p-4 shadow-sm transition hover:-translate-y-0.5 hover:border-[#B30000]/40 hover:shadow-md"
                        >
                          <span className="text-2xl">{seva.icon}</span>
                          <span className="text-xs font-semibold text-[#3A2A1A] leading-tight text-center">{seva.label}</span>
                          <span className="rounded-full bg-[#FFF3DC] px-3 py-0.5 text-xs font-bold text-[#8F0000]">₹{seva.amount}</span>
                        </button>
                      ))}
                    </div>

                    <div className="relative flex items-center gap-3 py-2">
                      <div className="h-px flex-1 bg-[#C8941A]/20" />
                      <span className="text-xs text-[#5A4636]/50">या राशि चुनें</span>
                      <div className="h-px flex-1 bg-[#C8941A]/20" />
                    </div>

                    <div className="flex flex-wrap justify-center gap-2">
                      {QUICK_AMOUNTS.map((amt) => (
                        <button
                          key={amt}
                          onClick={() => { setAmount(String(amt)); setSelectedSeva(""); setStep("form") }}
                          className="rounded-full border border-[#C8941A]/30 bg-white px-4 py-2 text-sm font-bold text-[#8F0000] transition hover:bg-[#FFF3DC] hover:border-[#B30000]/40"
                        >
                          ₹{amt}
                        </button>
                      ))}
                    </div>

                    <div className="flex items-center gap-2">
                      <span className="text-sm font-bold text-[#8F0000]">₹</span>
                      <input
                        type="text"
                        inputMode="numeric"
                        placeholder="अन्य राशि"
                        value={customAmount}
                        onChange={(e) => handleCustomAmount(e.target.value)}
                        className="flex-1 rounded-lg border border-[#C8941A]/30 bg-white px-3 py-2.5 text-sm text-[#3A2A1A] placeholder:text-[#5A4636]/40 focus:border-[#B30000] focus:outline-none focus:ring-1 focus:ring-[#B30000]"
                      />
                      {customAmount && Number(customAmount) >= 1 && (
                        <button
                          onClick={() => { setSelectedSeva(""); setStep("form") }}
                          className="rounded-full bg-gradient-to-b from-[#B30000] to-[#8F0000] px-4 py-2.5 text-sm font-bold text-white shadow"
                        >
                          आगे
                        </button>
                      )}
                    </div>
                  </div>
                )}

                {/* ── FORM ── */}
                {(step === "form" || step === "paying") && (
                  <form onSubmit={handleSubmit} className="space-y-4 p-5">
                    {/* Selected seva + amount */}
                    <div className="rounded-xl border border-[#C8941A]/20 bg-white p-4 text-center">
                      {selectedSeva && <p className="text-sm font-semibold text-[#5A4636]">{selectedSeva}</p>}
                      <div className="flex items-center justify-center gap-2 mt-1">
                        <span className="text-2xl font-bold text-[#8F0000]">₹{Number(amount).toLocaleString("en-IN")}</span>
                        <button
                          type="button"
                          onClick={() => setStep("options")}
                          className="text-xs text-[#B30000] underline underline-offset-2 hover:text-[#8F0000]"
                        >
                          बदलें
                        </button>
                      </div>

                      {/* Quick amount change chips */}
                      <div className="mt-3 flex flex-wrap justify-center gap-1.5">
                        {QUICK_AMOUNTS.map((amt) => (
                          <button
                            key={amt}
                            type="button"
                            onClick={() => selectQuickAmount(amt)}
                            className={`rounded-full px-3 py-1 text-xs font-semibold transition ${
                              Number(amount) === amt
                                ? "bg-[#8F0000] text-white"
                                : "border border-[#C8941A]/30 bg-[#FFF8EE] text-[#8F0000] hover:bg-[#FFF3DC]"
                            }`}
                          >
                            ₹{amt}
                          </button>
                        ))}
                      </div>
                    </div>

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
                        <><Loader2 size={18} className="animate-spin" /> भुगतान हो रहा है...</>
                      ) : (
                        <>₹{Number(amount).toLocaleString("en-IN")} समर्पित करें</>
                      )}
                    </button>
                  </form>
                )}

                {/* ── SUCCESS ── */}
                {step === "success" && (
                  <div className="flex flex-col items-center gap-4 p-8 text-center">
                    <div className="flex h-20 w-20 items-center justify-center rounded-full bg-green-50">
                      <CheckCircle2 size={48} className="text-green-600" />
                    </div>
                    <h3 className="text-xl font-bold text-[#3A2A1A]">समर्पण सफल!</h3>
                    <p className="text-sm text-[#5A4636]">
                      माँ त्रिपुरा सुंदरी की कृपा आप पर सदा बनी रहे। रसीद आपके ईमेल पर भेज दी गई है।
                    </p>
                    {orderId && (
                      <p className="rounded-lg bg-[#FFE9B8] px-4 py-2 text-sm font-semibold text-[#8F0000]">
                        Order ID: {orderId}
                      </p>
                    )}
                    <button
                      onClick={close}
                      className="mt-2 rounded-full bg-gradient-to-b from-[#B30000] to-[#8F0000] px-8 py-3 font-semibold text-white shadow transition hover:-translate-y-0.5"
                    >
                      बंद करें
                    </button>
                  </div>
                )}

                {/* ── FAILED ── */}
                {step === "failed" && (
                  <div className="flex flex-col items-center gap-4 p-8 text-center">
                    <div className="flex h-20 w-20 items-center justify-center rounded-full bg-red-50">
                      <XCircle size={48} className="text-red-500" />
                    </div>
                    <h3 className="text-xl font-bold text-[#3A2A1A]">भुगतान असफल</h3>
                    <p className="text-sm text-[#5A4636]">भुगतान में कोई त्रुटि हुई। कृपया पुनः प्रयास करें।</p>
                    <button
                      onClick={() => setStep("form")}
                      className="mt-2 rounded-full bg-gradient-to-b from-[#B30000] to-[#8F0000] px-8 py-3 font-semibold text-white shadow transition hover:-translate-y-0.5"
                    >
                      पुनः प्रयास करें
                    </button>
                  </div>
                )}
              </div>
            </div>
          </div>
        </>
      )}
    </>
  )
}
