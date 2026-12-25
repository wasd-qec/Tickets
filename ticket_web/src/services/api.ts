import type { User } from '@/Data/User'
import type { Category } from '@/Data/Categories'
import type { Ticket, TicketPriority, TicketStatus } from '@/Data/Ticket'
import type { Comment } from '@/Data/Comment'

const BASE_URL = import.meta.env.VITE_API_URL || 'http://localhost:3000/api'
const TOKEN_KEY = 'helpdesk_token'

export interface AuthResponse {
  accessToken: string
  user: User
}

export async function request<T>(endpoint: string, options?: RequestInit): Promise<T> {
  const token = localStorage.getItem(TOKEN_KEY)
  const response = await fetch(`${BASE_URL}${endpoint}`, {
    ...options,
    headers: {
      'Content-Type': 'application/json',
      ...(token ? { Authorization: `Bearer ${token}` } : {}),
      ...options?.headers,
    },
  })

  if (!response.ok) {
    let message = `API error: ${response.status} ${response.statusText}`
    try {
      const errBody = (await response.json()) as { message?: string | string[] }
      if (Array.isArray(errBody.message)) {
        message = errBody.message.join(', ')
      } else if (errBody.message) {
        message = errBody.message
      }
    } catch {
      // ignore non-JSON error body
    }
    throw new Error(message)
  }

  if (response.status === 204) {
    return undefined as T
  }

  const text = await response.text()
  return (text ? JSON.parse(text) : undefined) as T
}

// Auth API
export const loginApi = (username: string, password: string) =>
  request<AuthResponse>('/auth/login', {
    method: 'POST',
    body: JSON.stringify({ username, password }),
  })
export const registerApi = (username: string, password: string) =>
  request<AuthResponse>('/auth/register', {
    method: 'POST',
    body: JSON.stringify({ username, password }),
  })
export const getMeApi = () => request<User>('/auth/me')

// User API
export const getUsers = () => request<User[]>('/users')
export const getUserById = (id: number | string) => request<User>(`/users/${id}`)
export const createUser = (data: Partial<User> & { password?: string }) =>
  request<User>('/users', { method: 'POST', body: JSON.stringify(data) })
export const updateUser = (id: number | string, data: Partial<User>) =>
  request<User>(`/users/${id}`, { method: 'PATCH', body: JSON.stringify(data) })
export const deleteUser = (id: number | string) =>
  request<void>(`/users/${id}`, { method: 'DELETE' })

// Category API
export const getCategories = () => request<Category[]>('/categories')
export const getCategoryById = (id: number | string) => request<Category>(`/categories/${id}`)
export const createCategory = (data: Partial<Category>) =>
  request<Category>('/categories', { method: 'POST', body: JSON.stringify(data) })
export const updateCategory = (id: number | string, data: Partial<Category>) =>
  request<Category>(`/categories/${id}`, { method: 'PATCH', body: JSON.stringify(data) })
export const deleteCategory = (id: number | string) =>
  request<void>(`/categories/${id}`, { method: 'DELETE' })

// Ticket API
export interface TicketQueryParams {
  status?: TicketStatus
  priority?: TicketPriority
  categoryId?: number
  authorId?: number
  assignedToId?: number
  search?: string
  group?: 'ACTIVE' | 'COMPLETED'
  page?: number
  limit?: number
}

export interface PaginatedTickets {
  data: Ticket[]
  total: number
  page: number
  limit: number
  totalPages: number
}

export const getTickets = (params?: TicketQueryParams) => {
  const qs = new URLSearchParams()
  if (params) {
    for (const [key, value] of Object.entries(params)) {
      if (value !== undefined && value !== null && value !== '') {
        qs.set(key, String(value))
      }
    }
  }
  const query = qs.toString()
  return request<PaginatedTickets>(query ? `/tickets?${query}` : '/tickets')
}
export const getTicketById = (id: number | string) => request<Ticket>(`/tickets/${id}`)
export const createTicket = (data: Partial<Ticket>) =>
  request<Ticket>('/tickets', { method: 'POST', body: JSON.stringify(data) })
export const updateTicket = (id: number | string, data: Partial<Ticket>) =>
  request<Ticket>(`/tickets/${id}`, { method: 'PATCH', body: JSON.stringify(data) })
export const deleteTicket = (id: number | string) =>
  request<void>(`/tickets/${id}`, { method: 'DELETE' })

// Comment API
export const getCommentsByTicket = (ticketId: number | string) =>
  request<Comment[]>(`/comments?ticketId=${ticketId}`)
export const addComment = (data: Partial<Comment>) =>
  request<Comment>('/comments', { method: 'POST', body: JSON.stringify(data) })
export const deleteComment = (id: number | string) =>
  request<void>(`/comments/${id}`, { method: 'DELETE' })
