'use strict'

const MAX_GROUPS_SHOWN = 8
const BOX_WIDTH = 72

const MEDALS = {
  1: { label: 'GOLD',   icon: '🥇', color: '\x1b[38;5;220m', stripe: '\x1b[48;5;220m\x1b[30m' },
  2: { label: 'SILVER', icon: '🥈', color: '\x1b[38;5;250m', stripe: '\x1b[48;5;250m\x1b[30m' },
  3: { label: 'BRONZE', icon: '🥉', color: '\x1b[38;5;172m', stripe: '\x1b[48;5;172m\x1b[30m' },
}
const RESET = '\x1b[0m'
const BOLD = '\x1b[1m'

const supportsColor = () => {
  if (process.env.NO_COLOR) return false
  if (process.env.FORCE_COLOR) return true
  return Boolean(process.stdout && process.stdout.isTTY)
}

const paint = (text, code) => (supportsColor() ? `${code}${text}${RESET}` : text)

const truncate = (items, max) => {
  if (items.length <= max) return items.join(', ')
  const shown = items.slice(0, max).join(', ')
  return `${shown} (+${items.length - max} more)`
}

const fmtRating = (rating, count) =>
  `${Number(rating).toFixed(1)} (${count} vote${count === 1 ? '' : 's'})`

const ANSI_RE = /\x1b\[[0-9;]*m/g
const stripAnsi = (s) => s.replace(ANSI_RE, '')

const visibleWidth = (text) => {
  const plain = stripAnsi(text)
  let width = 0
  for (const ch of plain) {
    const cp = ch.codePointAt(0)
    if (
      (cp >= 0x1f300 && cp <= 0x1faff) ||
      (cp >= 0x2600 && cp <= 0x27bf)
    ) {
      width += 2
    } else {
      width += 1
    }
  }
  return width
}

const padRight = (text, width) => {
  const vw = visibleWidth(text)
  if (vw >= width) return text
  return text + ' '.repeat(width - vw)
}

function wrapLine(line, width) {
  if (visibleWidth(line) <= width) return [line]
  const plain = stripAnsi(line)
  const indent = plain.match(/^\s*/)[0] + '  '
  const words = plain.trim().split(/\s+/)
  const rows = words.reduce(
    (acc, word) => {
      const candidate = acc.current ? `${acc.current} ${word}` : word
      const prefix = acc.rows.length === 0 ? plain.match(/^\s*/)[0] : indent
      if (visibleWidth(prefix + candidate) <= width) {
        return { rows: acc.rows, current: candidate, prefix }
      }
      return {
        rows: [...acc.rows, acc.prefix + acc.current],
        current: word,
        prefix: indent,
      }
    },
    { rows: [], current: '', prefix: plain.match(/^\s*/)[0] },
  )
  return [...rows.rows, rows.prefix + rows.current].filter((r) => r.length > 0)
}

function renderCard(lines, medal) {
  const inner = BOX_WIDTH - 2
  const contentWidth = inner - 2
  const top = paint(`╔${'═'.repeat(inner)}╗`, medal.color)
  const bottom = paint(`╚${'═'.repeat(inner)}╝`, medal.color)
  const side = paint('║', medal.color)
  const wrapped = lines.flatMap((line) =>
    visibleWidth(line) <= contentWidth ? [line] : wrapLine(line, contentWidth),
  )
  const body = wrapped.map((line) => `${side} ${padRight(line, contentWidth)} ${side}`)
  return [top, ...body, bottom].join('\n')
}

function renderTeacher(teacher, rank) {
  const medal = MEDALS[rank] || { color: '', stripe: '', icon: '', label: `#${rank}` }
  const tags = teacher.topTags.length > 0 ? teacher.topTags.join(', ') : '—'
  const trimesters = teacher.trimesters.join(', ')
  const header = `${medal.icon}  ${paint(`${BOLD}${teacher.teacherName}${RESET}`, medal.color)}`
  const rankChip = paint(` ${medal.label} · #${rank} `, medal.stripe)
  const score = paint(`score ${teacher.score.toFixed(2)}`, medal.color)

  const lines = [
    `${rankChip}  ${header}   [${score}]`,
    `  department : ${teacher.department}`,
    `  teaching   : ${fmtRating(teacher.teachingRating, teacher.teachingCount)}`,
    `  proctoring : ${fmtRating(teacher.proctoringRating, teacher.proctoringCount)}`,
    `  tags       : ${tags}`,
    `  trimesters : ${trimesters}`,
    `  disciplines: ${truncate(teacher.disciplines, 6)}`,
    `  groups     : ${truncate(teacher.groups, MAX_GROUPS_SHOWN)}`,
  ]
  return renderCard(lines, medal)
}

function renderResults(resolved, rawQuery) {
  const { kind, results, query, group } = resolved
  const displayQuery = query || rawQuery
  const groupSuffix = group ? ` teaching group ${group}` : ''

  if (results.length === 0) {
    if (group) {
      return `No rated teachers match "${displayQuery}" for group ${group}.`
    }
    return `No matches for "${displayQuery}". Try a different spelling.`
  }
  const header =
    kind === 'teacher'
      ? `Top ${results.length} teacher match(es) for "${displayQuery}"${groupSuffix}:`
      : `Top ${results.length} rated teachers for discipline "${displayQuery}"${groupSuffix}:`
  const body = results.map((t, i) => renderTeacher(t, i + 1)).join('\n\n')
  return `${header}\n\n${body}`
}

module.exports = { renderResults, renderTeacher }
