import type { Category } from '@/Data/Categories'
import type { User } from '@/Data/User'

export function getCategoryName(categories: Category[], catId?: number): string {
  if (!catId) return 'General'
  return categories.find((c) => Number(c.id) === Number(catId))?.name ?? 'General'
}

export function getUserName(users: User[], userId?: number): string {
  if (!userId) return 'Unknown'
  return users.find((u) => Number(u.id) === Number(userId))?.username ?? `User #${userId}`
}
