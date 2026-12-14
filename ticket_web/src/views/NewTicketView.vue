<script setup lang="ts">
import { ref, onMounted } from 'vue'
import type { Category } from '@/Data/Categories'
import { createTicket, getCategories } from '@/services/api'
import type { TicketPriority } from '@/Data/Ticket'
import { useRouter } from 'vue-router'
import { useAuthStore } from '@/stores/auth'

const categories = ref<Category[]>([])
const selectedCategoryId = ref<number | ''>('')
const description = ref('')
const title = ref('')
const priority = ref<TicketPriority>('MEDIUM')
const errorMessage = ref('')
const router = useRouter()
const auth = useAuthStore()
const isSubmitting = ref(false)

async function handleSubmit(){
  errorMessage.value='';
  if(title.value.trim()==''){
    errorMessage.value='Title is empty'
    return;
  }
  if(description.value.trim()==''){
    errorMessage.value='Description is empty'
    return;
  }
  if(!selectedCategoryId.value){
    errorMessage.value='Please select a category'
    return;
  }
  if(!auth.currentUser){
    errorMessage.value = 'You must be logged in'
    return;
  }
  isSubmitting.value = true
  try {
    const created = await createTicket({
      title: title.value.trim(),
      description: description.value.trim(),
      priority: priority.value,
      status: 'OPEN',
      categoryId: Number(selectedCategoryId.value),
      authorId: auth.currentUser.id,
    })
    router.push(`/tickets/${created.id}`)
  } catch {
    errorMessage.value = 'Failed to create ticket. Is the server running?'
  } finally {
    isSubmitting.value = false
  }
}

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
      <label class="field-label">Title</label>
      <input v-model="title" type="text"/>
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
      <label for="ticket-desc" class="field-label">Description</label>
      <textarea
      id="ticket-desc"
      v-model="description"
      rows="5"
      placeholder="Describe your issue in detail..."
      class="form-textarea"
      ></textarea>
      <div v-if="errorMessage" class="error-banner">{{ errorMessage }}</div>
      <button
      type="button"
      class="button"
      :disabled="isSubmitting"
      @click="handleSubmit"
    >
    {{ isSubmitting ? 'Creating...' : 'Create' }}
    </button>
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
.form-textarea {
  width: 100%;
  padding: 0.6rem 0.75rem;
  border: 1px solid var(--border-strong);
  border-radius: var(--radius-sm);
  font-size: var(--text-sm);
  color: var(--text);
  background-color: var(--surface);
  resize: vertical;
  outline: none;
}

.form-textarea:focus {
  border-color: var(--primary);
  box-shadow: 0 0 0 2px var(--primary-ring);
}
.button {
  align-self: flex-end;
  margin-top: 0.75rem;
  padding: 0.6rem 1.25rem;
  border: none;
  border-radius: var(--radius-sm);
  background-color: var(--primary);
  color: var(--surface);
  font-size: var(--text-sm);
  font-weight: 600;
  cursor: pointer;
}

.button:hover:not(:disabled) {
  background-color: var(--primary-hover);
}
</style>
