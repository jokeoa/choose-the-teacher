'use strict'

const { run, runBatchMode, parseArgs } = require('./src/cli')

const args = parseArgs(process.argv)
const task = args.mode === 'batch' ? runBatchMode(args.requestPath) : run()

task.catch((error) => {
  process.stderr.write(`Fatal: ${error.message}\n`)
  process.exit(1)
})
