/**
 * The hub's search box takes whatever a person types. A tool name is easy, but
 * people search for the problem ("workout", "blood sugar") and they mistype.
 * This matches whole tokens, a prefix, or one or two edits away, and expands a
 * small list of ordinary synonyms before comparing. It stays local: no index,
 * no network, and the same input always gives the same list.
 */

const PHRASES: Array<[RegExp, string]> = [
  [/\bblood\s+sugar\b/g, 'glucose'],
  [/\bblood\s+glucose\b/g, 'glucose'],
  [/\btime\s+zones?\b/g, 'timezone'],
  [/\bkan\s+sekeri\b/g, 'glucose'],
  [/\bseker\b/g, 'glucose'],
]

const SYNONYMS: Record<string, string> = {
  sugar: 'glucose',
  cgm: 'glucose',
  sensor: 'glucose',
  sensors: 'glucose',
  libre: 'glucose',
  dexcom: 'glucose',
  workout: 'exercise',
  workouts: 'exercise',
  training: 'exercise',
  sport: 'exercise',
  meal: 'food',
  meals: 'food',
  eating: 'food',
  diet: 'food',
  nutrition: 'food',
  flight: 'travel',
  flights: 'travel',
  jetlag: 'travel',
  timezone: 'travel',
  emergency: 'rescue',
  unconscious: 'rescue',
  overnight: 'night',
  // The same searches, typed in Turkish. Folding runs first, so these are the
  // letters a visitor sees on the keyboard, not the ones with a tail.
  seker: 'glucose',
  antrenman: 'exercise',
  // Spanish, folded (no accents), mapped to the words the Spanish pages use.
  azucar: 'glucosa',
  glucemia: 'glucosa',
  entreno: 'ejercicio',
  entrenamiento: 'ejercicio',
  deporte: 'ejercicio',
  dieta: 'nutricion',
  desmayo: 'emergencia',
  // German.
  zucker: 'glukose',
  mahlzeit: 'ernahrung',
  notfall: 'sicherheit',
  // French.
  sucre: 'glycemie',
  capteur: 'glycemie',
  entrainement: 'exercice',
  repas: 'alimentation',
  urgence: 'securite',
  // Portuguese.
  acucar: 'glicemia',
  treino: 'exercicio',
  desporto: 'exercicio',
  refeicao: 'comida',
  emergencia: 'seguranca',
  egzersiz: 'exercise',
  idman: 'exercise',
  yemek: 'food',
  ogun: 'food',
  beslenme: 'food',
  seyahat: 'travel',
  ucus: 'travel',
  ucak: 'travel',
  saat: 'timezone',
  acil: 'rescue',
  baygin: 'rescue',
  gece: 'night',
  insulin: 'insulin',
  doz: 'insulin',
}

// Turkish letters do not decompose under NFD, so each one is mapped by hand.
// Without this, "şeker" would normalise to "eker" and match nothing.
const FOLD: Record<string, string> = {
  ş: 's',
  ı: 'i',
  i̇: 'i',
  İ: 'i',
  ğ: 'g',
  ç: 'c',
  ö: 'o',
  ü: 'u',
  â: 'a',
  î: 'i',
  û: 'u',
}

const fold = (value: string) => value.replace(/[şıİğçöüâîû]/g, (letter) => FOLD[letter] ?? letter)

const normalise = (value: string) =>
  fold(value.normalize('NFD'))
    .replace(/[\u0300-\u036f]/g, '')
    .toLowerCase()
    .replace(/[^a-z0-9]+/g, ' ')
    .trim()

/** All tokens a query is compared by, including one synonym each. */
function queryTokens(query: string): string[] {
  let text = normalise(query)
  for (const [pattern, replacement] of PHRASES) text = text.replace(pattern, replacement)
  const tokens = text ? text.split(' ') : []
  const expanded = new Set<string>()
  for (const token of tokens) {
    expanded.add(token)
    const synonym = SYNONYMS[token]
    if (synonym) expanded.add(synonym)
  }
  return [...expanded]
}

/** The longest number of edits a token of this length may be away from a word. */
const allowance = (length: number) => (length >= 7 ? 2 : length >= 4 ? 1 : 0)

function within(token: string, word: string, max: number): boolean {
  if (Math.abs(token.length - word.length) > max) return false
  const row = Array.from({ length: word.length + 1 }, (_, index) => index)
  for (let i = 1; i <= token.length; i += 1) {
    let previous = row[0]
    row[0] = i
    let best = row[0]
    for (let j = 1; j <= word.length; j += 1) {
      const saved = row[j]
      const cost = token[i - 1] === word[j - 1] ? 0 : 1
      row[j] = Math.min(row[j] + 1, row[j - 1] + 1, previous + cost)
      previous = saved
      if (row[j] < best) best = row[j]
    }
    if (best > max) return false
  }
  return row[word.length] <= max
}

/** True when every token of the query matches some word of the text. */
export function matchesQuery(text: string, query: string): boolean {
  const tokens = queryTokens(query)
  if (!tokens.length) return true
  const words = normalise(text).split(' ').filter(Boolean)
  return tokens.every((token) =>
    words.some((word) => {
      if (word === token) return true
      if (token.length >= 4 && word.startsWith(token)) return true
      const edits = allowance(token.length)
      return edits > 0 && within(token, word, edits)
    }),
  )
}
