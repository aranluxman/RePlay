import type { SVGProps } from 'react'

type P = SVGProps<SVGSVGElement>
const base = (p: P) => ({
  width: 24,
  height: 24,
  viewBox: '0 0 24 24',
  fill: 'none',
  stroke: 'currentColor',
  strokeWidth: 1.7,
  strokeLinecap: 'round' as const,
  strokeLinejoin: 'round' as const,
  'aria-hidden': true,
  ...p,
})

/** The RePlay mark as used in the menu bar: a clockwise loop with an arrowhead. */
export const LoopMark = (p: P) => (
  <svg {...base(p)}>
    <path d="M18.4 8.2A7.5 7.5 0 1 0 19.5 12" />
    <path d="M14.6 7.4l4.4.9.6-4.4" />
  </svg>
)
export const Download = (p: P) => (
  <svg {...base(p)}>
    <path d="M12 4v11" />
    <path d="M7.5 10.5 12 15l4.5-4.5" />
    <path d="M5 19.5h14" />
  </svg>
)
export const Layers = (p: P) => (
  <svg {...base(p)}>
    <path d="m12 3 9 5-9 5-9-5 9-5Z" />
    <path d="m3 13 9 5 9-5" />
  </svg>
)
export const Table = (p: P) => (
  <svg {...base(p)}>
    <rect x="3.5" y="4.5" width="17" height="15" rx="2.5" />
    <path d="M3.5 9.5h17M3.5 14.5h17M9.5 4.5v15" />
  </svg>
)
export const Beaker = (p: P) => (
  <svg {...base(p)}>
    <path d="M9 3.5h6M10 3.5v5.2L4.8 18a1.8 1.8 0 0 0 1.6 2.6h11.2a1.8 1.8 0 0 0 1.6-2.6L14 8.7V3.5" />
    <path d="M7.5 14.5h9" />
  </svg>
)
export const Gamepad = (p: P) => (
  <svg {...base(p)}>
    <path d="M7 8h10a4 4 0 0 1 3.9 4.9l-.9 3.8a2.4 2.4 0 0 1-4.2 1L14 15.5h-4l-1.8 2.2a2.4 2.4 0 0 1-4.2-1l-.9-3.8A4 4 0 0 1 7 8Z" />
    <path d="M8 11v3M6.5 12.5h3M15.5 12h.01M17.5 13.5h.01" />
  </svg>
)
export const Presentation = (p: P) => (
  <svg {...base(p)}>
    <rect x="3" y="4" width="18" height="12" rx="2" />
    <path d="M12 16v4M8.5 20h7" />
    <path d="m10.5 8 3.5 2-3.5 2V8Z" />
  </svg>
)
export const Sunrise = (p: P) => (
  <svg {...base(p)}>
    <path d="M4 18h16M6.5 18a5.5 5.5 0 0 1 11 0" />
    <path d="M12 4v4M5.2 8.7l1.6 1.6M18.8 8.7l-1.6 1.6M2.5 14h1.5M20 14h1.5" />
  </svg>
)
export const Shield = (p: P) => (
  <svg {...base(p)}>
    <path d="M12 3.5 19 6v5.5c0 4.3-3 7.7-7 9-4-1.3-7-4.7-7-9V6l7-2.5Z" />
    <path d="m9 12 2 2 4-4" />
  </svg>
)
export const Stop = (p: P) => (
  <svg {...base(p)}>
    <rect x="6" y="6" width="12" height="12" rx="2.5" />
  </svg>
)
export const Gauge = (p: P) => (
  <svg {...base(p)}>
    <path d="M4.5 17a8 8 0 1 1 15 0" />
    <path d="m12 13 3.5-4" />
  </svg>
)
export const FileJson = (p: P) => (
  <svg {...base(p)}>
    <path d="M14 3.5H7.5a2 2 0 0 0-2 2v13a2 2 0 0 0 2 2h9a2 2 0 0 0 2-2V8L14 3.5Z" />
    <path d="M14 3.5V8h4.5M10 12.5c-.8 0-1 .5-1 1v.5c0 .5-.3 1-1 1 .7 0 1 .5 1 1v.5c0 .5.2 1 1 1M14 12.5c.8 0 1 .5 1 1v.5c0 .5.3 1 1 1-.7 0-1 .5-1 1v.5c0 .5-.2 1-1 1" />
  </svg>
)
export const Cursor = (p: P) => (
  <svg {...base(p)}>
    <path d="M5 3.5 18.5 10l-5.8 1.9-2 5.9L5 3.5Z" />
  </svg>
)
export const Display = (p: P) => (
  <svg {...base(p)}>
    <rect x="2.5" y="4" width="13" height="9" rx="1.5" />
    <rect x="13.5" y="9" width="8" height="11" rx="1.5" />
    <path d="M7 16.5h4" />
  </svg>
)
export const Github = (p: P) => (
  <svg width={20} height={20} viewBox="0 0 24 24" fill="currentColor" aria-hidden {...p}>
    <path d="M12 2a10 10 0 0 0-3.2 19.5c.5.1.7-.2.7-.5v-1.7c-2.8.6-3.4-1.3-3.4-1.3-.4-1.2-1.1-1.5-1.1-1.5-.9-.6.1-.6.1-.6 1 .1 1.5 1 1.5 1 .9 1.5 2.3 1.1 2.9.8.1-.6.3-1.1.6-1.3-2.2-.3-4.5-1.1-4.5-5 0-1.1.4-2 1-2.7-.1-.3-.4-1.3.1-2.7 0 0 .8-.3 2.7 1a9.4 9.4 0 0 1 5 0c1.9-1.3 2.7-1 2.7-1 .5 1.4.2 2.4.1 2.7.6.7 1 1.6 1 2.7 0 3.9-2.3 4.7-4.5 5 .4.3.7.9.7 1.9V21c0 .3.2.6.7.5A10 10 0 0 0 12 2Z" />
  </svg>
)
