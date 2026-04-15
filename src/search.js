'use strict'

const MAX_RESULTS = 3
const GROUP_SUFFIX_RE = /\s+@(\S+)\s*$/

const toKey = (value) => String(value || '').trim().toLowerCase()

function parseQuery(rawQuery) {
  const input = String(rawQuery || '').trim()
  const match = input.match(GROUP_SUFFIX_RE)
  if (!match) return { query: input, group: null }
  return {
    query: input.replace(GROUP_SUFFIX_RE, '').trim(),
    group: match[1].trim().toUpperCase(),
  }
}

function byNameKey(teachers) {
  return teachers.reduce((acc, t) => ({ ...acc, [t.nameKey]: t }), {})
}

function findTeacherMatches(teachers, query) {
  const key = toKey(query)
  if (!key) return []
  const exact = teachers.filter((t) => t.nameKey === key)
  if (exact.length > 0) return exact
  return teachers.filter((t) => t.nameKey.includes(key))
}

function findDisciplineMatches(teachers, indexes, query) {
  const key = toKey(query)
  if (!key) return []
  const matchedDisciplines = indexes.disciplineList.filter((d) => d.includes(key))
  if (matchedDisciplines.length === 0) return []
  const nameKeys = new Set(
    matchedDisciplines.flatMap((d) => indexes.byDiscipline[d] || []),
  )
  const lookup = byNameKey(teachers)
  return Array.from(nameKeys)
    .map((nk) => lookup[nk])
    .filter(Boolean)
}

function filterByGroup(teachers, group) {
  if (!group) return teachers
  const needle = group.toUpperCase()
  return teachers.filter((t) =>
    (t.groups || []).some((g) => g.toUpperCase() === needle),
  )
}

function rankTop(results) {
  return [...results].sort((a, b) => b.score - a.score).slice(0, MAX_RESULTS)
}

function resolveQuery(teachers, indexes, rawQuery) {
  const { query, group } = parseQuery(rawQuery)
  if (!query) return { kind: 'none', results: [], query, group }

  const teacherHits = findTeacherMatches(teachers, query)
  if (teacherHits.length > 0) {
    const filtered = filterByGroup(teacherHits, group)
    return { kind: 'teacher', results: rankTop(filtered), query, group }
  }
  const disciplineHits = findDisciplineMatches(teachers, indexes, query)
  if (disciplineHits.length > 0) {
    const filtered = filterByGroup(disciplineHits, group)
    return { kind: 'discipline', results: rankTop(filtered), query, group }
  }
  return { kind: 'none', results: [], query, group }
}

function normalizeFullName(name) {
  return String(name || '')
    .toLowerCase()
    .replace(/[.,]/g, '')
    .replace(/\s+/g, ' ')
    .trim()
}

function findBestTeacherMatch(teachers, rawName) {
  const norm = normalizeFullName(rawName)
  if (!norm) return null
  const tokens = norm.split(' ').filter((t) => t.length > 1)
  if (tokens.length === 0) return null

  const pickBest = (list) =>
    list.length === 0 ? null : [...list].sort((a, b) => b.score - a.score)[0]

  const exact = teachers.find((t) => t.nameKey === norm)
  if (exact) return exact

  const reversed = [...tokens].reverse().join(' ')
  const rev = teachers.find((t) => t.nameKey === reversed)
  if (rev) return rev

  const allTokens = teachers.filter((t) =>
    tokens.every((tok) => t.nameKey.includes(tok)),
  )
  if (allTokens.length > 0) return pickBest(allTokens)

  const longest = [...tokens].sort((a, b) => b.length - a.length)[0]
  const any = teachers.filter((t) => t.nameKey.includes(longest))
  return pickBest(any)
}

module.exports = {
  resolveQuery,
  parseQuery,
  filterByGroup,
  findBestTeacherMatch,
  MAX_RESULTS,
}
