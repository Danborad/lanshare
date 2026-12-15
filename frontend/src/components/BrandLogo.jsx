import React, { useId } from 'react'

const TILTED_L_GLYPH =
  'M843.68 807.68c-113.344 37.344-334.656 110.016-376 120.32s-84 27.68-108-41.664c0 0-204-602.656-222.656-656S100.16 144.864 142.336 128c97.376-38.88 198.656-88.512 217.344-32 16.704 50.56 194.656 608 194.656 608s209.344-73.664 266.656-89.664 76.992-26.656 92 52S956.992 770.336 843.68 807.68z'

const OUTER_ROUNDED_SQUARE =
  'M852 0 172 0C77.408 0 0 77.408 0 172l0 680c0 94.592 77.408 172 172 172l680 0c94.592 0 172-77.408 172-172L1024 172C1024 77.408 946.592 0 852 0z'

/**
 * LanShare original tilted-L ("歪L") brand mark.
 * - variant="solid": outer rounded square filled with currentColor and tilted L punched out
 * - variant="aurora": tilted L glyph alone with luminous blue→indigo→gold gradient for obsidian dark UI
 */
const BrandLogo = ({ className = 'w-8 h-8', variant = 'solid', sparkle = false }) => {
  const uid = useId().replace(/:/g, '')
  if (variant === 'aurora') {
    const gradId = `ls-aurora-${uid}`
    return (
      <svg
        viewBox="60 60 904 904"
        xmlns="http://www.w3.org/2000/svg"
        className={`flex-shrink-0 ${className}`}
        aria-hidden="true"
      >
        <defs>
          <linearGradient id={gradId} x1="8%" y1="6%" x2="92%" y2="94%">
            <stop offset="0%" stopColor={sparkle ? '#fde047' : '#60a5fa'} />
            <stop offset="50%" stopColor={sparkle ? '#a5b4fc' : '#818cf8'} />
            <stop offset="100%" stopColor={sparkle ? '#60a5fa' : '#facc15'} />
          </linearGradient>
        </defs>
        <path fill={`url(#${gradId})`} d={TILTED_L_GLYPH} />
        {sparkle && (
          <>
            <path
              fill="#fde047"
              opacity="0.95"
              d="M820 140 L832 198 L890 210 L832 222 L820 280 L808 222 L750 210 L808 198 Z"
            />
            <circle cx="716" cy="146" r="24" fill="#93c5fd" opacity="0.85" />
          </>
        )}
      </svg>
    )
  }

  return (
    <svg
      viewBox="0 0 1024 1024"
      xmlns="http://www.w3.org/2000/svg"
      className={`fill-current text-foreground flex-shrink-0 ${className}`}
      aria-hidden="true"
    >
      <path d={`${OUTER_ROUNDED_SQUARE}${TILTED_L_GLYPH}`} />
    </svg>
  )
}

export default BrandLogo
