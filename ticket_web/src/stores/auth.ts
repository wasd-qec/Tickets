import { ref, computed } from 'vue'
import { defineStore } from 'pinia'
import type { User } from '@/Data/User'
import { getUsers } from '@/services/api'

const STORAGE_KEY = 'helpdesk_user'

function loadStoredUser(): User | null {
  try {
    const raw = localStorage.getItem(STORAGE_KEY)
    return raw ? (JSON.parse(raw) as User) : null
  } catch {
    return null
  }
}

export const useAuthStore = defineStore('auth', () => {
  // 1. State: current user reference
  const currentUser = ref<User | null>(loadStoredUser())
  const isStaff = computed(
    () => currentUser.value?.role === 'TECHNICIAN' || currentUser.value?.role === 'ADMIN',
  )
  // 2. Computed: login status & landing destination based on role
  const isLoggedIn = computed(() => currentUser.value !== null)
  const homeRoute = computed(() => {
    if (currentUser.value?.role === 'TECHNICIAN' || currentUser.value?.role === 'ADMIN') {
      return '/queue'
    }
    return '/tickets'
  })

  async function login(username: string): Promise<User | null> {
    try {
      const users = await getUsers()
      const found = users.find((u) => u.username.toLowerCase() === username.trim().toLowerCase())
      if (found) {
        setUser(found)
        return found
      }
    } catch {
      return null
    }
    return null
  }
  // 3. Actions: mutate state
  function setUser(user: User) {
    currentUser.value = user
    localStorage.setItem(STORAGE_KEY, JSON.stringify(user))
  }

  function clearUser() {
    currentUser.value = null
    localStorage.removeItem(STORAGE_KEY)
  }

  return {
    currentUser,
    isLoggedIn,
    homeRoute,
    isStaff,
    setUser,
    clearUser,
    login,
  }
})
