"use client"

import { ShoppingCart, Check } from "lucide-react"
import { useCart } from "@/components/cart-context"

interface Props {
  name: string
  price: number
  image?: string
}

export default function AddToCartButton({ name, price, image }: Props) {
  const { addItem, setIsOpen, items } = useCart()
  const inCart = items.some((i) => i.name === name)

  function handleAdd() {
    addItem({ name, price, image })
    setIsOpen(true)
  }

  return (
    <button
      onClick={handleAdd}
      className={`mt-4 inline-flex w-full items-center justify-center gap-2 rounded-full px-5 py-2.5 text-sm font-semibold shadow transition hover:-translate-y-0.5 ${
        inCart
          ? "bg-green-600 text-white"
          : "bg-gradient-to-b from-[#B30000] to-[#8F0000] text-white"
      }`}
    >
      {inCart ? (
        <>
          <Check size={16} />
          कार्ट में है
        </>
      ) : (
        <>
          <ShoppingCart size={16} />
          बुक करें
        </>
      )}
    </button>
  )
}
