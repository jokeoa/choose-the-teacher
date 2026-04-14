'use strict'

const fs = require('fs')
const path = require('path')
const crypto = require('crypto')

const { extractPayload, findTrimesterNode } = require('./parse-rsc')
const {
  flattenTrimesterRows,
  mergeTeachers,
  joinRatings,
  buildIndexes,
} = require('./normalize')

const ROOT = path.resolve(__dirname, '..')
const SOURCE = path.join(ROOT, 'samples', 'output.js')
const DATA_DIR = path.join(ROOT, 'data')
const TEACHERS_FILE = path.join(DATA_DIR, 'teachers.json')
const INDEXES_FILE = path.join(DATA_DIR, 'indexes.json')

function hashFile(filePath) {
  const contents = fs.readFileSync(filePath)
  return crypto.createHash('sha256').update(contents).digest('hex')
}

function ensureDir(dir) {
  if (!fs.existsSync(dir)) fs.mkdirSync(dir, { recursive: true })
}

function buildCache() {
  const raw = fs.readFileSync(SOURCE, 'utf8')
  const payload = extractPayload(raw)
  const node = findTrimesterNode(payload)
  const flat = flattenTrimesterRows(node.trimestersData)
  const merged = mergeTeachers(flat)
  const teachers = joinRatings(merged, node.approvedProfessors || [])
  const indexes = buildIndexes(teachers)

  ensureDir(DATA_DIR)
  fs.writeFileSync(TEACHERS_FILE, JSON.stringify(teachers, null, 2))
  fs.writeFileSync(
    INDEXES_FILE,
    JSON.stringify(
      {
        ...indexes,
        builtAt: new Date().toISOString(),
        sourceHash: hashFile(SOURCE),
      },
      null,
      2,
    ),
  )
  return {
    teachers: teachers.length,
    disciplines: indexes.disciplineList.length,
  }
}

function isCacheFresh() {
  if (!fs.existsSync(TEACHERS_FILE) || !fs.existsSync(INDEXES_FILE)) return false
  try {
    const meta = JSON.parse(fs.readFileSync(INDEXES_FILE, 'utf8'))
    return meta.sourceHash === hashFile(SOURCE)
  } catch {
    return false
  }
}

function loadCache() {
  const teachers = JSON.parse(fs.readFileSync(TEACHERS_FILE, 'utf8'))
  const indexes = JSON.parse(fs.readFileSync(INDEXES_FILE, 'utf8'))
  return { teachers, indexes }
}

module.exports = {
  buildCache,
  isCacheFresh,
  loadCache,
  TEACHERS_FILE,
  INDEXES_FILE,
}

if (require.main === module) {
  const stats = buildCache()
  process.stdout.write(
    `built cache: ${stats.teachers} teachers, ${stats.disciplines} disciplines\n`,
  )
}
