export function reports(previous, seen, heard) {
  const log = []
  for (const g of seen)
    if (!previous.includes(g.id))
      log.push('G0' + (g.id + 1) + ' spotted you. Location shared.')
  for (const id of previous)
    if (!seen.some((g) => g.id === id))
      log.push('G0' + (id + 1) + ' lost visual contact.')
  for (const e of heard)
    log.push(
      'G0' + (e.listeners[0] + 1) + ' heard ' + e.type + '. Location shared.',
    )
  return log
}
