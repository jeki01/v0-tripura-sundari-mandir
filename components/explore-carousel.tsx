"use client"

import { useCallback, useEffect, useRef, useState, type ReactNode, Children } from "react"
import { ChevronLeft, ChevronRight } from "lucide-react"

export default function ExploreCarousel({ children, label }: { children: ReactNode; label: string }) {
  const items = Children.toArray(children)
  const count = items.length
  const [active, setActive] = useState(0)
  const [paused, setPaused] = useState(false)
  const timer = useRef<ReturnType<typeof setInterval>>()
  const touchStart = useRef(0)

  const go = useCallback((idx: number) => setActive(((idx % count) + count) % count), [count])

  useEffect(() => {
    if (paused) return
    timer.current = setInterval(() => setActive((p) => (p + 1) % count), 4000)
    return () => clearInterval(timer.current)
  }, [paused, count])

  const pause = () => setPaused(true)
  const resume = () => setPaused(false)
  const delayedResume = () => { pause(); setTimeout(resume, 5000) }

  const offset = (i: number) => {
    let d = i - active
    if (d > count / 2) d -= count
    if (d < -count / 2) d += count
    return d
  }

  const handleTouchStart = (e: React.TouchEvent) => { touchStart.current = e.touches[0].clientX; pause() }
  const handleTouchEnd = (e: React.TouchEvent) => {
    const dx = e.changedTouches[0].clientX - touchStart.current
    if (Math.abs(dx) > 50) go(active + (dx < 0 ? 1 : -1))
    setTimeout(resume, 3000)
  }

  const arrow =
    "absolute top-1/2 z-20 -translate-y-1/2 flex h-10 w-10 items-center justify-center rounded-full bg-white/90 text-[#8F0000] shadow-lg backdrop-blur-sm border border-[#C8941A]/30 transition hover:bg-white hover:scale-110 active:scale-95 sm:h-11 sm:w-11"

  return (
    <div
      className="relative select-none"
      onMouseEnter={pause}
      onMouseLeave={resume}
      onTouchStart={handleTouchStart}
      onTouchEnd={handleTouchEnd}
    >
      <div className="relative mx-auto h-[320px] sm:h-[360px] md:h-[380px] overflow-hidden" aria-label={label}>
        {items.map((child, i) => {
          const d = offset(i)
          const isCenter = d === 0
          const isAdj = Math.abs(d) === 1
          const isVisible = Math.abs(d) <= 2

          if (!isVisible) return null

          const scale = isCenter ? 1 : isAdj ? 0.82 : 0.65
          const opacity = isCenter ? 1 : isAdj ? 0.55 : 0.25
          const z = isCenter ? 10 : isAdj ? 5 : 1
          const blur = isCenter ? 0 : isAdj ? 1.5 : 4

          return (
            <div
              key={i}
              role="group"
              aria-roledescription="slide"
              aria-label={`${i + 1} of ${count}`}
              className="absolute left-1/2 top-1/2 w-[65%] max-w-[280px] sm:w-[240px] md:w-[270px] lg:w-[280px] transition-all duration-700 ease-[cubic-bezier(0.25,0.1,0.25,1)]"
              style={{
                transform: `translate(calc(-50% + ${d * 55}%), -50%) scale(${scale})`,
                opacity,
                zIndex: z,
                filter: `blur(${blur}px)`,
                pointerEvents: isCenter ? "auto" : "none",
              }}
              onClick={() => !isCenter && go(i)}
            >
              {child}
            </div>
          )
        })}
      </div>

      <button
        type="button"
        onClick={() => { go(active - 1); delayedResume() }}
        aria-label="पीछे"
        className={`${arrow} left-1 sm:left-2 lg:-left-4`}
      >
        <ChevronLeft size={22} />
      </button>
      <button
        type="button"
        onClick={() => { go(active + 1); delayedResume() }}
        aria-label="आगे"
        className={`${arrow} right-1 sm:right-2 lg:-right-4`}
      >
        <ChevronRight size={22} />
      </button>

      <div className="mt-4 flex justify-center gap-2" role="tablist" aria-label="Slide controls">
        {items.map((_, i) => (
          <button
            key={i}
            role="tab"
            aria-selected={i === active}
            aria-label={`Slide ${i + 1}`}
            onClick={() => { go(i); delayedResume() }}
            className={`h-2 rounded-full transition-all duration-500 ${
              i === active
                ? "w-7 bg-gradient-to-r from-[#B30000] to-[#FF6B00]"
                : "w-2 bg-[#C8941A]/40 hover:bg-[#C8941A]/70"
            }`}
          />
        ))}
      </div>
    </div>
  )
}
