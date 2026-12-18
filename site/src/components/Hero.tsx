import { useEffect, useRef, useState } from 'react'
import { DOWNLOAD_URL } from '../config'
import { useReducedMotion } from '../lib/hooks'
import type { LoopScene } from '../hero/loopScene'
import { Btn} from './ui'
import { d } from '../lib/style'
import { Download } from './Icons'
import { DownloadGuide } from './FirstOpen'

function LoopCanvas() {
  const wrap = useRef<HTMLDivElement>(null)
  const canvas = useRef<HTMLCanvasElement>(null)
  const reduced = useReducedMotion()
  const [failed, setFailed] = useState(false)
  const [ready, setReady] = useState(false)

  useEffect(() => {
    let scene: LoopScene | undefined
    let cancelled = false
    const cleanups: (() => void)[] = []

    import('../hero/loopScene').then(({ createLoopScene, webglAvailable }) => {
      if (cancelled || !canvas.current || !wrap.current) return
      if (!webglAvailable()) return setFailed(true)
      try {
        scene = createLoopScene(canvas.current, { reducedMotion: reduced, small: window.innerWidth < 720 })
      } catch {
        return setFailed(true)
      }
      setReady(true)
      const s = scene
      const c = canvas.current

      // Only render while the hero is on screen and the tab is visible.
      let visible = true
      const io = new IntersectionObserver(([e]) => {
        visible = e.isIntersecting
        if (visible && !document.hidden) s.start()
        else s.stop()
      })
      io.observe(wrap.current)
      const onVis = () => (document.hidden || !visible ? s.stop() : s.start())
      document.addEventListener('visibilitychange', onVis)

      const onMove = (e: PointerEvent) => {
        s.setPointer((e.clientX / window.innerWidth) * 2 - 1, (e.clientY / window.innerHeight) * 2 - 1)
        const r = c.getBoundingClientRect()
        const nx = ((e.clientX - r.left) / r.width) * 2 - 1
        const ny = ((e.clientY - r.top) / r.height) * 2 - 1
        s.setDodge(nx, ny, Math.abs(nx) < 1.1 && Math.abs(ny) < 1.1)
      }
      const onLeave = () => s.setDodge(0, 0, false)
      window.addEventListener('pointermove', onMove, { passive: true })
      document.addEventListener('pointerleave', onLeave)

      const onScroll = () => s.setScroll(Math.min(1, window.scrollY / window.innerHeight))
      window.addEventListener('scroll', onScroll, { passive: true })
      onScroll()
      s.start()

      cleanups.push(() => {
        io.disconnect()
        document.removeEventListener('visibilitychange', onVis)
        window.removeEventListener('pointermove', onMove)
        document.removeEventListener('pointerleave', onLeave)
        window.removeEventListener('scroll', onScroll)
      })
    })

    return () => {
      cancelled = true
      cleanups.forEach((c) => c())
      scene?.dispose()
    }
  }, [reduced])

  return (
    <div ref={wrap} className="relative aspect-square w-full">
      <div className="loop-glow pointer-events-none absolute inset-[6%] rounded-full blur-3xl" aria-hidden />
      {failed ? (
        <img src="/app-icon.png" alt="" className="relative mx-auto mt-[12%] w-[72%] drop-shadow-2xl" />
      ) : (
        <canvas
          ref={canvas}
          aria-hidden
          className={`relative block size-full transition-[opacity,transform] duration-[1400ms] ease-[var(--ease-out-soft)] ${ready ? 'scale-100 opacity-100' : 'scale-90 opacity-0'}`}
        />
      )}
    </div>
  )
}

export function Hero() {
  return (
    <section id="top" className="relative isolate overflow-hidden pb-16 pt-28 tab:pt-32 wide:min-h-[100svh] wide:pb-24 wide:pt-32">
      <div className="mx-auto grid max-w-7xl items-center gap-4 px-5 tab:px-8 wide:grid-cols-[1.1fr_1fr] wide:gap-0">
        <div className="relative z-10 order-2 wide:order-1">
          <p className="reveal lg inline-flex items-center gap-2.5 rounded-full py-1.5 pl-1.5 pr-4 text-[0.85rem] font-medium text-mist-200">
            <span className="rounded-full bg-white/10 px-2.5 py-0.5 text-[0.75rem] font-semibold text-coral">Free</span>
            <span>Menu bar app for macOS 13+</span>
          </p>
          <h1 className="display reveal mt-7 text-[clamp(3rem,7.6vw,6.2rem)] text-mist-50" style={d(60)}>
            Do it once.
            <br />
            <span className="text-loop">RePlay</span> does it
            <br />
            <span className="text-mist-500">forever.</span>
          </h1>
          <p className="lede reveal mt-7 max-w-[34rem] text-[1.15rem] text-mist-400 tab:text-[1.25rem]" style={d(120)}>
            Press <kbd className="keycap keycap-sm align-[2px]">F8</kbd> and RePlay records every click, drag and
            keystroke. Press <kbd className="keycap keycap-sm align-[2px]">F9</kbd> and your Mac does it all again: once,
            25 times, or on a loop while you get a snack.
          </p>
          <div className="reveal mt-9 flex flex-col gap-3 tab:flex-row tab:items-center" style={d(180)}>
            <Btn href={DOWNLOAD_URL} size="lg" icon={<Download className="size-5" strokeWidth={2.2} />}>
              Download for Mac
            </Btn>
            <Btn href="#try" variant="glass" size="lg">
              Try it in your browser
            </Btn>
          </div>
          <DownloadGuide />
          <ul className="reveal mt-5 flex flex-wrap gap-x-6 gap-y-2 text-[0.9rem] text-mist-500" style={d(240)}>
            {['Free and open source', 'No account, no internet', 'Apple Silicon and Intel'].map((t) => (
              <li key={t} className="flex items-center gap-2">
                <span className="loop-line size-1.5 rounded-full" aria-hidden />
                {t}
              </li>
            ))}
          </ul>
        </div>
        <div className="order-1 mx-auto w-full max-w-[24rem] tab:max-w-[32rem] wide:order-2 wide:-mr-10 wide:max-w-none">
          <LoopCanvas />
        </div>
      </div>
      <a
        href="#story"
        aria-label="Scroll to learn more"
        className="absolute bottom-6 left-1/2 hidden -translate-x-1/2 flex-col items-center gap-2 text-[0.75rem] font-medium uppercase tracking-[0.18em] text-mist-500 transition-colors hover:text-mist-200 wide:flex"
      >
        Scroll
        <span className="relative h-9 w-[1.5px] overflow-hidden rounded-full bg-white/10">
          <span className="scrollcue loop-line absolute inset-x-0 top-0 h-1/2" />
        </span>
      </a>
      <style>{`.scrollcue{animation:scrollcue 2.2s ease-in-out infinite}@keyframes scrollcue{0%{transform:translateY(-100%)}100%{transform:translateY(200%)}}`}</style>
    </section>
  )
}
