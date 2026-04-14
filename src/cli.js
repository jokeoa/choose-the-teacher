'use strict'

const fs = require('fs')
const path = require('path')
const readline = require('readline/promises')
const { stdin, stdout } = require('process')

const { buildCache, isCacheFresh, loadCache } = require('./build-cache')
const { resolveQuery } = require('./search')
const { renderResults } = require('./format')

const ART_PATH = path.resolve(__dirname, '..', 'samples', 'art.js')

const loadArt = () => {
  try {
    return fs.readFileSync(ART_PATH, 'utf8').replace(/\s+$/, '')
  } catch {
    return ''
  }
}

const colorize = (text, code) => {
  const tty = Boolean(stdout && stdout.isTTY) || Boolean(process.env.FORCE_COLOR)
  if (!tty || process.env.NO_COLOR) return text
  return `${code}${text}\x1b[0m`
}

const renderArtFooter = () => {
  const art = loadArt()
  if (!art) return ''
  const dim = colorize(art, '\x1b[2m\x1b[38;5;244m')
  const sig = colorize('— by @jokeoa', '\x1b[2m\x1b[3m')
  return `\n${dim}\n${sig}\n`
}

async function ensureCache() {
  if (isCacheFresh()) return loadCache()
  stdout.write('Building cache from samples/output.js...\n')
  const stats = buildCache()
  stdout.write(
    `Cache ready: ${stats.teachers} teachers, ${stats.disciplines} disciplines.\n\n`,
  )
  return loadCache()
}

async function run() {
  const { teachers, indexes } = await ensureCache()
  const rl = readline.createInterface({ input: stdin, output: stdout })
  stdout.write('Type a discipline or teacher name (empty line or Ctrl-C to quit).\n')
  stdout.write('Optional group filter: append " @GROUP" — e.g. "Linear Algebra @SE-2509".\n')
  stdout.write(renderArtFooter())

  try {
    while (true) {
      const query = (await rl.question('\n> ')).trim()
      if (!query) break
      const resolved = resolveQuery(teachers, indexes, query)
      stdout.write(`\n${renderResults(resolved, query)}\n`)
    }
  } catch (error) {
    if (error && error.code === 'ERR_USE_AFTER_CLOSE') return
    throw error
  } finally {
    rl.close()
  }
}

module.exports = { run }

if (require.main === module) {
  run().catch((error) => {
    process.stderr.write(`Fatal: ${error.message}\n`)
    process.exit(1)
  })
}
