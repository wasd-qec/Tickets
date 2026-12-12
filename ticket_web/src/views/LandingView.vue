<script setup lang="ts">
import { RouterLink } from 'vue-router'
</script>

<template>
  <div class="landing-container">
    <div class="button-group">
      <RouterLink to="/login" class="btn btn-login">
        Log In
      </RouterLink>
      <RouterLink to="/Register" class="btn btn-register">
        Register
      </RouterLink>
    </div>
  </div>
</template>

<style scoped>
.landing-container {
  min-height: 100vh;
  display: flex;
  align-items: center;
  justify-content: center;
  background-color: var(--bg);
}

.button-group {
  display: flex;
  gap: 1rem;
}

.btn {
  display: inline-flex;
  align-items: center;
  justify-content: center;
  padding: 0.75rem 1.75rem;
  font-size: var(--text-base);
  font-weight: 600;
  border-radius: var(--radius-md);
  text-decoration: none;
  cursor: pointer;
  transition: all 0.15s ease-in-out;
  border: 1px solid transparent;
}

.btn-login {
  background-color: var(--surface);
  color: var(--text);
  border-color: var(--border-strong);
}

.btn-login:hover {
  background-color: var(--surface-muted);
  border-color: var(--border-hover);
}

.btn-register {
  background-color: var(--primary);
  color: var(--surface);
}

.btn-register:hover {
  background-color: var(--primary-hover);
}
</style>
