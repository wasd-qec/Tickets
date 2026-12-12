<script setup lang="ts">
import { ref, onMounted } from 'vue'
import type { Category } from '@/Data/Categories'
import { getCategories } from '@/services/api'

const categories = ref<Category[]>([])
const selectedCategoryId = ref<number | ''>('')

onMounted(async () => {
  try {
    categories.value = await getCategories()
    // Default to the first category if available
    if (categories.value.length > 0 && categories.value[0]) {
      selectedCategoryId.value = categories.value[0].id
    }
  } catch (error) {
    console.error('Failed to load categories', error)
  }
})
</script>

<template>
  <div class="new-ticket-page">
    <h2 class="page-title">New Ticket</h2>
    <div class="form-card">
      <label class="field-label">Category</label>
      <select v-model="selectedCategoryId" class="form-select">
        <option value="" disabled>Select a category</option>
        <option
          v-for="cat in categories"
          :key="cat.id"
          :value="cat.id">
          {{ cat.name }}
        </option>
      </select>
    </div>
  </div>
</template>

<style scoped>
.new-ticket-page {
  max-width: 640px;
  margin: 0 auto;
  padding: 1.5rem;
}

.page-title {
  margin: 0 0 1rem;
  font-size: var(--text-2xl);
  color: var(--text);
}

.form-card {
  background-color: var(--surface);
  border: 1px solid var(--border);
  border-radius: var(--radius-lg);
  padding: 1.5rem;
  display: flex;
  flex-direction: column;
  gap: 0.5rem;
  box-shadow: var(--shadow-sm);
}

.field-label {
  font-size: var(--text-sm);
  font-weight: 600;
  color: var(--text-secondary);
}

.form-select {
  width: 100%;
  padding: 0.6rem 0.75rem;
  border: 1px solid var(--border-strong);
  border-radius: var(--radius-sm);
  font-size: var(--text-sm);
  color: var(--text);
  background-color: var(--surface);
  outline: none;
}

.form-select:focus {
  border-color: var(--primary);
  box-shadow: 0 0 0 2px var(--primary-ring);
}
</style>
