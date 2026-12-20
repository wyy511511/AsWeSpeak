import { models } from './config.mjs'

export const languages = {
  en: 'English', zh: 'Simplified Chinese', es: 'Spanish', fr: 'French', de: 'German',
  ja: 'Japanese', ko: 'Korean', pt: 'Portuguese', hi: 'Hindi',
}
const cache = new Map()

function termsForState(state) {
  const terms = new Set()
  const add = (value) => { if (typeof value === 'string' && value) terms.add(value) }
  for (const [key, value] of Object.entries(state)) {
    if (key === 'canvas.title' || key === 'canvas.unit') add(value)
    if (key.startsWith('geo.')) { add(key.slice(4)); add(value) }
    else if (key.startsWith('node.')) { add(key.slice(5)); add(value) }
    else if (key.startsWith('metric.')) { add(key.slice(7)); add(value) }
    else if (key.startsWith('series.')) {
      const parts = key.split('.')
      add(parts[1]); add(parts.slice(2).join('.')); add(value)
    } else if (key.includes('>')) {
      const [from, to] = key.split('>')
      add(from); add(to); add(value)
    } else if (key.includes('.')) {
      const parts = key.split('.')
      add(parts[0]); add(parts.slice(1).join('.')); add(value)
    }
  }
  add('Category'); add('Reported values')
  return [...terms].slice(0, 400)
}

function parseJson(content) {
  const clean = content.trim().replace(/^```(?:json)?\s*/i, '').replace(/\s*```$/, '')
  return JSON.parse(clean)
}

export async function translateAudienceView(store, input, options = {}) {
  const language = input.language || 'en'
  if (!Object.hasOwn(languages, language)) throw new Error('Unsupported language')
  const sequence = Number.isInteger(input.sequence) && input.sequence >= 0 ? input.sequence : Infinity
  const events = await store.read(input.sessionId, sequence)
  const latest = events.at(-1)
  const resolvedSequence = latest?.sequence || 0
  const texts = events.map((event) => event.input.text)
  const state = latest?.result.state || {}
  if (language === 'en' || !events.length) return { language, sequence: resolvedSequence, texts, labels: {} }
  const cacheKey = `${input.sessionId}:${language}:${resolvedSequence}`
  if (cache.has(cacheKey)) return cache.get(cacheKey)
  const apiKey = options.apiKey ?? process.env.FIREWORKS_API_KEY
  if (!apiKey) throw new Error('Translation is not configured')
  const terms = termsForState(state)
  const fetchImpl = options.fetchImpl ?? fetch
  const response = await fetchImpl('https://api.fireworks.ai/inference/v1/chat/completions', {
    method: 'POST',
    headers: { 'Content-Type': 'application/json', Authorization: `Bearer ${apiKey}` },
    signal: AbortSignal.timeout(30000),
    body: JSON.stringify({
      model: process.env.TRANSLATION_MODEL || models['deepseek-1214-ultra'].model,
      temperature: 0,
      max_tokens: 4000,
      reasoning_effort: 'none',
      stream: false,
      response_format: { type: 'json_object' },
      messages: [
        { role: 'system', content: `Translate a live presentation for a listener into ${languages[language]}. Return exactly one JSON object {"texts":[...],"labels":{...}}. Translate every transcript text in the same order and every provided term as a labels entry. Keep the exact array length. Preserve numbers, units, code, and technical meaning. Use concise natural labels suitable for a diagram. Do not explain or add content.` },
        { role: 'user', content: JSON.stringify({ texts, terms }) },
      ],
    }),
  })
  if (!response.ok) throw new Error(`Translation provider HTTP ${response.status}`)
  const payload = await response.json()
  const translated = parseJson(payload.choices?.[0]?.message?.content || '')
  if (!Array.isArray(translated.texts) || translated.texts.length !== texts.length || translated.texts.some((text) => typeof text !== 'string')) {
    throw new Error('Invalid translated transcript')
  }
  const labels = {}
  for (const term of terms) labels[term] = typeof translated.labels?.[term] === 'string' ? translated.labels[term] : term
  const result = { language, sequence: resolvedSequence, texts: translated.texts, labels }
  cache.set(cacheKey, result)
  if (cache.size > 100) cache.delete(cache.keys().next().value)
  return result
}
