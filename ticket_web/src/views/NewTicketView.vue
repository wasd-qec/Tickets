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
  <div>NewTicketView</div>
  <label>Category</label>
  <select v-model="selectedCategoryId">
  <option value="" disabled>Select a category</option>
  <option 
    v-for="cat in categories" 
    :key="cat.id" 
    :value="cat.id">
    {{ cat.name }}
  </option>
</select>
</template>
