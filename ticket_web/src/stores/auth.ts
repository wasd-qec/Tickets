import { ref, computed } from 'vue'
import { defineStore } from 'pinia'
import type { User } from '@/Data/User'
import { getMeApi, loginApi, registerApi } from '@/services/api'

const TOKEN_KEY = 'helpdesk_token'

export const useAuthStore = defineStore('auth', () => {
  const currentUser = ref<User | null>(null)
  const isStaff = computed(
    () => currentUser.value?.role === 'TECHNICIAN' || currentUser.value?.role === 'ADMIN',
  )
  const isLoggedIn = computed(() => currentUser.value !== null)
  const homeRoute = computed(() => {
    if (currentUser.value?.role === 'TECHNICIAN' || currentUser.value?.role === 'ADMIN') {
      return '/queue'
    }
    return '/tickets'
  })

  function setUser(user: User) {
    currentUser.value = user
  }

  function clearUser() {
    currentUser.value = null
    localStorage.removeItem(TOKEN_KEY)
  }

  async function initAuth(): Promise<void> {
    const token = localStorage.getItem(TOKEN_KEY)
    if (!token) return
    try {
      currentUser.value = await getMeApi()
    } catch {
      clearUser()
    }
  }

  async function login(username: string, password: string): Promise<User | null> {
    try {
      const res = await loginApi(username.trim(), password)
      localStorage.setItem(TOKEN_KEY, res.accessToken)
      currentUser.value = res.user
      return res.user
    } catch {
      return null
    }
  }

  async function register(username: string, password: string): Promise<User> {
    const res = await registerApi(username.trim(), password)
    localStorage.setItem(TOKEN_KEY, res.accessToken)
    currentUser.value = res.user
    return res.user
  }

  return {
    currentUser,
    isLoggedIn,
    homeRoute,
    isStaff,
    setUser,
    clearUser,
    initAuth,
    login,
    register,
  }
})
