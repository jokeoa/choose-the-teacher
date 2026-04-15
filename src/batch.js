'use strict'

const fs = require('fs')
const path = require('path')

const { findBestTeacherMatch } = require('./search')

const MEDALS = ['🥇', '🥈', '🥉']
const NAME_COL = 26

const fmt1 = (n) => Number(n).toFixed(1)

const padName = (name) => {
  if (name.length >= NAME_COL) return name
  return name + ' '.repeat(NAME_COL - name.length)
}

function loadRequest(requestPath) {
  const abs = path.resolve(requestPath)
  let raw
  try {
    raw = fs.readFileSync(abs, 'utf8')
  } catch (error) {
    throw new Error(`batch: cannot read ${abs} — ${error.message}`)
  }
  try {
    const parsed = JSON.parse(raw)
    if (!Array.isArray(parsed)) {
      throw new Error('batch: request file must contain a JSON array')
    }
    return parsed
  } catch (error) {
    throw new Error(`batch: failed to parse ${abs} — ${error.message}`)
  }
}

function enrichEntries(entries, teachers) {
  return entries.map((entry) => ({
    ...entry,
    match: findBestTeacherMatch(teachers, entry.name),
  }))
}

function groupInOrder(rows) {
  const order = rows.reduce(
    (acc, r) =>
      acc.includes(r.subject || 'Unknown') ? acc : [...acc, r.subject || 'Unknown'],
    [],
  )
  const buckets = rows.reduce((acc, row) => {
    const key = row.subject || 'Unknown'
    return { ...acc, [key]: [...(acc[key] || []), row] }
  }, {})
  return order.map((subject) => ({
    subject,
    rows: [...(buckets[subject] || [])].sort((a, b) => {
      const as = a.match ? a.match.score : -1
      const bs = b.match ? b.match.score : -1
      return bs - as
    }),
  }))
}

function renderRow(row, rank) {
  const type = row.type ? ` [${row.type}]` : ''
  const name = padName(row.name)
  if (!row.match) {
    return `  ✗   ${name}  — no rating data${type}`
  }
  const m = row.match
  const medal = rank <= 3 ? MEDALS[rank - 1] : '  '
  const matchLabel =
    m.nameKey === row.name.toLowerCase().trim() ? '' : ` → ${m.teacherName}`
  const score = `score ${m.score.toFixed(2)}`
  const teaching = `T ${fmt1(m.teachingRating)}/${m.teachingCount}`
  const proctoring = `P ${fmt1(m.proctoringRating)}/${m.proctoringCount}`
  return `  ${medal}  ${name}  ${score}  ${teaching}  ${proctoring}  · ${m.department}${type}${matchLabel}`
}

function renderSection(section) {
  const body = section.rows
    .map((row, idx) => renderRow(row, row.match ? idx + 1 : 0))
    .join('\n')
  return `${section.subject}\n${'─'.repeat(section.subject.length)}\n${body}`
}

function renderBatch(sections, entries, requestPath) {
  const matched = entries.filter((e) => e.match).length
  const header = [
    `Batch report — ${entries.length} entries from ${requestPath}`,
    `Matched: ${matched}  ·  Unmatched: ${entries.length - matched}`,
  ].join('\n')
  const body = sections.map(renderSection).join('\n\n')
  return `${header}\n\n${body}`
}

function runBatch({ teachers }, requestPath) {
  const entries = loadRequest(requestPath)
  const enriched = enrichEntries(entries, teachers)
  const sections = groupInOrder(enriched)
  return renderBatch(sections, enriched, requestPath)
}

module.exports = { runBatch }
