import { NextRequest, NextResponse } from "next/server"

const API_BASE = process.env.API_URL || "https://backend.shreetripurasundari.com"
const MANDIR_API_KEY = process.env.MANDIR_API_KEY || ""

function rcpToOrderId(rcp: string): string {
  const body = rcp.slice(4)
  const timestamp = body.slice(0, -6)
  const suffix = body.slice(-6).toLowerCase()
  return `donation_${timestamp}_${suffix}`
}

export async function GET(req: NextRequest) {
  try {
    const { searchParams } = new URL(req.url)
    const phone = searchParams.get("phone") || ""
    const orderId = searchParams.get("orderId") || ""

    if (!phone && !orderId) {
      return NextResponse.json(
        { success: false, message: "फ़ोन नंबर या Order ID दर्ज करें" },
        { status: 400 },
      )
    }

    const headers: Record<string, string> = { "X-Api-Key": MANDIR_API_KEY }

    // Order ID or RCP number search — use existing /donations/order/:orderId endpoint
    if (orderId) {
      let resolved = orderId.trim()
      if (resolved.toUpperCase().startsWith("RCP-")) {
        resolved = rcpToOrderId(resolved)
      }

      const res = await fetch(`${API_BASE}/donations/order/${encodeURIComponent(resolved)}`, { headers })
      const data = await res.json()

      if (!res.ok || !data.success) {
        return NextResponse.json(
          { success: false, message: "कोई दान रिकॉर्ड नहीं मिला" },
          { status: 404 },
        )
      }

      return NextResponse.json({ success: true, data: [data.data] })
    }

    // Phone search — try /donations/search endpoint, fallback gracefully
    if (phone) {
      const cleanPhone = phone.replace(/\D/g, "")
      const res = await fetch(`${API_BASE}/donations/search?phone=${cleanPhone}`, { headers })
      const data = await res.json()

      if (!res.ok || !data.success) {
        return NextResponse.json(
          { success: false, message: data.message || "कोई दान रिकॉर्ड नहीं मिला" },
          { status: res.status },
        )
      }

      return NextResponse.json({ success: true, data: data.data })
    }

    return NextResponse.json({ success: false, message: "कोई दान रिकॉर्ड नहीं मिला" }, { status: 404 })
  } catch (err) {
    console.error("Donation search error:", err)
    return NextResponse.json(
      { success: false, message: "सर्वर त्रुटि" },
      { status: 500 },
    )
  }
}
