// Wikidata 声明工具：取某属性的“最佳”取值——优先 preferred，其次 normal，忽略 deprecated
export function claimValues(entity, prop) {
  const cl = entity?.claims?.[prop] || []
  const pref = cl.filter((c) => c.rank === 'preferred')
  const use = (pref.length ? pref : cl.filter((c) => c.rank !== 'deprecated')).filter((c) => c.mainsnak?.datavalue)
  return use.map((c) => ({ value: c.mainsnak.datavalue.value, qualifiers: c.qualifiers || {} }))
}
