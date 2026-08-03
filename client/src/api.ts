// Thin API client for the Inventory backend.
// In dev, "/api" is proxied to the ASP.NET Core server (see vite.config.ts).
// In production, set VITE_API_BASE to the deployed API origin.

const BASE = import.meta.env.VITE_API_BASE ?? ''

export interface Item {
  id: number
  name: string
  unit: string
  quantityInStock: number
  reorderLevel: number | null
  notes: string | null
}

export interface RecipeComponent {
  id: number
  itemId: number
  item: Item | null
  quantityRequired: number
}

export interface Recipe {
  id: number
  name: string
  description: string | null
  outputQuantity: number
  components: RecipeComponent[]
}

export interface ComponentPlan {
  itemId: number
  itemName: string
  unit: string
  requiredPerBuild: number
  totalRequired: number
  inStock: number
  shortfall: number
}

export interface BuildPlan {
  recipeId: number
  recipeName: string
  requestedQuantity: number
  maxBuildableNow: number
  canBuildRequested: boolean
  components: ComponentPlan[]
}

export interface ItemInput {
  name: string
  unit: string
  quantityInStock: number
  reorderLevel: number | null
  notes: string | null
}

export interface RecipeInput {
  name: string
  description: string | null
  outputQuantity: number
  components: { itemId: number; quantityRequired: number }[]
}

async function request<T>(path: string, options?: RequestInit): Promise<T> {
  const res = await fetch(BASE + path, {
    headers: { 'Content-Type': 'application/json' },
    ...options,
  })
  if (!res.ok) {
    let message = `Request failed (${res.status})`
    try {
      const body = await res.json()
      if (body?.message) message = body.message
    } catch {
      /* ignore non-JSON error bodies */
    }
    throw new Error(message)
  }
  if (res.status === 204) return undefined as T
  return res.json() as Promise<T>
}

export const api = {
  // Items
  listItems: () => request<Item[]>('/api/items'),
  createItem: (input: ItemInput) =>
    request<Item>('/api/items', { method: 'POST', body: JSON.stringify(input) }),
  updateItem: (id: number, input: ItemInput) =>
    request<Item>(`/api/items/${id}`, { method: 'PUT', body: JSON.stringify(input) }),
  deleteItem: (id: number) =>
    request<void>(`/api/items/${id}`, { method: 'DELETE' }),

  // Recipes
  listRecipes: () => request<Recipe[]>('/api/recipes'),
  createRecipe: (input: RecipeInput) =>
    request<Recipe>('/api/recipes', { method: 'POST', body: JSON.stringify(input) }),
  updateRecipe: (id: number, input: RecipeInput) =>
    request<Recipe>(`/api/recipes/${id}`, { method: 'PUT', body: JSON.stringify(input) }),
  deleteRecipe: (id: number) =>
    request<void>(`/api/recipes/${id}`, { method: 'DELETE' }),

  // Build planning
  plan: (recipeId: number, quantity: number) =>
    request<BuildPlan>(`/api/recipes/${recipeId}/plan?quantity=${quantity}`),
}
