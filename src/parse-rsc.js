'use strict'

const PAYLOAD_PREFIX = /^\d+:/

function extractPayload(fileContents) {
  const lines = fileContents.split('\n')
  const candidate = lines.find((line) => {
    const stripped = line.replace(PAYLOAD_PREFIX, '')
    return (
      stripped.startsWith('{') &&
      stripped.includes('trimestersData') &&
      stripped.includes('approvedProfessors')
    )
  })
  if (!candidate) {
    throw new Error('parse-rsc: no line containing trimestersData + approvedProfessors')
  }
  const json = candidate.replace(PAYLOAD_PREFIX, '')
  try {
    return JSON.parse(json)
  } catch (error) {
    throw new Error(`parse-rsc: JSON.parse failed — ${error.message}`)
  }
}

function findTrimesterNode(tree) {
  const stack = [tree]
  while (stack.length > 0) {
    const node = stack.pop()
    if (node && typeof node === 'object') {
      if (
        Object.prototype.hasOwnProperty.call(node, 'trimestersData') &&
        Object.prototype.hasOwnProperty.call(node, 'approvedProfessors')
      ) {
        return node
      }
      if (Array.isArray(node)) {
        for (const child of node) stack.push(child)
      } else {
        for (const key of Object.keys(node)) stack.push(node[key])
      }
    }
  }
  throw new Error('parse-rsc: could not locate node with trimestersData + approvedProfessors')
}

module.exports = { extractPayload, findTrimesterNode }
