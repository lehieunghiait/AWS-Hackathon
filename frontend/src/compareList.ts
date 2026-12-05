/** Extra E4: the product comparison list. Only product ids are kept; every value shown comes from the current product API. */

export const MAX_COMPARE = 2
export const COMPARE_STORAGE_KEY = 'take-ownership-compare-v1'
const MAX_ID_LENGTH = 64

export type CompareAction =
  | { type: 'add'; productId: string }
  | { type: 'remove'; productId: string }
  | { type: 'replace'; productId: string; withId: string }
  | { type: 'keepOnly'; productIds: string[] }
  | { type: 'clear' }

/** Two distinct products at most. A duplicate, a third product or a replacement already in the list changes nothing. */
export function compareReducer(ids: string[], action: CompareAction): string[] {
  switch (action.type) {
    case 'add':
      if (ids.includes(action.productId) || ids.length >= MAX_COMPARE) return ids
      return [...ids, action.productId]
    case 'remove':
      return ids.includes(action.productId) ? ids.filter((id) => id !== action.productId) : ids
    case 'replace':
      if (!ids.includes(action.productId) || ids.includes(action.withId)) return ids
      return ids.map((id) => (id === action.productId ? action.withId : id))
    case 'keepOnly': {
      // Drops ids the store no longer lists (deleted products, a seed reset).
      const kept = ids.filter((id) => action.productIds.includes(id))
      return kept.length === ids.length ? ids : kept
    }
    case 'clear':
      return ids.length === 0 ? ids : []
  }
}

/** Keeps only distinct, well-formed ids, at most two. Never throws. */
export function parseStoredCompare(raw: string | null): string[] {
  if (!raw) return []
  let data: unknown
  try {
    data = JSON.parse(raw)
  } catch {
    return []
  }
  if (!Array.isArray(data)) return []
  const ids: string[] = []
  for (const id of data) {
    if (typeof id !== 'string' || id === '' || id.length > MAX_ID_LENGTH || ids.includes(id)) continue
    ids.push(id)
    if (ids.length === MAX_COMPARE) break
  }
  return ids
}

function browserStorage(): Storage | null {
  try {
    return window.localStorage
  } catch {
    return null
  }
}

export function loadCompare(storage: Storage | null = browserStorage()): string[] {
  try {
    return parseStoredCompare(storage?.getItem(COMPARE_STORAGE_KEY) ?? null)
  } catch {
    return []
  }
}

export function saveCompare(ids: string[], storage: Storage | null = browserStorage()): void {
  try {
    storage?.setItem(COMPARE_STORAGE_KEY, JSON.stringify(ids))
  } catch {
    // storage full or blocked: the list simply stays in memory
  }
}
