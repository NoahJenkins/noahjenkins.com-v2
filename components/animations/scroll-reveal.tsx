"use client"

import { useEffect, useRef } from "react"
import { cn } from "../../lib/utils"

interface ScrollRevealProps {
  children: React.ReactNode
  className?: string
  delay?: number
}

// The server-rendered markup is visible, so nothing waits for JavaScript. Once
// mounted, only elements still below the viewport are hidden until they scroll
// in; clearing data-reveal restarts the `enter` animation (see global.css).
export function ScrollReveal({ children, className, delay = 0 }: ScrollRevealProps) {
  const ref = useRef<HTMLDivElement>(null)

  useEffect(() => {
    const el = ref.current
    if (!el || el.getBoundingClientRect().top < window.innerHeight) return

    el.dataset.reveal = "pending"
    const observer = new IntersectionObserver(
      ([entry]) => {
        if (!entry.isIntersecting) return
        delete el.dataset.reveal
        observer.disconnect()
      },
      { rootMargin: "-100px" }
    )
    observer.observe(el)

    return () => {
      delete el.dataset.reveal
      observer.disconnect()
    }
  }, [])

  return (
    <div
      ref={ref}
      className={cn("enter [--enter-from:translateY(50px)] [animation-duration:0.6s]", className)}
      style={{ animationDelay: `${delay}s` }}
    >
      {children}
    </div>
  )
}
