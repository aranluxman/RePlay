import { Nav } from './components/Nav'
import { Hero } from './components/Hero'
import { Demo } from './components/Demo'
import { Features, HowItWorks, UseCases } from './components/Sections'
import { FAQ, Install } from './components/Install'
import { FinalCTA, Footer } from './components/Closing'
import { useRevealAll } from './lib/hooks'

export default function App() {
  useRevealAll()
  return (
    <>
      <a
        href="#main"
        className="sr-only rounded-lg bg-white px-4 py-2 font-medium text-ink-950 focus:not-sr-only focus:fixed focus:left-4 focus:top-4 focus:z-[60]"
      >
        Skip to content
      </a>
      <Nav />
      <main id="main">
        <div className="rayden-dark">
          <Hero />
          <Demo />
          <HowItWorks />
          <Features />
          <UseCases />
        </div>
        <Install />
        <FAQ />
        <div className="rayden-dark">
          <FinalCTA />
        </div>
      </main>
      <div className="rayden-dark">
        <Footer />
      </div>
    </>
  )
}
