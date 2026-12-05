import { createContext, useContext, useEffect, useMemo, useReducer, type ReactNode } from 'react'
import { compareReducer, loadCompare, MAX_COMPARE, saveCompare, type CompareAction } from './compareList'

interface CompareContextValue {
  ids: string[]
  isFull: boolean
  has: (productId: string) => boolean
  dispatch: (action: CompareAction) => void
}

const CompareContext = createContext<CompareContextValue | null>(null)

/** Without `initialIds` the list is loaded from and saved to localStorage; tests pass their own ids instead. */
export function CompareProvider({ children, initialIds }: { children: ReactNode; initialIds?: string[] }) {
  const persist = initialIds === undefined
  const [ids, dispatch] = useReducer(compareReducer, undefined, () => initialIds ?? loadCompare())
  useEffect(() => {
    if (persist) saveCompare(ids)
  }, [ids, persist])
  const value = useMemo(
    () => ({ ids, isFull: ids.length >= MAX_COMPARE, has: (id: string) => ids.includes(id), dispatch }),
    [ids],
  )
  return <CompareContext.Provider value={value}>{children}</CompareContext.Provider>
}

export function useCompare(): CompareContextValue {
  const value = useContext(CompareContext)
  if (!value) throw new Error('useCompare must be used inside CompareProvider')
  return value
}
