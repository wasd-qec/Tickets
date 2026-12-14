<script setup lang="ts">
import { ref, onMounted } from 'vue'
import {
  getCategories,
  createCategory,
  updateCategory,
  deleteCategory,
  getTickets,
} from '@/services/api'
import type { Category } from '@/Data/Categories'
import type { Ticket } from '@/Data/Ticket'
import { useToast } from '@/composables/useToast'
import ConfirmModal from '@/components/ConfirmModal.vue'

const { showToast } = useToast()

const categories = ref<Category[]>([])
const tickets = ref<Ticket[]>([])
const isLoading = ref(true)
const errorMessage = ref('')

const isModalOpen = ref(false)
const modalMode = ref<'create' | 'edit'>('create')
const editingId = ref<number | string | null>(null)
const formName = ref('')
const formDescription = ref('')
const formError = ref('')
const isSaving = ref(false)

const deletingCategory = ref<Category | null>(null)

async function loadData() {
  isLoading.value = true
  errorMessage.value = ''
  try {
    const [cList, tList] = await Promise.all([getCategories(), getTickets()])
    categories.value = cList
    tickets.value = tList
  } catch {
    errorMessage.value = 'Failed to load categories. Is the server running?'
  } finally {
    isLoading.value = false
  }
}

onMounted(() => {
  loadData()
})

function getUsageCount(cat: Category): number {
  return tickets.value.filter(
    (t) =>
      String(t.categoryId) === String(cat.id) &&
      t.status !== 'CLOSED' &&
      t.status !== 'CANCELLED',
  ).length
}

function openCreateModal() {
  modalMode.value = 'create'
  editingId.value = null
  formName.value = ''
  formDescription.value = ''
  formError.value = ''
  isModalOpen.value = true
}

function openEditModal(cat: Category) {
  modalMode.value = 'edit'
  editingId.value = cat.id
  formName.value = cat.name
  formDescription.value = cat.description ?? ''
  formError.value = ''
  isModalOpen.value = true
}

function closeModal() {
  isModalOpen.value = false
  formName.value = ''
  formDescription.value = ''
  formError.value = ''
}

async function handleSave() {
  const trimmedName = formName.value.trim()
  const trimmedDesc = formDescription.value.trim()

  if (!trimmedName) {
    formError.value = 'Category name is required.'
    return
  }

  const duplicate = categories.value.some(
    (c) =>
      c.name.toLowerCase() === trimmedName.toLowerCase() &&
      String(c.id) !== String(editingId.value),
  )
  if (duplicate) {
    formError.value = 'A category with this name already exists.'
    return
  }

  isSaving.value = true
  formError.value = ''
  try {
    if (modalMode.value === 'create') {
      const created = await createCategory({
        name: trimmedName,
        description: trimmedDesc || undefined,
      })
      categories.value.push(created)
      showToast('Category created', 'success')
    } else if (editingId.value !== null) {
      const updated = await updateCategory(editingId.value, {
        name: trimmedName,
        description: trimmedDesc || undefined,
      })
      const idx = categories.value.findIndex((c) => String(c.id) === String(editingId.value))
      if (idx !== -1) {
        categories.value[idx] = updated
      }
      showToast('Category updated', 'success')
    }
    closeModal()
  } catch {
    formError.value = 'Failed to save category.'
    showToast('Failed to save category', 'error')
  } finally {
    isSaving.value = false
  }
}

function requestDelete(cat: Category) {
  const count = getUsageCount(cat)
  if (count > 0) {
    showToast(`Cannot delete: used by ${count} ticket(s)`, 'error')
    return
  }
  deletingCategory.value = cat
}

async function handleDelete() {
  if (!deletingCategory.value) return
  const target = deletingCategory.value
  deletingCategory.value = null

  try {
    await deleteCategory(target.id)
    categories.value = categories.value.filter((c) => String(c.id) !== String(target.id))
    showToast('Category deleted', 'success')
  } catch {
    showToast('Failed to delete category', 'error')
  }
}
</script>

