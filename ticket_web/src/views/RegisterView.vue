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
