import { KB, type Entry } from './knowledge'

/*
  A tiny offline "search engine" for the chat. No AI, no network:
  normalize the question → score every entry → answer with the best one,
  or admit we don't know and offer suggestions.
*/

const STOP = new Set(
  'a an the is are am be to of in on for and or it its i my me you your do does did can could how what why when where which who this that with at by from so if just please hey hi there replay'.split(' '),
)

/** lowercase, straighten quotes, drop punctuation, collapse spaces */
export function normalize(s: string) {
  return s
    .toLowerCase()
    .replace(/[’‘]/g, "'")
    .replace(/[^a-z0-9'+\s]/g, ' ')
    .replace(/\s+/g, ' ')
    .trim()
}

/** very light stemming so "recordings" matches "recording" and "stopped" matches "stop" */
export function stem(w: string) {
  return w.replace(/(ings|ing|ed|es|s)$/, '').replace(/(.)\1$/, '$1') || w
}

export function tokens(s: string) {
  return normalize(s)
    .split(' ')
    .filter((w) => w && !STOP.has(w))
    .map(stem)
}

/**
 * How well does this entry answer the question? Higher is better; 0 means "no match".
 *
 * @param q       the normalized question, e.g. "why cant i open replay on sequoia"
 * @param qTokens the question's stemmed, stop-word-free tokens, e.g. ["cant", "open", "sequoia"]
 * @param entry   a knowledge entry; entry.keys mixes single words ("blocked") and phrases ("open anyway")
 */
export function scoreEntry(q: string, qTokens: string[], entry: Entry): number {
  const words = new Set(qTokens)
  const padded = ` ${q} `
  let score = 0
  const seen = new Set<string>()

  for (const key of entry.keys) {
    const k = normalize(key)
    if (seen.has(k)) continue
    seen.add(k)
    if (k.includes(' ')) {
      // A phrase is strong evidence; match it on word boundaries in the raw question.
      if (padded.includes(` ${k} `)) score += 3
    } else {
      // A single word counts once, compared stem-to-stem (stop words never match).
      const s = stem(k)
      if (!STOP.has(k) && words.has(s)) score += 1
    }
  }

  // Small bonus when the question echoes the entry's own title words ("how do I stop it").
  const titleHits = tokens(entry.title).filter((t) => words.has(t)).length
  score += titleHits * 0.5

  return score
}

/**
 * Confidence rule: answer if the best entry has a strong score (≥ 2), or at least one solid hit (≥ 1)
 * AND a clear lead over the runner-up. Otherwise we say "not sure" instead of guessing.
 */
export const MIN_SCORE = 1
const STRONG_SCORE = 2
const MIN_LEAD = 0.5

const SMALL_TALK: [RegExp, string][] = [
  [/^(hi|hello|hey|yo|sup|hiya|good (morning|afternoon|evening))\b/, 'Hey! What would you like to know about RePlay?'],
  [/\b(thanks|thank you|thx|ty|cheers|awesome|great|cool)\b/, 'Happy to help! Anything else?'],
  [/\b(bye|goodbye|see ya|later)\b/, 'Bye! Enjoy never doing the same task twice.'],
]

export type Reply =
  | { kind: 'entry'; entry: Entry }
  | { kind: 'text'; text: string }
  | { kind: 'unknown'; suggestions: Entry[] }

export function reply(question: string): Reply {
  const q = normalize(question)
  if (!q) return { kind: 'text', text: 'Ask me anything about RePlay.' }

  const qTokens = tokens(question)
  const ranked = KB.map((entry) => ({ entry, score: scoreEntry(q, qTokens, entry) })).sort((a, b) => b.score - a.score)
  const best = ranked[0]
  const lead = best.score - (ranked[1]?.score ?? 0)

  if (best.score >= STRONG_SCORE || (best.score >= MIN_SCORE && lead >= MIN_LEAD)) return { kind: 'entry', entry: best.entry }

  for (const [re, text] of SMALL_TALK) if (re.test(q) && qTokens.length <= 3) return { kind: 'text', text }

  // Not confident: offer the closest few (or popular ones if nothing matched at all).
  const near = ranked.filter((r) => r.score > 0).slice(0, 3).map((r) => r.entry)
  const fallback = ['download', 'hotkeys', 'notopened'].map((id) => KB.find((e) => e.id === id)!)
  return { kind: 'unknown', suggestions: near.length ? near : fallback }
}

export const byId = (id: string) => KB.find((e) => e.id === id)
