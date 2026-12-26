"use client"

import { useCallback, useEffect, useRef, useState, Children, type ReactNode } from "react"
import { ChevronLeft, ChevronRight } from "lucide-react"

export default function ExploreCarousel({ children, label }: { children: ReactNode; label: string }) {
  const track = useRef<HTMLUListElement>(null)
  const count = Children.count(children)
  const [active, setActive] = useState(0)
  const [paused, setPaused] = useState(false)
  const timer = useRef<ReturnType<typeof setInterval>>()
  const isScrolling = useRef(false)

  const scrollToIdx = useCallback((idx: number) => {
    const el = track.current
    if (!el) return
    const wrapped = ((idx % count) + count) % count
    setActive(wrapped)
    isScrolling.current = true
    const child = el.children[wrapped] as HTMLElement | undefined
    if (child) {
      const offset = child.offsetLeft - el.offsetWidth / 2 + child.offsetWidth / 2
      el.scrollTo({ left: offset, behavior: "smooth" })
      setTimeout(() => { isScrolling.current = false }, 600)
    }
  }, [count])

  useEffect(() => {
    if (paused) return
    timer.current = setInterval(() => scrollToIdx(active + 1), 4000)
    return () => clearInterval(timer.current)
  }, [paused, active, scrollToIdx])

  const pause = () => setPaused(true)
  const resume = () => setPaused(false)
  const delayResume = () => { pause(); setTimeout(resume, 6000) }

  const handleScroll = () => {
    if (isScrolling.current) return
    const el = track.current
    if (!el) return
    const center = el.scrollLeft + el.offsetWidth / 2
    let closest = 0
    let minDist = Infinity
    for (let i = 0; i < el.children.length; i++) {
      const child = el.children[i] as HTMLElement
      const childCenter = child.offsetLeft + child.offsetWidth / 2
      const dist = Math.abs(center - childCenter)
      if (dist < minDist) { minDist = dist; closest = i }
    }
    setActive(closest)
  }

  useEffect(() => {
    const el = track.current
    if (!el) return
    const items = el.querySelectorAll(".card-slide")
    items.forEach((item, i) => {
      const li = item as HTMLElement
      if (i === active) {
        li.style.transform = "scale(1)"
        li.style.opacity = "1"
      } else {
        li.style.transform = "scale(0.92)"
        li.style.opacity = "0.55"
      }
    })
  }, [active])

  const arrow =
    "absolute top-1/2 z-20 -translate-y-1/2 hidden sm:flex h-10 w-10 items-center justify-center rounded-full bg-white/95 text-[#8F0000] shadow-md border border-[#C8941A]/40 transition hover:bg-[#FFF4E6] hover:shadow-lg hover:scale-105 active:scale-95"

  return (
    <div className="relative" onMouseEnter={pause} onMouseLeave={resume}>
      <ul
        ref={track}
        onScroll={handleScroll}
        aria-label={label}
        className="-mx-4 flex snap-x snap-mandatory gap-4 overflow-x-auto scroll-smooth px-4 pb-4 pt-1 [-webkit-overflow-scrolling:touch] [scrollbar-width:none] sm:mx-0 sm:gap-5 sm:px-0 [&::-webkit-scrollbar]:hidden"
      >
        {children}
      </ul>

      <button
        type="button"
        onClick={() => { scrollToIdx(active - 1); delayResume() }}
        aria-label="पीछे"
        className={`${arrow} -left-3 lg:-left-5`}
      >
        <ChevronLeft size={22} />
      </button>
      <button
        type="button"
        onClick={() => { scrollToIdx(active + 1); delayResume() }}
        aria-label="आगे"
        className={`${arrow} -right-3 lg:-right-5`}
      >
        <ChevronRight size={22} />
      </button>

      <div className="mt-2 flex justify-center gap-2" role="tablist" aria-label="Slide controls">
        {Array.from({ length: count }, (_, i) => (
          <button
            key={i}
            role="tab"
            aria-selected={i === active}
            aria-label={`Slide ${i + 1}`}
            onClick={() => { scrollToIdx(i); delayResume() }}
            className={`h-2 rounded-full transition-all duration-500 ${
              i === active
                ? "w-6 bg-gradient-to-r from-[#B30000] to-[#FF6B00]"
                : "w-2 bg-[#C8941A]/40 hover:bg-[#C8941A]/70"
            }`}
          />
        ))}
      </div>
    </div>
  )
}
