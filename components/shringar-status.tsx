"use client"

import { useState } from "react"
import { Search, Loader2, CheckCircle2, Clock, XCircle, AlertCircle, Printer, ChevronDown, ChevronUp } from "lucide-react"

const API_BASE = process.env.NEXT_PUBLIC_API_URL || "https://backend.shreetripurasundari.com"
const MANDIR_API_KEY = process.env.NEXT_PUBLIC_MANDIR_API_KEY || ""

const MONTHS = ["जनवरी", "फ़रवरी", "मार्च", "अप्रैल", "मई", "जून", "जुलाई", "अगस्त", "सितंबर", "अक्टूबर", "नवंबर", "दिसंबर"]
const WEEKDAYS_LONG = ["रविवार", "सोमवार", "मंगलवार", "बुधवार", "गुरुवार", "शुक्रवार", "शनिवार"]

const SLOT_LABELS: Record<string, string> = { pratah: "प्रातः दर्शन श्रृंगार", madhyantar: "मध्यान्तर श्रृंगार" }
const SOURCE_LABELS: Record<string, string> = { website: "वेबसाइट", admin: "मंदिर", counter: "सेवा काउंटर" }
const PAYMENT_LABELS: Record<string, string> = { CASH: "नक़द", UPI: "UPI", POS: "POS (कार्ड)", POS_CARD: "POS (कार्ड)", CHEQUE: "चेक", DD: "डिमांड ड्राफ्ट", OTHER: "अन्य" }

const STATUS_MAP: Record<string, { label: string; icon: typeof CheckCircle2; color: string; bg: string }> = {
  confirmed: { label: "पुष्ट", icon: CheckCircle2, color: "text-green-700", bg: "bg-green-50 border-green-200" },
  pending: { label: "प्रतीक्षा में", icon: Clock, color: "text-amber-700", bg: "bg-amber-50 border-amber-200" },
  cancelled: { label: "रद्द", icon: XCircle, color: "text-red-600", bg: "bg-red-50 border-red-200" },
}

const PAYMENT_MAP: Record<string, { label: string; color: string }> = {
  PAID: { label: "भुगतान सफल ✓", color: "text-green-700 bg-green-100" },
  PENDING: { label: "भुगतान बाकी", color: "text-amber-700 bg-amber-100" },
  FAILED: { label: "भुगतान असफल", color: "text-red-600 bg-red-100" },
  DROPPED: { label: "भुगतान छोड़ा", color: "text-gray-600 bg-gray-100" },
}

type BookingResult = {
  id: string
  date: string
  slot: string | null
  name: string
  status: string
  source: string
  amount: number | null
  paymentStatus: string | null
  paymentMethod: string | null
  paidAt: string | null
  orderId: string | null
  createdAt: string
}

function longLabel(s: string) {
  const [y, m, d] = s.split("-").map(Number)
  const wd = new Date(Date.UTC(y, m - 1, d)).getUTCDay()
  return `${d} ${MONTHS[m - 1]} ${y} (${WEEKDAYS_LONG[wd]})`
}

function receiptNo(orderId: string | null) {
  if (!orderId) return ""
  return orderId.replace("shringar_", "SHR-").split("_")[0] + orderId.slice(-6).toUpperCase()
}

