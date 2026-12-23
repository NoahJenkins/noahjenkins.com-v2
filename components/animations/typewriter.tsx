"use client"

import { useState, useEffect } from "react"
import { cn } from "../../lib/utils"

interface TypewriterProps {
  text: string
  delay?: number
  speed?: number
  className?: string
}

export function Typewriter({ text, delay = 0, speed = 50, className }: TypewriterProps) {
  const [displayText, setDisplayText] = useState("")
  const [currentIndex, setCurrentIndex] = useState(0)

  useEffect(() => {
    if (currentIndex < text.length) {
      const timeout = setTimeout(() => {
        setDisplayText(prev => prev + text[currentIndex])
        setCurrentIndex(prev => prev + 1)
      }, delay + speed)

      return () => clearTimeout(timeout)
    }
  }, [currentIndex, delay, speed, text])

  return (
    <span className={cn("enter [--enter-from:none] [animation-duration:0.5s]", className)}>
      {displayText}
      <span className="blink inline-block w-0.5 h-6 bg-current ml-1" />
    </span>
  )
}