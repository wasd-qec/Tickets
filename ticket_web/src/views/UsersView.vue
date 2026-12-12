<script setup lang="ts">
import { ref, onMounted } from 'vue'
import { getUsers, createUser, updateUser, deleteUser } from '@/services/api'
import type { Role, User } from '@/Data/User'
import { useAuthStore } from '@/stores/auth'
import { useToast } from '@/composables/useToast'
import RoleBadge from '@/components/RoleBadge.vue'
import ConfirmModal from '@/components/ConfirmModal.vue'

const auth = useAuthStore()
const { showToast } = useToast()

const users = ref<User[]>([])
const isLoading = ref(true)
const errorMessage = ref('')

const isModalOpen = ref(false)
const modalMode = ref<'create' | 'edit'>('create')
const editingId = ref<number | string | null>(null)
const formUsername = ref('')
const formPassword = ref('')
const formRole = ref<Role>('CLIENT')
const formError = ref('')
const isSaving = ref(false)

const deletingUser = ref<User | null>(null)

async function loadUsers() {
  isLoading.value = true
  errorMessage.value = ''
  try {
    users.value = await getUsers()
  } catch {
    errorMessage.value = 'Failed to load users. Is the server running?'
  } finally {
    isLoading.value = false
  }
}

onMounted(() => {
  loadUsers()
})

function isSelf(user: User): boolean {
  return auth.currentUser !== null && String(user.id) === String(auth.currentUser.id)
}

function openCreateModal() {
  modalMode.value = 'create'
  editingId.value = null
  formUsername.value = ''
  formPassword.value = ''
  formRole.value = 'CLIENT'
  formError.value = ''
  isModalOpen.value = true
}

function openEditModal(user: User) {
  modalMode.value = 'edit'
  editingId.value = user.id
  formUsername.value = user.username
  formPassword.value = ''
  formRole.value = user.role
  formError.value = ''
  isModalOpen.value = true
}

function closeModal() {
  isModalOpen.value = false
  formUsername.value = ''
  formPassword.value = ''
  formError.value = ''
}

async function handleSave() {
  const trimmedUsername = formUsername.value.trim()

  if (trimmedUsername.length < 3 || !/^[a-zA-Z0-9_]+$/.test(trimmedUsername)) {
    formError.value = 'Username must be alphanumeric/underscore and at least 3 characters.'
    return
  }

  if (modalMode.value === 'create' && formPassword.value.length < 6) {
    formError.value = 'Password must be at least 6 characters.'
    return
  }

  const duplicate = users.value.some(
    (u) =>
      u.username.toLowerCase() === trimmedUsername.toLowerCase() &&
      String(u.id) !== String(editingId.value),
  )
  if (duplicate) {
    formError.value = 'A user with this username already exists.'
    return
  }

  isSaving.value = true
  formError.value = ''
  try {
    if (modalMode.value === 'create') {
      const created = await createUser({
        username: trimmedUsername,
        password: formPassword.value,
        role: formRole.value,
      })
      users.value.push(created)
      showToast('User created', 'success')
    } else if (editingId.value !== null) {
      const updated = await updateUser(editingId.value, {
        username: trimmedUsername,
        role: formRole.value,
      })
      const idx = users.value.findIndex((u) => String(u.id) === String(editingId.value))
      if (idx !== -1) {
        users.value[idx] = updated
      }
      if (auth.currentUser && String(auth.currentUser.id) === String(editingId.value)) {
        auth.setUser(updated)
      }
      showToast('User updated', 'success')
    }
    closeModal()
  } catch {
    formError.value = 'Failed to save user.'
    showToast('Failed to save user', 'error')
  } finally {
    isSaving.value = false
  }
}

function requestDelete(user: User) {
  if (isSelf(user)) {
    showToast('You cannot delete your own account.', 'error')
    return
  }
  deletingUser.value = user
}

async function handleDelete() {
  if (!deletingUser.value) return
  const target = deletingUser.value
  deletingUser.value = null

  try {
    await deleteUser(target.id)
    users.value = users.value.filter((u) => String(u.id) !== String(target.id))
    showToast('User deleted', 'success')
  } catch {
    showToast('Failed to delete user', 'error')
  }
}
</script>

<template>
  <div class="users-page">
    <div class="page-header">
      <div>
        <h2>Users</h2>
        <p class="page-subtitle">Manage user accounts and roles</p>
      </div>
      <button type="button" class="btn-primary" @click="openCreateModal">
        + Add User
      </button>
    </div>

    <div v-if="isLoading" class="state-box">Loading users...</div>

    <div v-else-if="errorMessage" class="state-box error-box">
      <p>{{ errorMessage }}</p>
      <button type="button" class="btn-primary" @click="loadUsers">Retry</button>
    </div>

    <div v-else-if="users.length === 0" class="state-box">
      <p>No users found.</p>
      <button type="button" class="btn-primary" @click="openCreateModal">Add User</button>
    </div>

    <div v-else class="table-card">
      <table>
        <thead>
          <tr>
            <th class="col-id">ID</th>
            <th>Username</th>
            <th class="col-role">Role</th>
            <th class="col-actions">Actions</th>
          </tr>
        </thead>
        <tbody>
          <tr v-for="user in users" :key="user.id">
            <td class="col-id">#{{ user.id }}</td>
            <td class="user-name-cell">
              <span class="user-name">{{ user.username }}</span>
              <span v-if="isSelf(user)" class="self-tag">(You)</span>
            </td>
            <td class="col-role">
              <RoleBadge :role="user.role" />
            </td>
            <td class="col-actions">
              <button type="button" class="btn-link edit" @click="openEditModal(user)">Edit</button>
              <button
                type="button"
                class="btn-link delete"
                :disabled="isSelf(user)"
                @click="requestDelete(user)"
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
        <h3>{{ modalMode === 'create' ? 'Add User' : 'Edit User' }}</h3>
        <form class="modal-form" @submit.prevent="handleSave">
          <div class="form-group">
            <label for="user-name">Username</label>
            <input
              id="user-name"
              v-model="formUsername"
              type="text"
              placeholder="e.g. john_doe"
              required
            />
          </div>

          <div v-if="modalMode === 'create'" class="form-group">
            <label for="user-password">Password</label>
            <input
              id="user-password"
              v-model="formPassword"
              type="password"
              placeholder="Minimum 6 characters"
              required
            />
          </div>

          <div class="form-group">
            <label for="user-role">Role</label>
            <select id="user-role" v-model="formRole">
              <option value="CLIENT">CLIENT</option>
              <option value="TECHNICIAN">TECHNICIAN</option>
              <option value="ADMIN">ADMIN</option>
            </select>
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
      :open="Boolean(deletingUser)"
      title="Delete User"
      :message="`Are you sure you want to delete user '${deletingUser?.username ?? ''}'?`"
      confirm-label="Delete"
      :danger="true"
      @confirm="handleDelete"
      @cancel="deletingUser = null"
    />
  </div>
</template>

<style scoped>
.users-page {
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

.user-name-cell {
  display: flex;
  align-items: center;
  gap: 0.45rem;
}

.user-name {
  font-weight: 600;
  color: var(--text);
}

.self-tag {
  font-size: var(--text-xs);
  font-weight: 600;
  color: var(--primary);
}

.col-role {
  width: 140px;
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
.form-group select {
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
.form-group select:focus {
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
