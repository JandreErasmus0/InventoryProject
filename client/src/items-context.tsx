import { createContext, useCallback, useContext, useEffect, useMemo, useState, type ReactNode } from 'react'
import { api, type Item } from './api'

interface ItemsState {
  items: Item[]
  loading: boolean
  error: string
  refresh: () => Promise<void>
  lowStock: Item[]
}

const ItemsContext = createContext<ItemsState | undefined>(undefined)

export function isLowStock(item: Item) {
  return item.reorderLevel != null && item.quantityInStock <= item.reorderLevel
}

export function ItemsProvider({ children }: { children: ReactNode }) {
  const [items, setItems] = useState<Item[]>([])
  const [loading, setLoading] = useState(true)
  const [error, setError] = useState('')

  const refresh = useCallback(async () => {
    setLoading(true)
    try {
      setItems(await api.listItems())
      setError('')
    } catch (e) {
      setError((e as Error).message)
    } finally {
      setLoading(false)
    }
  }, [])

  useEffect(() => {
    refresh()
  }, [refresh])

  const lowStock = useMemo(() => items.filter(isLowStock), [items])

  return (
    <ItemsContext.Provider value={{ items, loading, error, refresh, lowStock }}>
      {children}
    </ItemsContext.Provider>
  )
}

// eslint-disable-next-line react-refresh/only-export-components
export function useItems() {
  const ctx = useContext(ItemsContext)
  if (!ctx) throw new Error('useItems must be used within ItemsProvider')
  return ctx
}