function printReceipt(b: BookingResult) {
  const w = window.open("", "_blank", "width=420,height=550")
  if (!w) return
  w.document.write(`<!DOCTYPE html><html><head><title>रसीद</title>
    <style>
      body { font-family: sans-serif; margin: 20px; font-size: 14px; color: #333; }
      .header { text-align: center; margin-bottom: 16px; }
      .header h2 { margin: 4px 0; font-size: 18px; color: #8F0000; }
      .divider { border-top: 1px dashed #C8941A; margin: 12px 0; }
      .row { display: flex; justify-content: space-between; padding: 5px 0; }
      .label { color: #8A7660; } .value { font-weight: 600; }
      .amount { font-size: 22px; color: #8F0000; text-align: center; padding: 12px; background: #FFF9E8; border: 1px solid #E0A100; border-radius: 8px; margin: 12px 0; }
      .paid { color: #15803d; font-weight: bold; } .pending { color: #b45309; font-weight: bold; }
      .footer { text-align: center; font-size: 11px; color: #8A7660; margin-top: 20px; }
      .sig { display: flex; justify-content: space-between; margin-top: 40px; }
      .sig span { text-align: center; border-top: 1px solid #ccc; padding-top: 4px; font-size: 11px; min-width: 90px; }
    </style>
  </head><body>
    <div class="header">
      <p style="color:#B30000;font-size:12px;">॥ श्री त्रिपुरासुन्दरी नमः ॥</p>
      <h2>श्री त्रिपुरासुन्दरी मंदिर</h2>
      <p style="font-size:12px;color:#8A7660;">व्यवस्थापक मण्डल, बांसवाड़ा (राज.)</p>
      <div class="divider"></div>
      <p style="font-weight:600;color:#8F0000;">श्रृंगार बुकिंग रसीद</p>
    </div>
    <div class="row"><span class="label">तिथि:</span><span class="value">${longLabel(b.date)}</span></div>
    <div class="row"><span class="label">स्लॉट:</span><span class="value">${b.slot ? SLOT_LABELS[b.slot] || b.slot : "—"}</span></div>
    <div class="row"><span class="label">नाम:</span><span class="value">${b.name}</span></div>
    <div class="divider"></div>
    ${b.amount ? `<div class="amount">₹${Number(b.amount).toLocaleString("en-IN")}</div>` : ""}
    <div class="row"><span class="label">स्थिति:</span><span class="value">${STATUS_MAP[b.status]?.label || b.status}</span></div>
    ${b.paymentStatus ? `<div class="row"><span class="label">भुगतान:</span><span class="${b.paymentStatus === "PAID" ? "paid" : "pending"}">${PAYMENT_MAP[b.paymentStatus]?.label || b.paymentStatus}</span></div>` : ""}
    ${b.paymentMethod ? `<div class="row"><span class="label">माध्यम:</span><span class="value">${PAYMENT_LABELS[b.paymentMethod] || b.paymentMethod}</span></div>` : ""}
    ${b.orderId ? `<div class="row"><span class="label">रसीद नं:</span><span class="value">${receiptNo(b.orderId)}</span></div>` : ""}
    ${b.paidAt ? `<div class="row"><span class="label">भुगतान तिथि:</span><span class="value">${new Date(b.paidAt).toLocaleString("hi-IN")}</span></div>` : ""}
    <div class="divider"></div>
    <div class="row"><span class="label">स्रोत:</span><span class="value">${SOURCE_LABELS[b.source] || b.source}</span></div>
    <div class="row"><span class="label">बुकिंग तिथि:</span><span class="value">${new Date(b.createdAt).toLocaleString("hi-IN")}</span></div>
    <div class="sig"><span>बनाया</span><span>सत्यापनकर्ता</span><span>स्वीकृतकर्ता</span></div>
    <div class="footer"><p>यह कंप्यूटर जनित रसीद है</p></div>
  </body></html>`)
  w.document.close()
  w.focus()
  setTimeout(() => w.print(), 300)
}

