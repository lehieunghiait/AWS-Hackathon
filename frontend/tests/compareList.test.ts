import { describe, expect, it } from 'vitest'
import { COMPARE_STORAGE_KEY, compareReducer, loadCompare, parseStoredCompare, saveCompare } from '../src/compareList'

describe('compareReducer (E4)', () => {
  it('adds up to two distinct products', () => {
    const one = compareReducer([], { type: 'add', productId: 'd01' })
    const two = compareReducer(one, { type: 'add', productId: 'd05' })

    expect(two).toEqual(['d01', 'd05'])
    expect(compareReducer(two, { type: 'add', productId: 'd09' })).toBe(two)
  })

  it('never adds the same product twice', () => {
    const one = ['d01']

    expect(compareReducer(one, { type: 'add', productId: 'd01' })).toBe(one)
  })

  it('removes a product and ignores an unknown one', () => {
    const two = ['d01', 'd05']

    expect(compareReducer(two, { type: 'remove', productId: 'd01' })).toEqual(['d05'])
    expect(compareReducer(two, { type: 'remove', productId: 'd09' })).toBe(two)
  })

  it('replaces in place, but not with a product already picked', () => {
    const two = ['d01', 'd05']

    expect(compareReducer(two, { type: 'replace', productId: 'd01', withId: 'd09' })).toEqual(['d09', 'd05'])
    expect(compareReducer(two, { type: 'replace', productId: 'd01', withId: 'd05' })).toBe(two)
    expect(compareReducer(two, { type: 'replace', productId: 'd02', withId: 'd09' })).toBe(two)
  })

  it('keeps only products the store still lists, and clears', () => {
    const two = ['d01', 'd99']

    expect(compareReducer(two, { type: 'keepOnly', productIds: ['d01', 'd05'] })).toEqual(['d01'])
    expect(compareReducer(['d01'], { type: 'keepOnly', productIds: ['d01'] })).toEqual(['d01'])
    expect(compareReducer(two, { type: 'clear' })).toEqual([])
  })
})

describe('stored comparison list (E4)', () => {
  it('keeps distinct well-formed ids, two at most', () => {
    expect(parseStoredCompare('["d01","d01","d05","d09"]')).toEqual(['d01', 'd05'])
    expect(parseStoredCompare('["", 5, null, "d02"]')).toEqual(['d02'])
  })

  it('reads broken or missing data as an empty list', () => {
    for (const raw of [null, '', 'not json', '{"d01": 1}', '"d01"']) expect(parseStoredCompare(raw)).toEqual([])
  })

  it('saves and loads through storage, and survives blocked storage', () => {
    const data = new Map<string, string>()
    const storage = {
      getItem: (key: string) => data.get(key) ?? null,
      setItem: (key: string, value: string) => void data.set(key, value),
    } as unknown as Storage
    saveCompare(['d01', 'd05'], storage)

    expect(data.get(COMPARE_STORAGE_KEY)).toBe('["d01","d05"]')
    expect(loadCompare(storage)).toEqual(['d01', 'd05'])

    const blocked = {
      getItem: () => {
        throw new Error('blocked')
      },
      setItem: () => {
        throw new Error('blocked')
      },
    } as unknown as Storage
    expect(loadCompare(blocked)).toEqual([])
    expect(() => saveCompare(['d01'], blocked)).not.toThrow()
  })
})
