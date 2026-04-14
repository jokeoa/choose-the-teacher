'use strict'

const PRIOR_MEAN = 3.5
const PRIOR_WEIGHT = 5
const TEACHING_WEIGHT = 0.7
const PROCTORING_WEIGHT = 0.3

const nameKeyOf = (name) => String(name || '').trim().toLowerCase()

const uniqueSorted = (values) =>
  Array.from(new Set(values.filter((v) => typeof v === 'string' && v.length > 0))).sort()

function flattenTrimesterRows(trimestersData) {
  return Object.entries(trimestersData).flatMap(([trimester, rows]) =>
    (Array.isArray(rows) ? rows : []).map((row) => ({
      ...row,
      trimester: Number(trimester),
    })),
  )
}

function mergeTeachers(flatRows) {
  const byKey = flatRows.reduce((acc, row) => {
    const key = nameKeyOf(row.teacherName)
    if (!key) return acc
    const existing = acc[key] || {
      nameKey: key,
      teacherName: row.teacherName,
      trimesters: [],
      disciplines: [],
      groups: [],
    }
    return {
      ...acc,
      [key]: {
        ...existing,
        trimesters: [...existing.trimesters, row.trimester],
        disciplines: [...existing.disciplines, ...(row.disciplines || [])],
        groups: [...existing.groups, ...(row.groups || [])],
      },
    }
  }, {})

  return Object.values(byKey).map((teacher) => ({
    ...teacher,
    trimesters: uniqueSorted(teacher.trimesters.map(String)).map(Number),
    disciplines: uniqueSorted(teacher.disciplines),
    groups: uniqueSorted(teacher.groups),
  }))
}

function weightedRating(rating, count) {
  const r = Number(rating) || 0
  const c = Number(count) || 0
  return (c * r + PRIOR_WEIGHT * PRIOR_MEAN) / (c + PRIOR_WEIGHT)
}

function computeScore(rating) {
  const teaching = weightedRating(rating.teaching_rating, rating.teaching_count)
  const proctoring = weightedRating(rating.proctoring_rating, rating.proctoring_count)
  return TEACHING_WEIGHT * teaching + PROCTORING_WEIGHT * proctoring
}

function joinRatings(mergedTeachers, approvedProfessors) {
  const ratingByKey = approvedProfessors.reduce((acc, row) => {
    const key = nameKeyOf(row.name)
    return key ? { ...acc, [key]: row } : acc
  }, {})

  return mergedTeachers
    .map((teacher) => {
      const rating = ratingByKey[teacher.nameKey]
      if (!rating) return null
      return {
        ...teacher,
        id: rating.id,
        department: rating.department,
        teachingRating: Number(rating.teaching_rating) || 0,
        teachingCount: Number(rating.teaching_count) || 0,
        proctoringRating: Number(rating.proctoring_rating) || 0,
        proctoringCount: Number(rating.proctoring_count) || 0,
        topTags: Array.isArray(rating.top_tags) ? rating.top_tags : [],
        score: Number(computeScore(rating).toFixed(4)),
      }
    })
    .filter((t) => t !== null)
    .sort((a, b) => b.score - a.score)
}

function buildIndexes(teachers) {
  const byName = teachers.reduce(
    (acc, t) => ({ ...acc, [t.nameKey]: t.nameKey }),
    {},
  )
  const byDiscipline = teachers.reduce((acc, t) => {
    const next = t.disciplines.reduce((inner, discipline) => {
      const key = discipline.toLowerCase()
      const prev = inner[key] || []
      return { ...inner, [key]: [...prev, t.nameKey] }
    }, acc)
    return next
  }, {})
  const disciplineList = Object.keys(byDiscipline).sort()
  return { byName, byDiscipline, disciplineList }
}

module.exports = {
  nameKeyOf,
  flattenTrimesterRows,
  mergeTeachers,
  joinRatings,
  buildIndexes,
}