export default function ShringarStatus() {
  const [phone, setPhone] = useState("")
  const [loading, setLoading] = useState(false)
  const [error, setError] = useState("")
  const [bookings, setBookings] = useState<BookingResult[] | null>(null)
  const [expandedId, setExpandedId] = useState<string | null>(null)

  const search = async (e: React.FormEvent) => {
    e.preventDefault()
    setError("")
    setBookings(null)
    const digits = phone.replace(/\D/g, "")
    if (digits.length !== 10) {
      setError("कृपया सही 10 अंकों का मोबाइल नंबर दर्ज करें")
      return
    }
    setLoading(true)
    try {
      const res = await fetch(`${API_BASE}/shringar/lookup?phone=${digits}`, {
        headers: { "X-Api-Key": MANDIR_API_KEY },
      })
      const json = await res.json()
      if (!res.ok || !json.success) {
        setError(json.message || "कुछ गड़बड़ हुई")
        return
      }
      setBookings(json.data)
      if (json.data.length > 0) setExpandedId(json.data[0].id)
    } catch {
      setError("सर्वर से जुड़ने में त्रुटि हुई। कृपया पुनः प्रयास करें।")
    } finally {
      setLoading(false)
    }
  }

  return (
    <div className="mx-auto max-w-2xl">
      <div className="temple-card overflow-hidden">
        <div className="bg-gradient-to-r from-[#8F0000] via-[#B30000] to-[#D95500] px-5 py-3.5 text-center">
          <h3 className="font-display text-lg text-[#FFE27A]">बुकिंग स्थिति और रसीद</h3>
          <p className="mt-0.5 text-xs text-white/80">अपने मोबाइल नंबर से बुकिंग की स्थिति देखें</p>
        </div>

        <div className="p-5 sm:p-6">
          <form onSubmit={search} className="flex gap-2">
            <div className="relative flex-1">
              <Search size={16} className="pointer-events-none absolute left-3 top-3 text-[#8A7660]" />
              <input
                type="tel"
                inputMode="numeric"
                maxLength={10}
                placeholder="10 अंकों का मोबाइल नंबर"
                value={phone}
                onChange={(e) => setPhone(e.target.value.replace(/\D/g, ""))}
                className="w-full rounded-lg border border-[#C8941A]/50 bg-white py-2.5 pl-9 pr-3 outline-none focus:ring-2 focus:ring-[#FF6B00]"
              />
            </div>
            <button
              type="submit"
              disabled={loading}
              className="shrink-0 rounded-lg bg-gradient-to-b from-[#B30000] to-[#8F0000] px-5 py-2.5 font-semibold text-white shadow transition hover:brightness-110 disabled:opacity-60"
            >
              {loading ? <Loader2 size={18} className="animate-spin" /> : "खोजें"}
            </button>
          </form>

          {error && (
            <p className="mt-3 rounded-lg bg-red-50 px-3 py-2 text-sm text-red-700">
              <AlertCircle size={14} className="mr-1 inline" />{error}
            </p>
          )}

          {bookings !== null && bookings.length === 0 && (
            <p className="mt-6 text-center text-sm text-[#8A7660]">
              इस मोबाइल नंबर से कोई बुकिंग नहीं मिली।
            </p>
          )}

          {bookings && bookings.length > 0 && (
            <div className="mt-5 space-y-3">
              <p className="text-sm font-medium text-[#5A4636]">{bookings.length} बुकिंग मिली:</p>
              {bookings.map((b) => {
                const st = STATUS_MAP[b.status] || STATUS_MAP.pending
                const ps = b.paymentStatus ? PAYMENT_MAP[b.paymentStatus] : null
                const StIcon = st.icon
                const isExpanded = expandedId === b.id

                return (
                  <div key={b.id} className={`overflow-hidden rounded-xl border ${st.bg} transition`}>
                    {/* Summary row */}
                    <button
                      type="button"
                      onClick={() => setExpandedId(isExpanded ? null : b.id)}
                      className="flex w-full items-center gap-3 p-4 text-left"
                    >
                      <StIcon size={22} className={`shrink-0 ${st.color}`} />
                      <div className="min-w-0 flex-1">
                        <p className="font-display text-[#8F0000]">{longLabel(b.date)}</p>
                        <p className="text-xs text-[#5A4636]">
                          {b.slot ? SLOT_LABELS[b.slot] || b.slot : "—"} · {b.name}
                        </p>
                      </div>
                      <div className="shrink-0 text-right">
                        {ps && (
                          <span className={`inline-block rounded-full px-2 py-0.5 text-xs font-bold ${ps.color}`}>
                            {ps.label}
                          </span>
                        )}
                        <p className={`mt-0.5 text-xs font-semibold ${st.color}`}>{st.label}</p>
                      </div>
                      {isExpanded ? <ChevronUp size={16} className="shrink-0 text-[#8A7660]" /> : <ChevronDown size={16} className="shrink-0 text-[#8A7660]" />}
                    </button>

                    {/* Expanded detail */}
                    {isExpanded && (
                      <div className="border-t border-[#E0A100]/30 bg-white/70 p-4">
                        <div className="space-y-2 text-sm">
                          {b.amount && (
                            <div className="flex justify-between border-b border-[#E0A100]/20 pb-1.5">
                              <span className="text-[#8A7660]">राशि</span>
                              <span className="font-bold text-[#8F0000]">₹{Number(b.amount).toLocaleString("en-IN")}</span>
                            </div>
                          )}
                          {b.paymentMethod && (
                            <div className="flex justify-between border-b border-[#E0A100]/20 pb-1.5">
                              <span className="text-[#8A7660]">भुगतान माध्यम</span>
                              <span className="font-semibold text-[#3A2A1A]">{PAYMENT_LABELS[b.paymentMethod] || b.paymentMethod}</span>
                            </div>
                          )}
                          {b.orderId && (
                            <div className="flex justify-between border-b border-[#E0A100]/20 pb-1.5">
                              <span className="text-[#8A7660]">रसीद संख्या</span>
                              <span className="font-semibold text-[#3A2A1A]">{receiptNo(b.orderId)}</span>
                            </div>
                          )}
                          {b.paidAt && (
                            <div className="flex justify-between border-b border-[#E0A100]/20 pb-1.5">
                              <span className="text-[#8A7660]">भुगतान तिथि</span>
                              <span className="font-semibold text-[#3A2A1A]">{new Date(b.paidAt).toLocaleString("hi-IN")}</span>
                            </div>
                          )}
                          <div className="flex justify-between border-b border-[#E0A100]/20 pb-1.5">
                            <span className="text-[#8A7660]">स्रोत</span>
                            <span className="font-semibold text-[#3A2A1A]">{SOURCE_LABELS[b.source] || b.source}</span>
                          </div>
                          <div className="flex justify-between">
                            <span className="text-[#8A7660]">बुकिंग तिथि</span>
                            <span className="font-semibold text-[#3A2A1A]">{new Date(b.createdAt).toLocaleString("hi-IN")}</span>
                          </div>
                        </div>

                        {b.paymentStatus === "PAID" && (
                          <button
                            type="button"
                            onClick={() => printReceipt(b)}
                            className="mt-4 flex w-full items-center justify-center gap-2 rounded-lg bg-gradient-to-b from-[#B30000] to-[#8F0000] py-2.5 text-sm font-semibold text-white shadow transition hover:brightness-110"
                          >
                            <Printer size={16} />
                            रसीद प्रिंट करें
                          </button>
                        )}
                      </div>
                    )}
                  </div>
                )
              })}
            </div>
          )}
        </div>
      </div>
    </div>
  )
}
