export function choiceOptions(pairs, translateLabel) {
  return pairs.map(([value, label]) => ({ value, label: translateLabel(label) }))
}

export const nameOptions = (names) => names.map((value) => ({ value, label: value }))
