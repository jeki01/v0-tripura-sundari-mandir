"use client"

import { useState } from "react"
import { Search, Loader2, Receipt, Phone, Hash, CheckCircle2, XCircle, Clock, ArrowLeft, Copy, Check } from "lucide-react"

type SearchMode = "phone" | "orderId"

interface DonationResult {
  orderId: string
  amount: number
  status: string
  customerName: string
  customerPhone: string
  paymentMethod: string | null
  createdAt: string
  paidAt: string | null
}

const STATUS_MAP: Record<string, { label: string; color: string; icon: typeof CheckCircle2 }> = {
  PAID: { label: "सफल", color: "text-green-600 bg-green-50", icon: CheckCircle2 },
  PENDING: { label: "लंबित", color: "text-yellow-600 bg-yellow-50", icon: Clock },
  FAILED: { label: "असफल", color: "text-red-600 bg-red-50", icon: XCircle },
  CANCELLED: { label: "रद्द", color: "text-gray-600 bg-gray-50", icon: XCircle },
  EXPIRED: { label: "समाप्त", color: "text-gray-600 bg-gray-50", icon: Clock },
  REFUNDED: { label: "वापसी", color: "text-blue-600 bg-blue-50", icon: ArrowLeft },
  DROPPED: { label: "छोड़ा गया", color: "text-orange-600 bg-orange-50", icon: XCircle },
}

