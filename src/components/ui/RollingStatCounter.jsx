import React, { useEffect, useRef, useState } from 'react'

/**
 * Live rolling stat counter:
 * - While `value` is null (loading / retrying), keeps smoothly counting upward
 *   so the user never sees "..." or a premature 0.
 * - Once the real `value` arrives, smoothly eases to the exact real figure.
 */
export default function RollingStatCounter({
  value,
  step = 1,
  intervalMs = 45,
  wrapAt = 9999,
  transitionMs = 650
}) {
  const isResolved = typeof value === 'number' && Number.isFinite(value)
  const [display, setDisplay] = useState(isResolved ? value : step)
  const displayRef = useRef(display)
  const rafRef = useRef(null)
  const timerRef = useRef(null)

  useEffect(() => {
    displayRef.current = display
  }, [display])

  useEffect(() => {
    // Clean up any running animations first
    if (timerRef.current) {
      clearInterval(timerRef.current)
      timerRef.current = null
    }
    if (rafRef.current) {
      cancelAnimationFrame(rafRef.current)
      rafRef.current = null
    }

    if (!isResolved) {
      // Keep smoothly counting upward until the real number arrives
      timerRef.current = setInterval(() => {
        setDisplay((prev) => {
          const next = prev + step
          return next > wrapAt ? step : next
        })
      }, intervalMs)

      return () => {
        if (timerRef.current) {
          clearInterval(timerRef.current)
          timerRef.current = null
        }
      }
    }

    // Real value arrived: ease smoothly from current display value to exact real value
    const startVal = displayRef.current
    const targetVal = value
    if (startVal === targetVal) return

    const startTime = performance.now()
    const easeOutCubic = (t) => 1 - Math.pow(1 - t, 3)

    const tick = (now) => {
      const elapsed = now - startTime
      const progress = Math.min(1, elapsed / transitionMs)
      const eased = easeOutCubic(progress)
      const current = Math.round(startVal + (targetVal - startVal) * eased)
      setDisplay(current)

      if (progress < 1) {
        rafRef.current = requestAnimationFrame(tick)
      } else {
        setDisplay(targetVal)
      }
    }

    rafRef.current = requestAnimationFrame(tick)

    return () => {
      if (rafRef.current) {
        cancelAnimationFrame(rafRef.current)
        rafRef.current = null
      }
    }
  }, [isResolved, value, step, intervalMs, wrapAt, transitionMs])

  return (
    <span
      style={{
        fontVariantNumeric: 'tabular-nums',
        opacity: isResolved ? 1 : 0.78,
        transition: 'opacity 0.25s ease'
      }}
    >
      {display.toLocaleString('en-US')}
    </span>
  )
}
