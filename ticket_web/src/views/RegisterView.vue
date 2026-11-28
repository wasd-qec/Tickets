<script setup lang="ts">
import { ref } from 'vue'
import { useRouter } from 'vue-router'
import { createUser, getUsers } from '@/services/api'

const username = ref("")
const password = ref("")
const router = useRouter()
const errorMessage = ref('')
const isLoading = ref(false)

async function SubmitRegistration() {

  const user = username.value.trim()
  const pass = password.value

  if (!user || !pass) {
    errorMessage.value='Please enter both username and password.'
    return
  }
  if (user.length < 3) {
    errorMessage.value='Username must be at least 3 characters long.'
    return
  }
  if (pass.length < 6) {
    errorMessage.value='Password must be at least 6 characters long.'
    return
  }

  try {
    isLoading.value = true;
    const users = await getUsers();
    const match = users.find((u)=>user===u.username);
    if(match){
      errorMessage.value = 'user name already exist';
      return;
    }
    
    await createUser({
      username: user,
      password: pass,
      role: 'CLIENT',
    })
    
    alert('Registration successful! Please log in.')
    router.push('/login')
  } catch (error) {
    alert('Failed to register. Is the server running?')
  }
  finally{
    isLoading.value=false;
  }
}
</script>
<template>
  <div>RegisterView</div>
  <form @submit.prevent="SubmitRegistration">
    <p>Username</p>
    <input v-model="username" type="text" placeholder="Enter your username" />

    <p>Password</p>
    <input v-model="password" type="password" placeholder="Enter your password"/>
    <div v-if="errorMessage" class="error-message">
    {{ errorMessage }}
    </div>
    <button type="button" @click="SubmitRegistration" :disabled="isLoading">
    {{ isLoading ? 'Registering' : 'register' }}
    </button>
  </form>
  
</template>

<style scoped>
.auth-page {
  min-height: 100vh;
  display: flex;
  align-items: center;
  justify-content: center;
  background-color: #f8fafc;
  padding: 1.5rem;
}

.auth-card {
  background: #ffffff;
  border: 1px solid #e2e8f0;
  border-radius: 12px;
  max-width: 420px;
  width: 100%;
  padding: 2rem;
  box-shadow: 0 4px 6px -1px rgba(0, 0, 0, 0.05);
}

.auth-header {
  text-align: center;
  margin-bottom: 1.75rem;
}

.brand-logo {
  display: inline-flex;
  align-items: center;
  gap: 0.5rem;
  font-weight: 700;
  font-size: 1.25rem;
  color: #0f172a;
  text-decoration: none;
  margin-bottom: 1rem;
}

.brand-icon {
  background: #2563eb;
  color: #ffffff;
  font-size: 0.75rem;
  font-weight: 800;
  padding: 0.25rem 0.5rem;
  border-radius: 6px;
}

.auth-title {
  font-size: 1.35rem;
  font-weight: 700;
  color: #0f172a;
  margin: 0 0 0.25rem 0;
}

.auth-subtitle {
  color: #64748b;
  font-size: 0.875rem;
  margin: 0;
}

.alert-error {
  background: #fef2f2;
  border: 1px solid #fecaca;
  color: #b91c1c;
  padding: 0.65rem 0.85rem;
  border-radius: 6px;
  font-size: 0.85rem;
  margin-bottom: 1rem;
}

.auth-form {
  display: flex;
  flex-direction: column;
  gap: 1rem;
}

.form-group {
  display: flex;
  flex-direction: column;
  gap: 0.35rem;
}

.form-group label {
  font-size: 0.85rem;
  font-weight: 600;
  color: #334155;
}

.form-group input {
  padding: 0.6rem 0.85rem;
  border: 1px solid #cbd5e1;
  border-radius: 6px;
  font-size: 0.9rem;
  outline: none;
}

.form-group input:focus {
  border-color: #2563eb;
  box-shadow: 0 0 0 2px rgba(37, 99, 235, 0.15);
}

.field-error {
  color: #dc2626;
  font-size: 0.75rem;
}

.btn-submit {
  background: #2563eb;
  color: #ffffff;
  border: none;
  border-radius: 6px;
  padding: 0.7rem;
  font-weight: 600;
  cursor: pointer;
  margin-top: 0.5rem;
  transition: background 0.15s ease;
}

.btn-submit:hover:not(:disabled) {
  background: #1d4ed8;
}

.btn-submit:disabled {
  opacity: 0.6;
  cursor: not-allowed;
}

.auth-footer {
  text-align: center;
  font-size: 0.85rem;
  color: #64748b;
  margin-top: 1.5rem;
  margin-bottom: 0;
}

.auth-footer a {
  color: #2563eb;
  text-decoration: none;
  font-weight: 500;
}

.auth-footer a:hover {
  text-decoration: underline;
}
</style>
