<script setup lang="ts">
import { ref } from 'vue'
import { useRouter } from 'vue-router'
import { useAuthStore } from '@/stores/auth'
import { getUsers } from '@/services/api'

const username = ref('')
const password = ref('')
const isLoading = ref(false)
const errorMessage = ref('')
const router = useRouter()
const auth = useAuthStore()

async function handleLogin() {
  errorMessage.value = ''

  if (!username.value.trim() || !password.value) {
    errorMessage.value = 'Please enter both username and password.'
    return
  }

   try {
    isLoading.value = true
    const user = await auth.login(username.value)
    if (!user) {
      errorMessage.value = 'User not found. Try: client, tech, or admin'
      return
    }
    router.push(auth.homeRoute)
  } catch {
    errorMessage.value = 'Failed to connect to the server. Is json-server running?'
  } finally {
    isLoading.value = false
  }
}
</script>

<template>
  <div class="login-container">
    <h2>Login</h2>

    <div v-if="errorMessage" class="error-banner">
      {{ errorMessage }}
    </div>

    <form @submit.prevent="handleLogin">
      <p class="title">Username</p>
      <input v-model="username" type="text" placeholder="Enter Username" />

      <p class="title">Password</p>
      <input v-model="password" type="password" placeholder="Enter your Password" />

      <button type="submit" :disabled="isLoading">
        {{ isLoading ? 'Logging in..' : 'login' }}
      </button>
    </form>
  </div>
</template>

<style scoped>
.login-container {
  max-width: 360px;
  margin: 2rem auto;
  padding: 1.5rem;
}

.error-banner {
  background-color: #fee2e2;
  border: 1px solid #ef4444;
  color: #b91c1c;
  padding: 0.5rem 0.75rem;
  border-radius: 4px;
  margin-bottom: 1rem;
  font-size: 0.875rem;
}

.title {
  font-size: 0.875rem;
  font-weight: 600;
  margin: 0.75rem 0 0.25rem;
}

input {
  width: 100%;
  padding: 0.5rem;
  box-sizing: border-box;
}

button {
  margin-top: 1rem;
  padding: 0.5rem 1rem;
  cursor: pointer;
}
</style>
