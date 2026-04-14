'use strict'

const { run } = require('./src/cli')

run().catch((error) => {
  process.stderr.write(`Fatal: ${error.message}\n`)
  process.exit(1)
})
