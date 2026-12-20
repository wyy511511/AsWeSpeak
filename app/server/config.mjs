import dotenv from 'dotenv'
import path from 'node:path'
import { fileURLToPath } from 'node:url'

const appRoot = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..')
for (const file of ['app/.env', '.env', 'Speak10/.env']) {
  dotenv.config({ path: path.join(appRoot, '..', file) })
}

export const models = {
  'kimi-k3p1-pro-ultra': {
    label: 'Kimi K3.1 Pro Ultra',
    model: process.env.KIMI_MODEL || 'accounts/fireworks/routers/kimi-k3p1-pro-ultrafast',
  },
  'deepseek-1214-ultra': {
    label: 'DeepSeek V4.1 Flash Ultra',
    model: process.env.DEEPSEEK_MODEL || 'accounts/fireworks/routers/deepseek-v4p1-flash-1214-ultrafast',
  },
}

export const publicModels = Object.entries(models).map(([id, value]) => ({ id, label: value.label }))
