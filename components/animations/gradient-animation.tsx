import { cn } from "../../lib/utils"

interface GradientAnimationProps {
  children: React.ReactNode
  className?: string
}

export function GradientAnimation({ children, className }: GradientAnimationProps) {
  return (
    <div
      className={cn(
        "enter [--enter-from:none] [animation-duration:1s] relative overflow-hidden",
        className
      )}
    >
      <div className="sweep absolute inset-0 bg-gradient-to-r from-[#fecb3e] via-[#ffb43f] to-[#fecb3e] opacity-20" />
      <div className="relative z-10">
        {children}
      </div>
    </div>
  )
}