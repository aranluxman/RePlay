import type { CSSProperties } from 'react'

/** Stagger delay for .reveal elements */
export const d = (ms: number) => ({ '--d': `${ms}ms` }) as CSSProperties
