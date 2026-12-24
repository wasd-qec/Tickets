<script setup lang="ts">
import { ref } from 'vue'
import { useRouter } from 'vue-router'
import { useAuthStore } from '@/stores/auth'

const username = ref("")
const password = ref("")
const confirmPassword = ref("")
const router = useRouter()
const auth = useAuthStore()
const errorMessage = ref('')
const isLoading = ref(false)

async function SubmitRegistration() {
  errorMessage.value = ''
  const user = username.value.trim()
  const pass = password.value

  if (!user || !pass) {
    errorMessage.value='Please enter both username and password.'
    return
  }
  if (user.length < 3 || user.length > 25) {
    errorMessage.value = 'Username must be between 3 and 25 characters long.'
    return
  }
  if (!/^[a-zA-Z0-9_]+$/.test(user)) {
    errorMessage.value = 'Username can only contain letters, numbers, and underscores.'
    return
  }
  if (pass.length < 6 || pass.length > 25) {
    errorMessage.value = 'Password must be between 6 and 25 characters long.'
    return
  }
  if (pass !== confirmPassword.value) {
    errorMessage.value = 'Passwords do not match.'
    return
  }

  try {
    isLoading.value = true
    await auth.register(user, pass)
    router.push(auth.homeRoute)
  } catch (error) {
    errorMessage.value = error instanceof Error ? error.message : 'Failed to register.'
  } finally {
    isLoading.value = false
  }
}
</script>
<template>
  <div class="register-container">
    <h2 class="register-title">Register</h2>
    <form @submit.prevent="SubmitRegistration">
      <p class="field-label">Username</p>
      <input v-model="username" type="text" placeholder="Enter your username" />

      <p class="field-label">Password</p>
      <input v-model="password" type="password" placeholder="Enter your password" />

      <p class="field-label">Confirm Password</p>
      <input v-model="confirmPassword" type="password" placeholder="Confirm your password" />
      <div v-if="errorMessage" class="error-message">
        {{ errorMessage }}
      </div>
      <button type="button" @click="SubmitRegistration" :disabled="isLoading">
        {{ isLoading ? 'Registering' : 'register' }}
      </button>
    </form>
  </div>
</template>

<style scoped>
.register-container {
  max-width: 380px;
  margin: 4rem auto;
  padding: 2rem;
  background-color: var(--surface);
  border: 1px solid var(--border);
  border-radius: var(--radius-lg);
  box-shadow: var(--shadow-sm);
}

.register-title {
  margin: 0 0 1rem;
  font-size: var(--text-2xl);
  color: var(--text);
}

.field-label {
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

.error-message {
  margin-top: 0.75rem;
  background-color: var(--danger-bg);
  border: 1px solid var(--danger-border);
  color: var(--danger-text);
  padding: 0.6rem 0.75rem;
  border-radius: var(--radius-sm);
  font-size: var(--text-sm);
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
</style>
