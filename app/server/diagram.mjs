import { readFile } from 'node:fs/promises'
import { models } from './config.mjs'
import { DiagramError, generateDiagram, validateDiagramInput } from '../shared/diagram.mjs'

export { applyPatch, DiagramError, validateState } from '../shared/diagram.mjs'
const director = await readFile(new URL('./director.txt', import.meta.url), 'utf8')

export async function requestDiagram(input, options = {}) {
  validateDiagramInput(input, models)
  const apiKey = options.apiKey ?? process.env.FIREWORKS_API_KEY
  if (!apiKey) throw new DiagramError('Set FIREWORKS_API_KEY in app/.env, then restart the server.', 503, 'NOT_CONFIGURED')
  return generateDiagram(input, { ...options, apiKey, director, model: models[input.model].model })
}
