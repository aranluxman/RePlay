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
| `src/hero/loopScene.ts` | The three.js particle loop in the hero |
| `src/components/Demo.tsx` | The animated MacBook demo (one clock drives everything) |
| `src/components/Sections.tsx` | How it works, Features, Use cases |
| `src/components/Install.tsx` | Install steps and FAQ |

Note: Rayden's stylesheet defines its own `sm`/`md`/`lg` breakpoints (320/600/1136px), so this site uses
`tab:` (640px), `mid:` (768px) and `wide:` (1024px) for its own layout.
