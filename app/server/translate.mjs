import { models } from './config.mjs'
import { languages, translateContent } from '../shared/translate.mjs'

export { languages } from '../shared/translate.mjs'
const cache = new Map()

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
  const translated = await translateContent({ texts, state, language }, {
    apiKey,
    model: process.env.TRANSLATION_MODEL || models['deepseek-1214-ultra'].model,
    fetchImpl: options.fetchImpl,
  })
  const result = { language, sequence: resolvedSequence, ...translated }
  cache.set(cacheKey, result)
  if (cache.size > 100) cache.delete(cache.keys().next().value)
  return result
}
