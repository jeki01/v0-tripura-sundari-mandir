import { NextRequest, NextResponse } from "next/server"

const CASHFREE_APP_ID = process.env.CASHFREE_APP_ID!
const CASHFREE_SECRET_KEY = process.env.CASHFREE_SECRET_KEY!
const API_BASE = process.env.API_URL || "https://backend.shreetripurasundari.com"
const MANDIR_API_KEY = process.env.MANDIR_API_KEY || ""
const IS_PROD = process.env.CASHFREE_ENV === "production"
const BASE_URL = IS_PROD
  ? "https://api.cashfree.com/pg"
  : "https://sandbox.cashfree.com/pg"

export async function POST(req: NextRequest) {
  try {
    const body = await req.json()
    const { amount, name, phone, email } = body

    if (!amount || !name || !phone || !email) {
      return NextResponse.json(
        { success: false, message: "सभी फ़ील्ड आवश्यक हैं" },
        { status: 400 },
      )
    }

    const numAmount = Number(amount)
    if (isNaN(numAmount) || numAmount < 1 || numAmount > 100000) {
      return NextResponse.json(
        { success: false, message: "राशि ₹1 से ₹1,00,000 के बीच होनी चाहिए" },
        { status: 400 },
      )
    }

    const phoneStr = String(phone).replace(/\D/g, "")
    if (phoneStr.length < 10) {
      return NextResponse.json(
        { success: false, message: "सही फ़ोन नंबर दें" },
        { status: 400 },
      )
    }

    const orderId = `donation_${Date.now()}_${Math.random().toString(36).slice(2, 8)}`

    const isSandbox = process.env.CASHFREE_ENV !== "production"
    const origin = req.headers.get("origin") || req.headers.get("referer")?.replace(/\/[^/]*$/, "") || ""
    const SITE_URL = isSandbox && origin ? origin : (process.env.NEXT_PUBLIC_SITE_URL || "https://shreetripurasundari.com")

    const orderPayload = {
      order_id: orderId,
      order_amount: numAmount,
      order_currency: "INR",
      order_note: "श्री त्रिपुरा सुंदरी मंदिर दान",
      customer_details: {
        customer_id: `donor_${phoneStr}_${Date.now()}`,
        customer_name: name,
        customer_email: email,
        customer_phone: phoneStr,
      },
      order_meta: {
        return_url: `${SITE_URL}/donation?order_id=${orderId}`,
      },
    }

    const res = await fetch(`${BASE_URL}/orders`, {
      method: "POST",
      headers: {
        "Content-Type": "application/json",
        "x-client-id": CASHFREE_APP_ID,
        "x-client-secret": CASHFREE_SECRET_KEY,
        "x-api-version": "2023-08-01",
      },
      body: JSON.stringify(orderPayload),
    })

    const data = await res.json()

    if (!res.ok) {
      console.error("Cashfree create order error:", data)
      return NextResponse.json(
        { success: false, message: "भुगतान ऑर्डर बनाने में त्रुटि हुई" },
        { status: 500 },
      )
    }

    // Save PENDING donation to backend
    fetch(`${API_BASE}/donations/save`, {
      method: "POST",
      headers: { "Content-Type": "application/json", "X-Api-Key": MANDIR_API_KEY },
      body: JSON.stringify({
        orderId: data.order_id,
        amount: numAmount,
        status: "PENDING",
        customerName: name,
        customerEmail: email,
        customerPhone: phoneStr,
      }),
    }).catch((e) => console.error("Save pending donation error:", e))

    return NextResponse.json({
      success: true,
      payment_session_id: data.payment_session_id,
      order_id: data.order_id,
    })
  } catch (err) {
    console.error("Create order error:", err)
    return NextResponse.json(
      { success: false, message: "सर्वर त्रुटि" },
      { status: 500 },
    )
  }
}
