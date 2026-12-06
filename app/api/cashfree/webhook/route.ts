import { NextRequest, NextResponse } from "next/server"
import crypto from "crypto"

const CASHFREE_SECRET_KEY = process.env.CASHFREE_SECRET_KEY!
const API_BASE = process.env.API_URL || "https://backend.shreetripurasundari.com"
const MANDIR_API_KEY = process.env.MANDIR_API_KEY || ""

function verifyWebhookSignature(rawBody: string, timestamp: string, signature: string): boolean {
  const payload = timestamp + rawBody
  const expectedSignature = crypto
    .createHmac("sha256", CASHFREE_SECRET_KEY)
    .update(payload)
    .digest("base64")
  return expectedSignature === signature
}

async function saveDonationToBackend(donation: Record<string, unknown>) {
  try {
    await fetch(`${API_BASE}/donations/save`, {
      method: "POST",
      headers: {
        "Content-Type": "application/json",
        "X-Api-Key": MANDIR_API_KEY,
      },
      body: JSON.stringify(donation),
    })
  } catch (err) {
    console.error("Failed to save donation to backend:", err)
  }
}

export async function POST(req: NextRequest) {
  try {
    const rawBody = await req.text()
    const timestamp = req.headers.get("x-webhook-timestamp") || ""
    const signature = req.headers.get("x-webhook-signature") || ""

    if (timestamp && signature) {
      const isValid = verifyWebhookSignature(rawBody, timestamp, signature)
      if (!isValid) {
        console.error("Webhook signature verification failed")
        return NextResponse.json({ success: false }, { status: 401 })
      }
    }

    const body = JSON.parse(rawBody)
    const eventType = body.type
    const orderData = body.data?.order || {}
    const paymentData = body.data?.payment || {}

    const refundData = body.data?.refund || {}

    console.log(`Cashfree webhook: ${eventType}, order: ${orderData.order_id}, status: ${orderData.order_status}`)

    const customerDetails = {
      customerName: orderData.customer_details?.customer_name || "",
      customerEmail: orderData.customer_details?.customer_email || "",
      customerPhone: orderData.customer_details?.customer_phone || "",
    }

    switch (eventType) {
      case "PAYMENT_SUCCESS_WEBHOOK":
        await saveDonationToBackend({
          orderId: orderData.order_id,
          amount: orderData.order_amount,
          currency: orderData.order_currency || "INR",
          status: "PAID",
          ...customerDetails,
          paymentMethod: paymentData.payment_group || "",
          cfPaymentId: String(paymentData.cf_payment_id || ""),
          paidAt: paymentData.payment_time || new Date().toISOString(),
        })
        break

      case "PAYMENT_FAILED_WEBHOOK":
        await saveDonationToBackend({
          orderId: orderData.order_id,
          amount: orderData.order_amount,
          currency: orderData.order_currency || "INR",
          status: "FAILED",
          ...customerDetails,
        })
        break

      case "PAYMENT_USER_DROPPED_WEBHOOK":
        await saveDonationToBackend({
          orderId: orderData.order_id,
          amount: orderData.order_amount,
          currency: orderData.order_currency || "INR",
          status: "DROPPED",
          ...customerDetails,
        })
        break

      case "REFUND_STATUS_WEBHOOK":
      case "AUTO_REFUND_STATUS_WEBHOOK":
        await saveDonationToBackend({
          orderId: orderData.order_id,
          amount: orderData.order_amount,
          currency: orderData.order_currency || "INR",
          status: "REFUNDED",
          ...customerDetails,
          cfPaymentId: String(refundData.cf_refund_id || paymentData.cf_payment_id || ""),
        })
        break
    }

    return NextResponse.json({ success: true })
  } catch (err) {
    console.error("Webhook processing error:", err)
    return NextResponse.json({ success: true })
  }
}
