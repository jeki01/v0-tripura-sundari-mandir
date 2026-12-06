"use client"

import { useEffect, useRef, useState } from "react"
import { CreditCard, CheckCircle2, XCircle, Loader2, Receipt, Download, Copy, Check } from "lucide-react"
import { load } from "@cashfreepayments/cashfree-js"
import html2canvas from "html2canvas-pro"
import { jsPDF } from "jspdf"

const QUICK_AMOUNTS = [101, 251, 501, 1100, 2100, 5100]
const API_BASE = process.env.NEXT_PUBLIC_API_URL || "https://backend.shreetripurasundari.com"
const MANDIR_API_KEY = process.env.NEXT_PUBLIC_MANDIR_API_KEY || ""

type Status = "idle" | "loading" | "success" | "failed" | "pending"

interface ReceiptData {
  order_id: string
  order_amount: number
  customer_name: string
  customer_email: string
  customer_phone: string
  payment_method: string
  created_at: string
}

export default function DonationForm() {
  const [amount, setAmount] = useState("")
  const [name, setName] = useState("")
  const [phone, setPhone] = useState("")
  const [email, setEmail] = useState("")
  const [status, setStatus] = useState<Status>("idle")
  const [errorMsg, setErrorMsg] = useState("")
  const [receipt, setReceipt] = useState<ReceiptData | null>(null)
  const [downloading, setDownloading] = useState(false)
  const [copiedField, setCopiedField] = useState<string | null>(null)
  const formRef = useRef<HTMLFormElement>(null)
  const receiptRef = useRef<HTMLDivElement>(null)

  const copyToClipboard = (text: string, field: string) => {
    navigator.clipboard.writeText(text).then(() => {
      setCopiedField(field)
      setTimeout(() => setCopiedField(null), 2000)
    })
  }

  useEffect(() => {
    const params = new URLSearchParams(window.location.search)
    const orderId = params.get("order_id")
    if (orderId) {
      checkPaymentStatus(orderId)
      window.history.replaceState({}, "", window.location.pathname)
    }
  }, [])

  async function checkPaymentStatus(orderId: string, retries = 10) {
    setStatus("pending")
    for (let i = 0; i < retries; i++) {
      try {
        const res = await fetch(`${API_BASE}/donations/check/${orderId}`, {
          headers: { "X-Api-Key": MANDIR_API_KEY },
        })
        const data = await res.json()

        if (data.success && data.data) {
          const d = data.data
          const receiptData: ReceiptData = {
            order_id: d.orderId,
            order_amount: d.amount,
            customer_name: d.customerName,
            customer_email: d.customerEmail,
            customer_phone: d.customerPhone,
            payment_method: d.paymentMethod || "",
            created_at: d.paidAt || d.createdAt,
          }
          setReceipt(receiptData)

          if (d.status === "PAID") {
            setStatus("success")
            return
          }

          if (["FAILED", "DROPPED", "REFUNDED"].includes(d.status)) {
            setStatus("failed")
            return
          }
        }

        if (i < retries - 1) {
          await new Promise((r) => setTimeout(r, i < 3 ? 2000 : 5000))
        }
      } catch {
        if (i === retries - 1) { setStatus("failed"); return }
        await new Promise((r) => setTimeout(r, 3000))
      }
    }
    setStatus("failed")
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

    setStatus("loading")

    try {
      const res = await fetch(`${API_BASE}/donations/create-order`, {
        method: "POST",
        headers: { "Content-Type": "application/json", "X-Api-Key": MANDIR_API_KEY },
        body: JSON.stringify({
          amount: numAmount,
          name: name.trim(),
          phone: cleanPhone,
          email: email.trim(),
          returnUrl: window.location.origin + "/donation",
        }),
      })
      const data = await res.json()

      if (!data.success) {
        setErrorMsg(data.message || "ऑर्डर बनाने में त्रुटि हुई")
        setStatus("idle")
        return
      }

      const cashfree = await load({ mode: data.cf_env === "production" ? "production" : "sandbox" })
      if (!cashfree) {
        setErrorMsg("पेमेंट गेटवे लोड नहीं हो सका। कृपया पुनः प्रयास करें।")
        setStatus("idle")
        return
      }

      const checkoutResult = await cashfree.checkout({
        paymentSessionId: data.payment_session_id,
        redirectTarget: "_modal",
        returnUrl: window.location.origin + `/donation?order_id=${data.order_id}`,
      })

      if (checkoutResult.error) {
        console.error("Cashfree checkout error:", checkoutResult.error)
        setErrorMsg(checkoutResult.error.message || "भुगतान में त्रुटि हुई। कृपया पुनः प्रयास करें।")
        setStatus("idle")
        return
      }

      if (checkoutResult.paymentDetails) {
        checkPaymentStatus(data.order_id)
      }
    } catch (err) {
      console.error("Donation form error:", err)
      setErrorMsg("कुछ गलत हो गया। कृपया पुनः प्रयास करें।")
      setStatus("idle")
    }
  }

  async function downloadReceipt() {
    if (!receipt) return
    setDownloading(true)
    try {
      const receiptNo = "TSM-" + new Date().getFullYear() + "-" + receipt.order_id.slice(-6).toUpperCase()
      const dateStr = receipt.created_at
        ? new Date(receipt.created_at).toLocaleDateString("hi-IN", { year: "numeric", month: "long", day: "numeric" })
        : new Date().toLocaleDateString("hi-IN", { year: "numeric", month: "long", day: "numeric" })

      const container = document.createElement("div")
      container.style.cssText = "position:fixed;left:-9999px;top:0;width:800px;background:#fff;padding:40px;font-family:sans-serif;"
      container.innerHTML = `
        <div style="padding:30px;">
          <div style="height:4px;background:linear-gradient(90deg,#8B0000,#D4A017);border-radius:2px;margin-bottom:30px;"></div>
          <div style="text-align:center;padding-bottom:20px;margin-bottom:25px;">
            <div style="font-size:11px;color:#8B0000;letter-spacing:2px;margin-bottom:10px;">॥ श्री त्रिपुरासुन्दरी नमः ॥</div>
            <img src="/images/main-logo.png" style="width:70px;height:70px;margin:0 auto 10px;display:block;" />
            <div style="font-size:20px;font-weight:bold;color:#8B0000;margin-bottom:3px;">मंदिर श्री त्रिपुरासुन्दरी</div>
            <div style="font-size:13px;font-weight:600;color:#444;margin-bottom:2px;">व्यवस्थापक मण्डल</div>
            <div style="font-size:11px;color:#777;">पंचाल समाज चौदह चोखरा (जिला बाँसवाड़ा, डूंगरपुर, उदयपुर, प्रतापगढ़)</div>
            <div style="font-size:10px;color:#999;margin-top:2px;">ग्राम उम्राई, पंचायत समिति तलवाड़ा, जिला बाँसवाड़ा (राज.) | रजि.नं. देव/उदय/288/दि.23-12-78 | मोबाइल: 9680607101</div>
          </div>
          <div style="text-align:center;margin-bottom:25px;">
            <div style="font-size:16px;font-weight:bold;color:#333;letter-spacing:1px;text-transform:uppercase;">दान रसीद / Donation Receipt</div>
            <div style="width:60px;height:2px;background:#D4A017;margin:8px auto 0;border-radius:1px;"></div>
          </div>
          <div style="display:flex;justify-content:space-between;margin-bottom:25px;font-size:12px;color:#555;">
            <div>क्रमांक: <strong style="color:#222;">${receiptNo}</strong></div>
            <div>दिनांक: <strong style="color:#222;">${dateStr}</strong></div>
          </div>
          <div style="text-align:center;padding:20px;margin-bottom:25px;background:linear-gradient(135deg,#FFF9F0,#FFF5E6);border-radius:10px;">
            <div style="font-size:11px;color:#8B0000;text-transform:uppercase;letter-spacing:1px;margin-bottom:6px;">दान राशि / Donation Amount</div>
            <div style="font-size:36px;font-weight:bold;color:#8B0000;">₹${receipt.order_amount.toLocaleString("en-IN")}/-</div>
          </div>
          <div style="margin-bottom:25px;">
            <div style="display:flex;justify-content:space-between;padding:12px 0;border-bottom:1px solid #eee;">
              <span style="font-size:12px;color:#888;">दानकर्ता का नाम</span>
              <span style="font-size:13px;font-weight:600;color:#222;">${receipt.customer_name}</span>
            </div>
            <div style="display:flex;justify-content:space-between;padding:12px 0;border-bottom:1px solid #eee;">
              <span style="font-size:12px;color:#888;">फ़ोन नंबर</span>
              <span style="font-size:13px;font-weight:600;color:#222;">${receipt.customer_phone}</span>
            </div>
            <div style="display:flex;justify-content:space-between;padding:12px 0;border-bottom:1px solid #eee;">
              <span style="font-size:12px;color:#888;">ईमेल</span>
              <span style="font-size:13px;font-weight:600;color:#222;">${receipt.customer_email}</span>
            </div>
            <div style="display:flex;justify-content:space-between;padding:12px 0;border-bottom:1px solid #eee;">
              <span style="font-size:12px;color:#888;">भुगतान माध्यम</span>
              <span style="font-size:13px;font-weight:600;color:#222;">${receipt.payment_method || "Online"}</span>
            </div>
            <div style="display:flex;justify-content:space-between;padding:12px 0;">
              <span style="font-size:12px;color:#888;">Order ID</span>
              <span style="font-size:11px;font-weight:600;color:#222;">${receipt.order_id}</span>
            </div>
          </div>
          <div style="padding-top:20px;margin-top:10px;">
            <div style="display:flex;justify-content:space-between;align-items:flex-end;">
              <div style="font-size:9px;color:#aaa;max-width:60%;line-height:1.5;">
                <div>यह कंप्यूटर जनित रसीद है, हस्ताक्षर की आवश्यकता नहीं है।</div>
                <div>This is a computer-generated receipt.</div>
              </div>
              <div style="text-align:right;">
                <div style="font-size:11px;color:#555;border-top:1px solid #ccc;padding-top:5px;">व्यवस्थापक मण्डल</div>
              </div>
            </div>
          </div>
          <div style="height:4px;background:linear-gradient(90deg,#D4A017,#8B0000);border-radius:2px;margin-top:25px;"></div>
        </div>
      `

      document.body.appendChild(container)
      const canvas = await html2canvas(container, { scale: 2, backgroundColor: "#ffffff" })
      document.body.removeChild(container)

      const pdf = new jsPDF("p", "mm", "a4")
      const pdfWidth = pdf.internal.pageSize.getWidth()
      const imgWidth = pdfWidth - 20
      const imgHeight = (canvas.height * imgWidth) / canvas.width
      pdf.addImage(canvas.toDataURL("image/png"), "PNG", 10, 10, imgWidth, imgHeight)
      pdf.save(`donation-receipt-${receiptNo}.pdf`)
    } catch (err) {
      console.error("PDF download error:", err)
    }
    setDownloading(false)
  }

  if (status === "success" && receipt) {
    const receiptNo = receipt.order_id.replace("donation_", "RCP-").split("_")[0] + receipt.order_id.slice(-6).toUpperCase()
    const dateStr = receipt.created_at
      ? new Date(receipt.created_at).toLocaleDateString("hi-IN", { year: "numeric", month: "long", day: "numeric", hour: "2-digit", minute: "2-digit" })
      : new Date().toLocaleDateString("hi-IN", { year: "numeric", month: "long", day: "numeric", hour: "2-digit", minute: "2-digit" })

    return (
      <div ref={receiptRef} className="mx-auto max-w-md">
        <div className="mb-4 flex items-center gap-3 rounded-lg bg-green-50 px-4 py-3">
          <CheckCircle2 size={24} className="shrink-0 text-green-600" />
          <div>
            <h3 className="font-display text-base font-bold text-green-800">दान सफल!</h3>
            <p className="text-xs text-green-700">माँ त्रिपुरा सुंदरी की कृपा आप पर सदा बनी रहे</p>
          </div>
        </div>

        <div>
          <div className="mb-3 flex items-center justify-between py-2">
            <div className="flex items-center gap-2 text-sm text-[#5A4636]">
              <Receipt size={16} />
              रसीद संख्या
            </div>
            <div className="flex items-center gap-1.5">
              <span className="font-mono text-sm font-bold text-[#2F2218]">{receiptNo}</span>
              <button type="button" onClick={() => copyToClipboard(receiptNo, "receipt")} className="rounded p-1 text-[#8F0000] hover:bg-[#FFF4E6] active:scale-90 transition-all">
                {copiedField === "receipt" ? <Check size={14} className="text-green-600" /> : <Copy size={14} />}
              </button>
            </div>
          </div>

          <div className="mb-4 text-center">
            <p className="text-sm text-[#5A4636]">दान राशि</p>
            <p className="font-display text-3xl font-bold text-[#8F0000]">₹{receipt.order_amount.toLocaleString("en-IN")}</p>
          </div>

          <dl className="divide-y divide-[#C8941A]/20 text-sm">
            <div className="flex justify-between py-2.5">
              <dt className="text-[#5A4636]">दानकर्ता</dt>
              <dd className="font-semibold text-[#2F2218]">{receipt.customer_name}</dd>
            </div>
            <div className="flex justify-between py-2.5">
              <dt className="text-[#5A4636]">फ़ोन</dt>
              <dd className="font-semibold text-[#2F2218]">{receipt.customer_phone}</dd>
            </div>
            <div className="flex justify-between py-2.5">
              <dt className="text-[#5A4636]">ईमेल</dt>
              <dd className="break-all font-semibold text-[#2F2218]">{receipt.customer_email}</dd>
            </div>
            {receipt.payment_method && (
              <div className="flex justify-between py-2.5">
                <dt className="text-[#5A4636]">भुगतान माध्यम</dt>
                <dd className="font-semibold text-[#2F2218]">{receipt.payment_method}</dd>
              </div>
            )}
            <div className="flex justify-between py-2.5">
              <dt className="text-[#5A4636]">दिनांक</dt>
              <dd className="font-semibold text-[#2F2218]">{dateStr}</dd>
            </div>
            <div className="flex items-center justify-between py-2.5">
              <dt className="text-[#5A4636]">Order ID</dt>
              <dd className="flex items-center gap-1.5">
                <span className="break-all font-mono text-xs font-semibold text-[#2F2218]">{receipt.order_id}</span>
                <button type="button" onClick={() => copyToClipboard(receipt.order_id, "order")} className="shrink-0 rounded p-1 text-[#8F0000] hover:bg-[#FFF4E6] active:scale-90 transition-all">
                  {copiedField === "order" ? <Check size={14} className="text-green-600" /> : <Copy size={14} />}
                </button>
              </dd>
            </div>
          </dl>

          <p className="mt-3 py-2 text-center text-xs text-[#5A4636]">
            श्री त्रिपुरा सुंदरी मंदिर ट्रस्ट, बांसवाड़ा
          </p>

          <div className="mt-4 flex gap-3">
            <button
              type="button"
              onClick={() => { setStatus("idle"); setReceipt(null); setAmount(""); setName(""); setPhone(""); setEmail("") }}
              className="flex min-h-[44px] flex-1 items-center justify-center gap-2 rounded-full border-2 border-[#B30000] px-4 py-2 text-sm font-bold text-[#B30000] hover:bg-[#FFF4E6]"
            >
              एक और दान करें
            </button>
            <button
              type="button"
              disabled={downloading}
              onClick={downloadReceipt}
              className="flex min-h-[44px] flex-1 items-center justify-center gap-2 rounded-full bg-gradient-to-b from-[#B30000] to-[#8F0000] px-4 py-2 text-sm font-bold text-white hover:brightness-110 disabled:opacity-60"
            >
              {downloading ? <Loader2 size={16} className="animate-spin" /> : <Download size={16} />}
              {downloading ? "डाउनलोड हो रहा है..." : "रसीद डाउनलोड करें"}
            </button>
          </div>
        </div>
      </div>
    )
  }

  if (status === "pending") {
    return (
      <div className="mx-auto max-w-md rounded-2xl border-2 border-yellow-300 bg-yellow-50 p-8 text-center">
        <Loader2 size={56} className="mx-auto mb-4 animate-spin text-yellow-600" />
        <h3 className="font-display text-xl text-yellow-800">भुगतान सत्यापित हो रहा है...</h3>
        <p className="mt-2 text-sm text-yellow-700">
          कृपया प्रतीक्षा करें, आपका भुगतान सत्यापित किया जा रहा है।
        </p>
      </div>
    )
  }

  if (status === "failed") {
    const failedReceiptNo = receipt
      ? receipt.order_id.replace("donation_", "RCP-").split("_")[0] + receipt.order_id.slice(-6).toUpperCase()
      : null
    const failedDateStr = receipt?.created_at
      ? new Date(receipt.created_at).toLocaleDateString("hi-IN", { year: "numeric", month: "long", day: "numeric", hour: "2-digit", minute: "2-digit" })
      : new Date().toLocaleDateString("hi-IN", { year: "numeric", month: "long", day: "numeric", hour: "2-digit", minute: "2-digit" })

    return (
      <div className="mx-auto max-w-md">
        <div className="mb-4 flex items-center gap-3 rounded-lg bg-red-50 px-4 py-3">
          <XCircle size={24} className="shrink-0 text-red-600" />
          <div>
            <h3 className="font-display text-base font-bold text-red-800">भुगतान असफल</h3>
            <p className="text-xs text-red-700">भुगतान पूर्ण नहीं हो सका।</p>
          </div>
        </div>

        {receipt && (
          <div>
            {failedReceiptNo && (
              <div className="mb-3 flex items-center justify-between py-2">
                <div className="flex items-center gap-2 text-sm text-[#5A4636]">
                  <Receipt size={16} />
                  संदर्भ संख्या
                </div>
                <div className="flex items-center gap-1.5">
                  <span className="font-mono text-sm font-bold text-[#2F2218]">{failedReceiptNo}</span>
                  <button type="button" onClick={() => copyToClipboard(failedReceiptNo, "receipt")} className="rounded p-1 text-[#8F0000] hover:bg-[#FFF4E6] active:scale-90 transition-all">
                    {copiedField === "receipt" ? <Check size={14} className="text-green-600" /> : <Copy size={14} />}
                  </button>
                </div>
              </div>
            )}

            {receipt.order_amount > 0 && (
              <div className="mb-4 text-center">
                <p className="text-sm text-[#5A4636]">राशि</p>
                <p className="font-display text-3xl font-bold text-[#8F0000]">₹{receipt.order_amount.toLocaleString("en-IN")}</p>
              </div>
            )}

            <dl className="divide-y divide-[#C8941A]/20 text-sm">
              {receipt.customer_name && (
                <div className="flex justify-between py-2.5">
                  <dt className="text-[#5A4636]">दानकर्ता</dt>
                  <dd className="font-semibold text-[#2F2218]">{receipt.customer_name}</dd>
                </div>
              )}
              {receipt.customer_phone && (
                <div className="flex justify-between py-2.5">
                  <dt className="text-[#5A4636]">फ़ोन</dt>
                  <dd className="font-semibold text-[#2F2218]">{receipt.customer_phone}</dd>
                </div>
              )}
              {receipt.customer_email && (
                <div className="flex justify-between py-2.5">
                  <dt className="text-[#5A4636]">ईमेल</dt>
                  <dd className="break-all font-semibold text-[#2F2218]">{receipt.customer_email}</dd>
                </div>
              )}
              <div className="flex justify-between py-2.5">
                <dt className="text-[#5A4636]">दिनांक</dt>
                <dd className="font-semibold text-[#2F2218]">{failedDateStr}</dd>
              </div>
              <div className="flex items-center justify-between py-2.5">
                <dt className="text-[#5A4636]">Order ID</dt>
                <dd className="flex items-center gap-1.5">
                  <span className="break-all font-mono text-xs font-semibold text-[#2F2218]">{receipt.order_id}</span>
                  <button type="button" onClick={() => copyToClipboard(receipt.order_id, "order")} className="shrink-0 rounded p-1 text-[#8F0000] hover:bg-[#FFF4E6] active:scale-90 transition-all">
                    {copiedField === "order" ? <Check size={14} className="text-green-600" /> : <Copy size={14} />}
                  </button>
                </dd>
              </div>
            </dl>

            <p className="mt-3 rounded-lg bg-red-50 px-3 py-2 text-center text-xs text-red-700">
              यदि आपके खाते से राशि कटी है तो चिंता न करें, यह 5-7 कार्य दिवसों में स्वतः वापस हो जाएगी।
            </p>

            <p className="mt-2 py-2 text-center text-xs text-[#5A4636]">
              श्री त्रिपुरा सुंदरी मंदिर ट्रस्ट, बांसवाड़ा
            </p>
          </div>
        )}

        <button
          type="button"
          onClick={() => { setStatus("idle"); setReceipt(null); setAmount(""); setName(""); setPhone(""); setEmail("") }}
          className="mt-4 flex min-h-[48px] w-full items-center justify-center gap-2 rounded-full bg-gradient-to-b from-[#B30000] to-[#8F0000] px-6 py-2.5 text-sm font-bold text-white hover:brightness-110"
        >
          पुनः प्रयास करें
        </button>
      </div>
    )
  }

  return (
    <form
      ref={formRef}
      onSubmit={handleSubmit}
      className="mx-auto w-full max-w-md space-y-4 rounded-2xl border border-[#C8941A]/50 bg-white p-5 shadow-sm sm:p-6"
    >
      <div className="text-center">
        <CreditCard size={28} className="mx-auto mb-2 text-[#B30000]" />
        <h3 className="font-display text-lg text-[#8F0000]">ऑनलाइन दान करें</h3>
        <p className="mt-1 text-xs text-[#5A4636]">कार्ड, नेट बैंकिंग, UPI, वॉलेट से भुगतान करें</p>
      </div>

      <div>
        <label className="mb-1 block text-sm font-medium text-[#5A4636]">राशि (₹) *</label>
        <div className="flex items-center rounded-lg border-2 border-[#C8941A]/60 bg-white px-3 focus-within:border-[#B30000]">
          <span className="text-lg font-semibold text-[#8F0000]">₹</span>
          <input
            type="text"
            inputMode="decimal"
            autoComplete="off"
            value={amount}
            onChange={(e) => setAmount(e.target.value.replace(/[^\d.]/g, ""))}
            placeholder="राशि लिखें"
            className="h-12 w-full bg-transparent px-2 text-lg font-semibold text-[#2F2218] outline-none placeholder:text-base placeholder:font-normal placeholder:text-[#9A7B5A]"
          />
        </div>
        <div className="mt-2 flex flex-wrap gap-2">
          {QUICK_AMOUNTS.map((q) => (
            <button
              key={q}
              type="button"
              onClick={() => setAmount(String(q))}
              className={`rounded-full border px-3 py-1 text-sm font-medium transition active:scale-95 ${
                Number(amount) === q
                  ? "border-[#B30000] bg-[#B30000] text-white"
                  : "border-[#C8941A]/60 text-[#8F0000] hover:bg-[#FFF4E6]"
              }`}
            >
              ₹{q.toLocaleString("en-IN")}
            </button>
          ))}
        </div>
      </div>

      <div>
        <label className="mb-1 block text-sm font-medium text-[#5A4636]">नाम *</label>
        <input
          type="text"
          value={name}
          onChange={(e) => setName(e.target.value)}
          placeholder="आपका पूरा नाम"
          className="h-11 w-full rounded-lg border-2 border-[#C8941A]/60 bg-white px-3 text-[#2F2218] outline-none placeholder:text-[#9A7B5A] focus:border-[#B30000]"
        />
      </div>

      <div>
        <label className="mb-1 block text-sm font-medium text-[#5A4636]">फ़ोन नंबर *</label>
        <input
          type="tel"
          value={phone}
          onChange={(e) => setPhone(e.target.value.replace(/[^\d]/g, "").slice(0, 10))}
          placeholder="10 अंक का मोबाइल नंबर"
          inputMode="numeric"
          className="h-11 w-full rounded-lg border-2 border-[#C8941A]/60 bg-white px-3 text-[#2F2218] outline-none placeholder:text-[#9A7B5A] focus:border-[#B30000]"
        />
      </div>

      <div>
        <label className="mb-1 block text-sm font-medium text-[#5A4636]">ईमेल *</label>
        <input
          type="email"
          value={email}
          onChange={(e) => setEmail(e.target.value)}
          placeholder="example@email.com"
          className="h-11 w-full rounded-lg border-2 border-[#C8941A]/60 bg-white px-3 text-[#2F2218] outline-none placeholder:text-[#9A7B5A] focus:border-[#B30000]"
        />
      </div>

      {errorMsg && (
        <p className="rounded-lg bg-red-50 px-3 py-2 text-sm text-red-700">{errorMsg}</p>
      )}

      <button
        type="submit"
        disabled={status === "loading"}
        className="flex min-h-[48px] w-full items-center justify-center gap-2 rounded-full bg-gradient-to-b from-[#B30000] to-[#8F0000] px-5 py-3 text-base font-bold text-white shadow transition enabled:hover:brightness-110 enabled:active:scale-[0.98] disabled:cursor-not-allowed disabled:opacity-60"
      >
        {status === "loading" ? (
          <><Loader2 size={20} className="animate-spin" /> कृपया प्रतीक्षा करें…</>
        ) : (
          <><CreditCard size={18} /> दान करें</>
        )}
      </button>
    </form>
  )
}
