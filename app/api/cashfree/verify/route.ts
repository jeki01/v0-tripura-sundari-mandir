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
    const { order_id } = await req.json()

    if (!order_id) {
      return NextResponse.json(
        { success: false, message: "Order ID आवश्यक है" },
        { status: 400 },
      )
    }

    const res = await fetch(`${BASE_URL}/orders/${order_id}`, {
      headers: {
        "x-client-id": CASHFREE_APP_ID,
        "x-client-secret": CASHFREE_SECRET_KEY,
        "x-api-version": "2023-08-01",
      },
    })

    const data = await res.json()

    if (!res.ok) {
      console.error("Cashfree verify error:", data)
      return NextResponse.json(
        { success: false, message: "भुगतान सत्यापन में त्रुटि" },
        { status: 500 },
      )
    }

    let paymentMethod = ""
    if (data.order_status === "PAID") {
      try {
        const paymentsRes = await fetch(`${BASE_URL}/orders/${order_id}/payments`, {
          headers: {
            "x-client-id": CASHFREE_APP_ID,
            "x-client-secret": CASHFREE_SECRET_KEY,
            "x-api-version": "2023-08-01",
          },
        })
        const payments = await paymentsRes.json()
        if (Array.isArray(payments) && payments.length > 0) {
          const p = payments[0]
          paymentMethod = p.payment_group || ""
        }
      } catch {}
    }

    // Save updated status to backend
    const terminalStatuses = ["PAID", "FAILED", "CANCELLED", "USER_DROPPED", "VOID", "EXPIRED"]
    if (terminalStatuses.includes(data.order_status)) {
      fetch(`${API_BASE}/donations/save`, {
        method: "POST",
        headers: { "Content-Type": "application/json", "X-Api-Key": MANDIR_API_KEY },
        body: JSON.stringify({
          orderId: data.order_id,
          amount: data.order_amount,
          status: data.order_status === "PAID" ? "PAID" : "FAILED",
          customerName: data.customer_details?.customer_name || "",
          customerEmail: data.customer_details?.customer_email || "",
          customerPhone: data.customer_details?.customer_phone || "",
          paymentMethod,
          paidAt: data.order_status === "PAID" ? new Date().toISOString() : null,
        }),
      }).catch((e) => console.error("Save donation status error:", e))
    }

    return NextResponse.json({
      success: true,
      order_status: data.order_status,
      order_id: data.order_id,
      order_amount: data.order_amount,
      order_currency: data.order_currency || "INR",
      customer_name: data.customer_details?.customer_name || "",
      customer_email: data.customer_details?.customer_email || "",
      customer_phone: data.customer_details?.customer_phone || "",
      payment_method: paymentMethod,
      created_at: data.created_at || "",
    })
  } catch (err) {
    console.error("Verify order error:", err)
    return NextResponse.json(
      { success: false, message: "सर्वर त्रुटि" },
      { status: 500 },
    )
  }
}
