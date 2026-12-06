"use client"

import { ShoppingCart } from "lucide-react"
import { useCart } from "@/components/cart-context"

export default function CartButton() {
  const { totalItems, setIsOpen } = useCart()

  if (totalItems === 0) return null

  return (
    <button
      onClick={() => setIsOpen(true)}
      className="fixed bottom-6 right-6 z-40 flex h-14 w-14 items-center justify-center rounded-full bg-gradient-to-b from-[#B30000] to-[#8F0000] text-white shadow-[0_6px_24px_-4px_rgba(143,0,0,0.5)] transition hover:-translate-y-1 hover:shadow-[0_10px_32px_-4px_rgba(143,0,0,0.6)]"
      aria-label="बुकिंग कार्ट"
    >
      <ShoppingCart size={24} />
      <span className="absolute -right-1 -top-1 flex h-6 w-6 items-center justify-center rounded-full bg-[#FFD700] text-xs font-bold text-[#6B0000] shadow ring-2 ring-white">
        {totalItems}
      </span>
    </button>
  )
}
