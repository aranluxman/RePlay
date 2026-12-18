import { DOWNLOAD_URL, GITHUB_URL, RELEASES_URL } from '../config'
import { Download, Github } from './Icons'
import { Btn, GlassCard } from './ui'

export function FinalCTA() {
  return (
    <section className="relative isolate overflow-hidden px-5 py-28 tab:px-8 tab:py-36">
      <div className="loop-glow pointer-events-none absolute left-1/2 top-1/2 -z-10 size-[46rem] -translate-x-1/2 -translate-y-1/2 rounded-full blur-3xl" aria-hidden />
      <GlassCard tilt={4} className="mx-auto max-w-4xl rounded-[40px] px-6 py-16 text-center tab:px-12 tab:py-20">
        <img
          src="/app-icon.png"
          alt="RePlay app icon"
          width={136}
          height={136}
          className="reveal mx-auto size-28 drop-shadow-[0_24px_48px_rgba(235,83,147,.45)] tab:size-32"
        />
        <h2 className="display reveal mx-auto mt-10 max-w-3xl text-[clamp(2.6rem,7vw,5rem)]">
          Stop doing it <span className="text-loop">twice.</span>
        </h2>
        <p className="lede reveal mx-auto mt-5 max-w-md text-[1.15rem] text-mist-400">
          Free forever. No account, no ads, nothing to sign up for.
        </p>
        <div className="reveal mt-10 flex flex-col items-center justify-center gap-3 tab:flex-row">
          <Btn href={DOWNLOAD_URL} size="lg" icon={<Download className="size-5" strokeWidth={2.2} />}>
            Download for Mac
          </Btn>
          <Btn href={RELEASES_URL} variant="glass" size="lg">
            All versions
          </Btn>
        </div>
        <p className="mt-6 text-[0.9rem] text-mist-500">macOS 13 Ventura or later · Apple Silicon and Intel</p>
      </GlassCard>
    </section>
  )
}

export function Footer() {
  return (
    <footer className="relative border-t border-white/[0.06] px-5 py-10 tab:px-8">
      <div className="mx-auto flex max-w-6xl flex-col items-center justify-between gap-5 text-[0.9rem] text-mist-500 tab:flex-row">
        <div className="flex items-center gap-3">
          <img src="/app-icon-256.png" alt="" className="size-6 rounded-md" />
          <span>
            RePlay · Made by <span className="text-mist-200">Intelligent Automations</span>
          </span>
        </div>
        <div className="flex items-center gap-6">
          <a href={GITHUB_URL} className="inline-flex items-center gap-2 transition-colors hover:text-mist-50">
            <Github className="size-4" /> GitHub
          </a>
          <a href={`${GITHUB_URL}/blob/HEAD/LICENSE`} className="transition-colors hover:text-mist-50">
            MIT License
          </a>
        </div>
      </div>
      <p className="mx-auto mt-6 max-w-6xl text-center text-[0.8rem] text-mist-500/80 tab:text-left">
        Mac, MacBook and macOS are trademarks of Apple Inc. RePlay is an independent app and isn't affiliated with Apple.
      </p>
    </footer>
  )
}
