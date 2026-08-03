// Thin API client for the Inventory backend.
// In dev, "/api" is proxied to the ASP.NET Core server (see vite.config.ts).
// In production, set VITE_API_BASE to the deployed API origin.

const BASE = import.meta.env.VITE_API_BASE ?? ''

export type Role = 'Admin' | 'Staff' | 'Viewer'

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

export interface UserDto {
  id: number
  email: string | null
  username: string | null
  displayName: string
  role: Role
}

export interface LoginResponse {
  token: string
  user: UserDto
}

export interface CreateUserInput {
  email: string | null
  username: string | null
  displayName: string
  password: string
  role: Role
}

// ---- Auth token handling ----

const TOKEN_KEY = 'inventory.token'
let authToken: string | null = localStorage.getItem(TOKEN_KEY)
let onUnauthorized: (() => void) | null = null

export function setToken(token: string | null) {
  authToken = token
  if (token) localStorage.setItem(TOKEN_KEY, token)
  else localStorage.removeItem(TOKEN_KEY)
}

export function getToken() {
  return authToken
}

export function setUnauthorizedHandler(fn: () => void) {
  onUnauthorized = fn
}

async function request<T>(path: string, options?: RequestInit): Promise<T> {
  const headers: Record<string, string> = {
    'Content-Type': 'application/json',
    ...(options?.headers as Record<string, string> | undefined),
  }
  if (authToken) headers.Authorization = `Bearer ${authToken}`

  const res = await fetch(BASE + path, { ...options, headers })

  if (res.status === 401 && authToken) {
    // Token expired or invalid while we thought we were signed in.
    setToken(null)
    onUnauthorized?.()
  }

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
  // Auth (identifier is an email or a username)
  login: (identifier: string, password: string) =>
    request<LoginResponse>('/api/auth/login', {
      method: 'POST',
      body: JSON.stringify({ identifier, password }),
    }),
  me: () => request<UserDto>('/api/auth/me'),

  // Items
  listItems: () => request<Item[]>('/api/items'),
  createItem: (input: ItemInput) =>
    request<Item>('/api/items', { method: 'POST', body: JSON.stringify(input) }),
  updateItem: (id: number, input: ItemInput) =>
    request<Item>(`/api/items/${id}`, { method: 'PUT', body: JSON.stringify(input) }),
  updateStock: (id: number, quantityInStock: number) =>
    request<Item>(`/api/items/${id}/stock`, {
      method: 'PATCH',
      body: JSON.stringify({ quantityInStock }),
    }),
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

  // Users (admin)
  listUsers: () => request<UserDto[]>('/api/users'),
  createUser: (input: CreateUserInput) =>
    request<UserDto>('/api/users', { method: 'POST', body: JSON.stringify(input) }),
  updateUser: (id: number, input: { displayName: string; role: Role }) =>
    request<UserDto>(`/api/users/${id}`, { method: 'PUT', body: JSON.stringify(input) }),
  setUserPassword: (id: number, password: string) =>
    request<void>(`/api/users/${id}/password`, {
      method: 'POST',
      body: JSON.stringify({ password }),
    }),
  deleteUser: (id: number) =>
    request<void>(`/api/users/${id}`, { method: 'DELETE' }),
}
