import { Nav } from './components/Nav'
import { Hero } from './components/Hero'
import { Story } from './components/Story'
import { Playground } from './components/Playground'
import { Demo } from './components/Demo'
import { Features, UseCases } from './components/Sections'
import { FAQ, Install } from './components/Install'
import { FinalCTA, Footer } from './components/Closing'
import { Ambient } from './components/ui'
import { ChatBot } from './chat/ChatBot'
import { useGlassSheen, useRevealAll } from './lib/hooks'

export default function App() {
  useRevealAll()
  useGlassSheen()
  return (
    <>
      <a
        href="#main"
        className="sr-only rounded-lg bg-white px-4 py-2 font-medium text-ink-950 focus:not-sr-only focus:fixed focus:left-4 focus:top-4 focus:z-[70]"
      >
        Skip to content
      </a>
      <Ambient />
      <Nav />
      <main id="main" className="relative">
        <Hero />
        <Story />
        <Playground />
        <Demo />
        <Features />
        <UseCases />
        <Install />
        <FAQ />
        <FinalCTA />
      </main>
      <Footer />
      <ChatBot />
    </>
  )
}
