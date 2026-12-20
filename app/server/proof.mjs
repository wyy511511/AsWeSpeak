import { execFile } from 'node:child_process'
import path from 'node:path'
import { promisify } from 'node:util'

const exec = promisify(execFile)

export function createProofPublisher({ repoRoot, enabled = process.env.GIT_PROOF_PUSH === 'true' }) {
  let queue = Promise.resolve()

  async function commitAndPush(event) {
    const relative = path.join('app', 'data', 'sessions', `${event.sessionId}.jsonl`)
    const options = { cwd: repoRoot, timeout: 30000 }
    await exec('git', ['add', '--', relative], options)
    await exec('git', ['commit', '-m', `Record session ${event.sessionId.slice(0, 8)} update ${event.sequence}`], options)
    await exec('git', ['push', 'origin', 'HEAD'], options)
    console.log(`GitHub proof pushed: session ${event.sessionId.slice(0, 8)}, update ${event.sequence}`)
  }

  return {
    enabled,
    publish(event) {
      if (!enabled) return
      queue = queue.then(() => commitAndPush(event)).catch((error) => {
        console.error(`GitHub proof failed for session ${event.sessionId.slice(0, 8)} update ${event.sequence}:`, error.message)
      })
      return queue
    },
    flush() { return queue },
  }
}
