<script setup lang="ts">
import { ref } from 'vue'
import { RouterLink, useRouter } from 'vue-router'
import { useAuthStore } from '@/stores/auth'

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
    const user = await auth.login(username.value, password.value)
    if (!user) {
      errorMessage.value = 'Invalid username or password.'
      return
    }
    router.push(auth.homeRoute)
  } catch {
    errorMessage.value = 'Failed to connect to the server.'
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
    <p class="back-link">
      <RouterLink to="/">← Back to home</RouterLink>
    </p>
  </div>
</template>

<style scoped>
.login-container {
  max-width: 380px;
  margin: 4rem auto;
  padding: 2rem;
  background-color: var(--surface);
  border: 1px solid var(--border);
  border-radius: var(--radius-lg);
  box-shadow: var(--shadow-sm);
}

.login-container h2 {
  margin: 0 0 1rem;
  font-size: var(--text-2xl);
  color: var(--text);
}

.error-banner {
  background-color: var(--danger-bg);
  border: 1px solid var(--danger-border);
  color: var(--danger-text);
  padding: 0.6rem 0.75rem;
  border-radius: var(--radius-sm);
  margin-bottom: 1rem;
  font-size: var(--text-sm);
}

.title {
  font-size: var(--text-sm);
  font-weight: 600;
  color: var(--text-secondary);
  margin: 0.75rem 0 0.25rem;
}

input {
  width: 100%;
  padding: 0.6rem 0.75rem;
  border: 1px solid var(--border-strong);
  border-radius: var(--radius-sm);
  font-size: var(--text-sm);
  color: var(--text);
  background-color: var(--surface);
  outline: none;
}

input:focus {
  border-color: var(--primary);
  box-shadow: 0 0 0 2px var(--primary-ring);
}

button {
  width: 100%;
  margin-top: 1.25rem;
  padding: 0.65rem 1rem;
  border: none;
  border-radius: var(--radius-sm);
  background-color: var(--primary);
  color: var(--surface);
  font-size: var(--text-sm);
  font-weight: 600;
  cursor: pointer;
}

button:hover:not(:disabled) {
  background-color: var(--primary-hover);
}

button:disabled {
  opacity: 0.6;
  cursor: not-allowed;
}

.back-link {
  margin: 1rem 0 0;
  text-align: center;
  font-size: var(--text-sm);
}

.back-link a {
  color: var(--primary);
  text-decoration: none;
}

.back-link a:hover {
  text-decoration: underline;
}
</style>
