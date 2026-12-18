# RePlay website

The download page for RePlay, built with React, Vite, Tailwind CSS v4, Rayden UI and three.js.

## Run it

```bash
npm install
npm run dev
```

## Deploy on Cloudflare Pages

Connect the `aranluxman/RePlay` repo, then use:

| Setting | Value |
| --- | --- |
| Root directory | `site` |
| Build command | `npm run build` |
| Build output directory | `dist` |

## Where things live

| File | What it is |
| --- | --- |
| `src/config.ts` | Download and GitHub links. The download link always points at the newest release's `RePlay.zip`. |
| `src/index.css` | Design tokens and the liquid-glass system (`.lg`, buttons, segmented control, aurora). Component classes sit in `@layer components` so Tailwind utilities can override them. |
| `src/components/ui.tsx` | Shared pieces: magnetic `Btn`, `Segmented`, tilting `GlassCard`, `SectionHead`, `Ambient` backdrop |
| `src/lib/hooks.ts` | Reveal-on-scroll, pointer sheen, springs, magnetic/tilt, scroll progress |
| `src/hero/loopScene.ts` | The three.js hero: particle loop, fresnel glass tube and beads, pointer dodge, scroll scatter |
| `src/components/Story.tsx` | Pinned, scroll-scrubbed "Record → Replay → Loop" story |
| `src/components/Playground.tsx` | In-browser mini RePlay (F8/F9/F10, or R/P/S, Esc×3) |
| `src/components/Demo.tsx` | The animated MacBook demo (one clock drives everything) |
| `src/components/Sections.tsx` | Features and Use cases |
| `src/components/Install.tsx` | Install steps and FAQ |
| `src/components/FirstOpen.tsx` | "Open Anyway" steps, shared by the install guide and the download dialog |
| `src/chat/` | The offline help chat: `knowledge.ts` (answers), `matcher.ts` (scoring), `ChatBot.tsx` (UI) |

Note: Rayden's stylesheet defines its own `sm`/`md`/`lg` breakpoints (320/600/1136px), so this site uses
`tab:` (640px), `mid:` (768px) and `wide:` (1024px) for its own layout.
