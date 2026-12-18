import { useEffect, useRef, useState } from 'react'
import { downloadIcon } from '@raydenui/ui/icons'
import { Button } from '@raydenui/ui'
import { DOWNLOAD_URL } from '../config'
import { DownloadGuide } from './FirstOpen'
import { useReducedMotion } from '../lib/hooks'
import type { LoopScene } from '../hero/loopScene'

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
      }
      window.addEventListener('pointermove', onMove, { passive: true })

      const onScroll = () => s.setScroll(Math.min(1, window.scrollY / window.innerHeight))
      window.addEventListener('scroll', onScroll, { passive: true })
      onScroll()
      s.start()

      cleanups.push(() => {
        io.disconnect()
        document.removeEventListener('visibilitychange', onVis)
        window.removeEventListener('pointermove', onMove)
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
      <div className="loop-glow pointer-events-none absolute inset-[8%] rounded-full blur-2xl" aria-hidden />
      {failed ? (
        <img src="/app-icon.png" alt="" className="relative mx-auto mt-[12%] w-[72%] drop-shadow-2xl" />
      ) : (
        <canvas
          ref={canvas}
          aria-hidden
          className={`relative block size-full transition-opacity duration-1000 ${ready ? 'opacity-100' : 'opacity-0'}`}
        />
      )}
    </div>
  )
}

export function Hero() {
  return (
    <section id="top" className="relative isolate overflow-hidden pb-20 pt-28 tab:pt-32 wide:pb-28 wide:pt-36">
      {/* faint grid horizon, like a desk under a lamp */}
      <div
        aria-hidden
        className="pointer-events-none absolute inset-0 -z-10 opacity-[0.35] [background-image:linear-gradient(rgba(255,255,255,.045)_1px,transparent_1px),linear-gradient(90deg,rgba(255,255,255,.045)_1px,transparent_1px)] [background-size:56px_56px] [mask-image:radial-gradient(70%_60%_at_65%_40%,#000_10%,transparent_75%)]"
      />
      <div className="mx-auto grid max-w-6xl items-center gap-6 px-5 tab:px-8 wide:grid-cols-[1.25fr_1fr] wide:gap-2">
        <div className="relative z-10 order-2 wide:order-1">
          <p className="eyebrow mb-6 inline-flex items-center gap-2 text-mist-400">
            <span className="loop-line inline-block h-px w-8" aria-hidden />
            Free menu bar app for Mac
          </p>
          <h1 className="display text-[clamp(2.8rem,7.2vw,5.4rem)] text-mist-50">
            Do it once.
            <br />
            <span className="text-mist-500">RePlay does it forever.</span>
          </h1>
          <p className="lede mt-7 max-w-[34rem] text-[1.15rem] text-mist-400 tab:text-[1.25rem]">
            Press <kbd className="keycap keycap-sm align-[2px]">F8</kbd> and RePlay records every click, drag and
            keystroke. Press <kbd className="keycap keycap-sm align-[2px]">F9</kbd> and your Mac does it all again, once,
            25 times, or on a loop while you get a snack.
          </p>
          <div className="mt-9 flex flex-col gap-3 tab:flex-row tab:items-center">
            <Button as="a" href={DOWNLOAD_URL} variant="primary" size="lg" icon={downloadIcon} iconPosition="leading">
              Download for Mac
            </Button>
            <Button as="a" href="#install" variant="grey" appearance="outlined" size="lg">
              How to install
            </Button>
          </div>
          <DownloadGuide />
          <ul className="mt-5 flex flex-wrap gap-x-6 gap-y-2 text-[0.9rem] text-mist-500">
            {['Free and open source', 'macOS 13 Ventura or later', 'Apple Silicon and Intel'].map((t) => (
              <li key={t} className="flex items-center gap-2">
                <span className="loop-line size-1.5 rounded-full" aria-hidden />
                {t}
              </li>
            ))}
          </ul>
        </div>
        <div className="order-1 mx-auto w-full max-w-[22rem] tab:max-w-[30rem] wide:order-2 wide:max-w-none">
          <LoopCanvas />
        </div>
      </div>
    </section>
  )
}
