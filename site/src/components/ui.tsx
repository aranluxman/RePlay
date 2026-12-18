import { useLayoutEffect, useRef, useState, type CSSProperties, type ReactNode } from 'react'
import { useMagnetic, useTilt } from '../lib/hooks'
import { d } from '../lib/style'

type BtnProps = {
  href?: string
  onClick?: () => void
  variant?: 'prime' | 'glass'
  size?: 'sm' | 'md' | 'lg'
  icon?: ReactNode
  children: ReactNode
  className?: string
  'aria-label'?: string
}

/** Liquid-glass button with a magnetic pull. Renders <a> when href is given. */
export function Btn({ href, onClick, variant = 'prime', size = 'md', icon, children, className = '', ...rest }: BtnProps) {
  const ref = useMagnetic<HTMLAnchorElement & HTMLButtonElement>(size === 'sm' ? 0.18 : 0.26)
  const cls = `btn ${variant === 'prime' ? 'btn-prime' : 'btn-glass lg'} ${size === 'lg' ? 'btn-lg' : size === 'sm' ? 'btn-sm' : ''} ${className}`
  const inner = (
    <>
      {icon && <span className="-ml-0.5 flex size-[1.15em] items-center justify-center">{icon}</span>}
      <span>{children}</span>
    </>
  )
  return href ? (
    <a ref={ref} href={href} className={cls} {...rest}>
      {inner}
    </a>
  ) : (
    <button ref={ref} type="button" onClick={onClick} className={cls} {...rest}>
      {inner}
    </button>
  )
}

/** Apple-style segmented control with a sliding glass thumb. */
export function Segmented<T extends string>({
  value,
  onChange,
  options,
  label,
}: {
  value: T
  onChange: (v: T) => void
  options: { value: T; label: string }[]
  label: string
}) {
  const wrap = useRef<HTMLDivElement>(null)
  const [thumb, setThumb] = useState({ left: 4, top: 4, width: 0, height: 0 })
  useLayoutEffect(() => {
    const measure = () => {
      const btn = wrap.current?.querySelector<HTMLButtonElement>(`button[data-v="${value}"]`)
      if (btn) setThumb({ left: btn.offsetLeft, top: btn.offsetTop, width: btn.offsetWidth, height: btn.offsetHeight })
    }
    measure()
    const ro = new ResizeObserver(measure)
    if (wrap.current) ro.observe(wrap.current)
    return () => ro.disconnect()
  }, [value])
  return (
    <div ref={wrap} className="seg" role="group" aria-label={label}>
      <span className="seg__thumb" style={{ left: thumb.left, top: thumb.top, width: thumb.width, height: thumb.height, bottom: 'auto' }} aria-hidden />
      {options.map((o) => (
        <button key={o.value} type="button" data-v={o.value} aria-pressed={o.value === value} onClick={() => onChange(o.value)}>
          {o.label}
        </button>
      ))}
    </div>
  )
}

/** Glass card that tilts toward the pointer. */
export function GlassCard({
  children,
  className = '',
  style,
  tilt = 5,
  as: Tag = 'div',
}: {
  children: ReactNode
  className?: string
  style?: CSSProperties
  tilt?: number
  as?: 'div' | 'li'
}) {
  const ref = useTilt<HTMLDivElement & HTMLLIElement>(tilt)
  return (
    <Tag ref={ref} className={`lg tilt ${className}`} style={style}>
      {children}
    </Tag>
  )
}

export function SectionHead({
  eyebrow,
  title,
  muted,
  body,
  center = false,
}: {
  eyebrow: string
  title: ReactNode
  muted?: ReactNode
  body?: ReactNode
  center?: boolean
}) {
  return (
    <div className={center ? 'mx-auto max-w-3xl text-center' : 'max-w-2xl'}>
      <p className={`eyebrow reveal inline-flex items-center gap-2 text-coral ${center ? 'justify-center' : ''}`}>
        <span className="loop-line inline-block h-px w-6" aria-hidden />
        {eyebrow}
      </p>
      <h2 className="headline reveal mt-4 text-[clamp(2.2rem,5.2vw,3.9rem)]" style={d(60)}>
        {title}
        {muted && (
          <>
            <br />
            <span className="text-mist-500">{muted}</span>
          </>
        )}
      </h2>
      {body && (
        <p className={`lede reveal mt-5 max-w-xl text-[1.1rem] text-mist-400 ${center ? 'mx-auto' : ''}`} style={d(120)}>
          {body}
        </p>
      )}
    </div>
  )
}

/** Fixed night backdrop: drifting aurora + grain + a pointer spotlight. */
export function Ambient() {
  return (
    <>
      <div className="aurora" aria-hidden>
        <div className="aurora__blob aurora__blob--a" />
        <div className="aurora__blob aurora__blob--b" />
        <div className="aurora__blob aurora__blob--c" />
        <div className="aurora__grain" />
      </div>
      <div className="spotlight" aria-hidden />
    </>
  )
}