<template>
  <div class="categories-page">
    <div class="page-header">
      <div>
        <h2>Categories</h2>
        <p class="page-subtitle">Manage support ticket categories</p>
      </div>
      <button type="button" class="btn-primary" @click="openCreateModal">
        + Add Category
      </button>
    </div>

    <div v-if="isLoading" class="state-box">Loading categories...</div>

    <div v-else-if="errorMessage" class="state-box error-box">
      <p>{{ errorMessage }}</p>
      <button type="button" class="btn-primary" @click="loadData">Retry</button>
    </div>

    <div v-else-if="categories.length === 0" class="state-box">
      <p>No categories found.</p>
      <button type="button" class="btn-primary" @click="openCreateModal">Add Category</button>
    </div>

    <div v-else class="table-card">
      <table>
        <thead>
          <tr>
            <th class="col-id">ID</th>
            <th>Name</th>
            <th>Description</th>
            <th class="col-usage">Tickets</th>
            <th class="col-actions">Actions</th>
          </tr>
        </thead>
        <tbody>
          <tr v-for="cat in categories" :key="cat.id">
            <td class="col-id">#{{ cat.id }}</td>
            <td class="cat-name">{{ cat.name }}</td>
            <td class="cat-desc">{{ cat.description || '—' }}</td>
            <td class="col-usage">
              <span class="usage-badge">{{ getUsageCount(cat) }} ticket(s)</span>
            </td>
            <td class="col-actions">
              <button type="button" class="btn-link edit" @click="openEditModal(cat)">Edit</button>
              <button
                type="button"
                class="btn-link delete"
                :disabled="getUsageCount(cat) > 0"
                @click="requestDelete(cat)"
              >
                Delete
              </button>
            </td>
          </tr>
        </tbody>
      </table>
    </div>

    <div v-if="isModalOpen" class="modal-backdrop" @click.self="closeModal">
      <div class="modal-card">
        <h3>{{ modalMode === 'create' ? 'Add Category' : 'Edit Category' }}</h3>
        <form class="modal-form" @submit.prevent="handleSave">
          <div class="form-group">
            <label for="cat-name">Name</label>
            <input
              id="cat-name"
              v-model="formName"
              type="text"
              placeholder="e.g. Network, Hardware"
              required
            />
          </div>

          <div class="form-group">
            <label for="cat-desc">Description</label>
            <textarea
              id="cat-desc"
              v-model="formDescription"
              rows="3"
              placeholder="Optional description..."
            ></textarea>
          </div>

          <div v-if="formError" class="form-error">{{ formError }}</div>

          <div class="modal-actions">
            <button type="button" class="btn-secondary" @click="closeModal">Cancel</button>
            <button type="submit" class="btn-primary" :disabled="isSaving">
              {{ isSaving ? 'Saving...' : 'Save' }}
            </button>
          </div>
        </form>
      </div>
    </div>

    <ConfirmModal
      :open="Boolean(deletingCategory)"
      title="Delete Category"
      :message="`Are you sure you want to delete '${deletingCategory?.name ?? ''}'?`"
      confirm-label="Delete"
      :danger="true"
      @confirm="handleDelete"
      @cancel="deletingCategory = null"
    />
  </div>
</template>

<style scoped>
.categories-page {
  padding: 1.5rem;
  display: flex;
  flex-direction: column;
  gap: 1.25rem;
}

.page-header {
  display: flex;
  align-items: center;
  justify-content: space-between;
  flex-wrap: wrap;
  gap: 1rem;
}

.page-header h2 {
  margin: 0;
  font-size: var(--text-2xl);
  color: var(--text);
}

.page-subtitle {
  margin: 0.25rem 0 0;
  font-size: var(--text-sm);
  color: var(--text-muted);
}

.btn-primary {
  padding: 0.55rem 1rem;
  border: none;
  border-radius: var(--radius-sm);
  background-color: var(--primary);
  color: var(--surface);
  font-size: var(--text-sm);
  font-weight: 600;
  cursor: pointer;
}

.btn-primary:hover:not(:disabled) {
  background-color: var(--primary-hover);
}

.btn-primary:disabled {
  opacity: 0.6;
  cursor: not-allowed;
}