export default function DonationSearch() {
  const [mode, setMode] = useState<SearchMode>("phone")
  const [query, setQuery] = useState("")
  const [loading, setLoading] = useState(false)
  const [results, setResults] = useState<DonationResult[] | null>(null)
  const [error, setError] = useState("")
  const [copiedId, setCopiedId] = useState<string | null>(null)

  const copyToClipboard = (text: string) => {
    navigator.clipboard.writeText(text).then(() => {
      setCopiedId(text)
      setTimeout(() => setCopiedId(null), 2000)
    })
  }

  const handleSearch = async (e: React.FormEvent) => {
    e.preventDefault()
    const trimmed = query.trim()
    if (!trimmed) return

    setLoading(true)
    setError("")
    setResults(null)

    try {
      const param = mode === "phone" ? `phone=${trimmed.replace(/\D/g, "")}` : `orderId=${trimmed}`
      const res = await fetch(`/api/donation/search?${param}`)
      const data = await res.json()

      if (!data.success) {
        setError(data.message || "खोजने में त्रुटि हुई")
      } else if (!data.data || data.data.length === 0) {
        setError("कोई दान रिकॉर्ड नहीं मिला")
      } else {
        setResults(data.data)
      }
    } catch {
      setError("सर्वर से संपर्क नहीं हो पाया")
    } finally {
      setLoading(false)
    }
  }

  const getReceiptNo = (orderId: string) => {
    return orderId.replace("donation_", "RCP-").split("_")[0] + orderId.slice(-6).toUpperCase()
  }

  return (
    <div className="space-y-4">
      {/* Search mode tabs */}
      <div className="flex gap-2">
        <button
          type="button"
          onClick={() => { setMode("phone"); setQuery(""); setResults(null); setError("") }}
          className={`flex items-center gap-1.5 rounded-full px-4 py-2 text-sm font-medium transition ${
            mode === "phone"
              ? "bg-[#8F0000] text-white"
              : "bg-[#FFF4E6] text-[#8F0000] hover:bg-[#FFE9C8]"
          }`}
        >
          <Phone size={14} />
          मोबाइल नंबर
        </button>
        <button
          type="button"
          onClick={() => { setMode("orderId"); setQuery(""); setResults(null); setError("") }}
          className={`flex items-center gap-1.5 rounded-full px-4 py-2 text-sm font-medium transition ${
            mode === "orderId"
              ? "bg-[#8F0000] text-white"
              : "bg-[#FFF4E6] text-[#8F0000] hover:bg-[#FFE9C8]"
          }`}
        >
          <Hash size={14} />
          संदर्भ / Order ID
        </button>
      </div>

      {/* Search form */}
      <form onSubmit={handleSearch} className="flex gap-2">
        <div className="relative flex-1">
          <input
            type={mode === "phone" ? "tel" : "text"}
            value={query}
            onChange={(e) => setQuery(e.target.value)}
            placeholder={mode === "phone" ? "मोबाइल नंबर दर्ज करें" : "Order ID या RCP संख्या दर्ज करें"}
            className="h-11 w-full rounded-lg border-2 border-[#C8941A]/60 bg-white px-3 pr-10 text-[#2F2218] outline-none placeholder:text-[#9A7B5A] focus:border-[#B30000]"
          />
          <Search size={16} className="absolute right-3 top-1/2 -translate-y-1/2 text-[#9A7B5A]" />
        </div>
        <button
          type="submit"
          disabled={loading || !query.trim()}
          className="flex h-11 items-center gap-2 rounded-lg bg-[#8F0000] px-5 font-medium text-white transition hover:bg-[#6B0000] disabled:opacity-50"
        >
          {loading ? <Loader2 size={16} className="animate-spin" /> : <Search size={16} />}
          खोजें
        </button>
      </form>

      {/* Error */}
      {error && (
        <div className="rounded-lg bg-red-50 px-4 py-3 text-center text-sm text-red-700">
          {error}
        </div>
      )}

      {/* Results */}
      {results && results.length > 0 && (
        <div className="space-y-3">
          <p className="text-sm text-[#5A4636]">{results.length} रिकॉर्ड मिले</p>
          {results.map((d) => {
            const statusInfo = STATUS_MAP[d.status] || STATUS_MAP.PENDING
            const StatusIcon = statusInfo.icon
            const receiptNo = getReceiptNo(d.orderId)
            const dateStr = new Date(d.createdAt).toLocaleDateString("hi-IN", {
              year: "numeric",
              month: "short",
              day: "numeric",
              hour: "2-digit",
              minute: "2-digit",
            })

            return (
              <div key={d.orderId} className="rounded-xl border border-[#C8941A]/30 bg-white p-4">
                {/* Top: receipt no + status */}
                <div className="mb-3 flex items-center justify-between">
                  <div className="flex items-center gap-2">
                    <Receipt size={15} className="text-[#8F0000]" />
                    <span className="font-mono text-sm font-bold text-[#2F2218]">{receiptNo}</span>
                    <button type="button" onClick={() => copyToClipboard(receiptNo)} className="rounded p-0.5 text-[#8F0000] hover:bg-[#FFF4E6] active:scale-90 transition-all">
                      {copiedId === receiptNo ? <Check size={13} className="text-green-600" /> : <Copy size={13} />}
                    </button>
                  </div>
                  <span className={`inline-flex items-center gap-1 rounded-full px-2.5 py-1 text-xs font-semibold ${statusInfo.color}`}>
                    <StatusIcon size={13} />
                    {statusInfo.label}
                  </span>
                </div>

                {/* Amount */}
                <div className="mb-3 text-center">
                  <span className="text-2xl font-bold text-[#8F0000]">₹{d.amount.toLocaleString("en-IN")}</span>
                </div>

                {/* Details */}
                <div className="space-y-1.5 text-sm">
                  <div className="flex justify-between">
                    <span className="text-[#9A7B5A]">दानकर्ता</span>
                    <span className="font-semibold text-[#2F2218]">{d.customerName}</span>
                  </div>
                  <div className="flex justify-between">
                    <span className="text-[#9A7B5A]">दिनांक</span>
                    <span className="font-semibold text-[#2F2218]">{dateStr}</span>
                  </div>
                  {d.paymentMethod && (
                    <div className="flex justify-between">
                      <span className="text-[#9A7B5A]">भुगतान माध्यम</span>
                      <span className="font-semibold text-[#2F2218]">{d.paymentMethod}</span>
                    </div>
                  )}
                  <div className="flex items-center justify-between">
                    <span className="text-[#9A7B5A]">Order ID</span>
                    <div className="flex items-center gap-1">
                      <span className="break-all font-mono text-xs font-semibold text-[#2F2218]">{d.orderId}</span>
                      <button type="button" onClick={() => copyToClipboard(d.orderId)} className="shrink-0 rounded p-0.5 text-[#8F0000] hover:bg-[#FFF4E6] active:scale-90 transition-all">
                        {copiedId === d.orderId ? <Check size={13} className="text-green-600" /> : <Copy size={13} />}
                      </button>
                    </div>
                  </div>
                </div>
              </div>
            )
          })}
        </div>
      )}
    </div>
  )
}