.btn-secondary {
  padding: 0.55rem 1rem;
  border: 1px solid var(--border-strong);
  border-radius: var(--radius-sm);
  background-color: var(--surface);
  color: var(--text-secondary);
  font-size: var(--text-sm);
  font-weight: 500;
  cursor: pointer;
}

.btn-secondary:hover {
  background-color: var(--bg);
}

.state-box {
  background-color: var(--surface);
  border: 1px solid var(--border);
  border-radius: var(--radius-md);
  padding: 2.5rem 1.5rem;
  text-align: center;
  color: var(--text-muted);
  font-size: var(--text-sm);
}

.state-box p {
  margin: 0 0 0.75rem;
}

.error-box {
  background-color: var(--danger-bg);
  border-color: var(--danger-border);
  color: var(--danger-text);
}

.table-card {
  background-color: var(--surface);
  border: 1px solid var(--border);
  border-radius: var(--radius-md);
  overflow: hidden;
}

table {
  width: 100%;
  border-collapse: collapse;
  font-size: var(--text-sm);
  text-align: left;
}

th {
  background-color: var(--bg);
  color: var(--text-subtle);
  font-weight: 600;
  padding: 0.75rem 1rem;
  border-bottom: 1px solid var(--border);
}

td {
  padding: 0.85rem 1rem;
  border-bottom: 1px solid var(--surface-muted);
  color: var(--text);
  vertical-align: middle;
}

.col-id {
  width: 72px;
  color: var(--text-muted);
  font-weight: 600;
}

.cat-name {
  font-weight: 600;
  color: var(--text);
}

.cat-desc {
  color: var(--text-muted);
}

.col-usage {
  width: 130px;
}

.usage-badge {
  background-color: var(--surface-muted);
  color: var(--text-secondary);
  padding: 0.2rem 0.55rem;
  border-radius: var(--radius-full);
  font-size: var(--text-xs);
  font-weight: 600;
}

.col-actions {
  width: 140px;
  text-align: right;
  white-space: nowrap;
}

.btn-link {
  background: none;
  border: none;
  font-size: var(--text-sm);
  font-weight: 500;
  cursor: pointer;
  padding: 0.25rem 0.45rem;
}

.btn-link.edit {
  color: var(--primary);
}

.btn-link.edit:hover {
  text-decoration: underline;
}

.btn-link.delete {
  color: var(--danger);
}

.btn-link.delete:hover:not(:disabled) {
  text-decoration: underline;
}

.btn-link.delete:disabled {
  color: var(--border-strong);
  cursor: not-allowed;
}

.modal-backdrop {
  position: fixed;
  inset: 0;
  background-color: var(--backdrop);
  display: flex;
  align-items: center;
  justify-content: center;
  padding: 1rem;
  z-index: 1000;
}

.modal-card {
  background-color: var(--surface);
  border-radius: var(--radius-lg);
  width: 100%;
  max-width: 440px;
  padding: 1.5rem;
  box-shadow: var(--shadow-lg);
}

.modal-card h3 {
  margin: 0 0 1.25rem;
  font-size: var(--text-lg);
  color: var(--text);
}

.modal-form {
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
  font-size: var(--text-sm);
  font-weight: 600;
  color: var(--text-secondary);
}

.form-group input,
.form-group textarea {
  width: 100%;
  padding: 0.6rem 0.75rem;
  border: 1px solid var(--border-strong);
  border-radius: var(--radius-sm);
  font-size: var(--text-sm);
  color: var(--text);
  background-color: var(--surface);
  outline: none;
}

.form-group input:focus,
.form-group textarea:focus {
  border-color: var(--primary);
  box-shadow: 0 0 0 2px var(--primary-ring);
}

.form-error {
  background-color: var(--danger-bg);
  border: 1px solid var(--danger-border);
  color: var(--danger-text);
  padding: 0.5rem 0.75rem;
  border-radius: var(--radius-sm);
  font-size: var(--text-sm);
}

.modal-actions {
  display: flex;
  justify-content: flex-end;
  gap: 0.75rem;
  margin-top: 0.5rem;
}
</style>
