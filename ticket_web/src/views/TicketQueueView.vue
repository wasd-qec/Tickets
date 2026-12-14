<script setup lang="ts">
import { ref, onMounted, computed, watch } from 'vue'
import { getCategories, getTickets, getUsers } from '@/services/api'
import type { Ticket, TicketStatus } from '@/Data/Ticket'
import type { Category } from '@/Data/Categories'
import type { User } from '@/Data/User'
import { useAuthStore } from '@/stores/auth'
import { getCategoryName } from '@/utils/lookups'
import { useRouter} from 'vue-router'
import PriorityBadge from '@/components/PriorityBadge.vue'
import StatusBadge from '@/components/StatusBadge.vue'
  
const tickets = ref<Ticket[]>([]);
const categories = ref<Category[]>([]);
const users = ref<User[]>([]);
const isloading = ref(true);
const errorMessage = ref('');
const auth = useAuthStore();
const router = useRouter();

const search = ref('')
const statusFilter = ref('')
const priorityFilter = ref('')
const categoryFilter = ref('')
const currentPage = ref(1)
const pageSize = 10;
const activeToggle = ref<'All' | 'Active' | 'Completed'>('Active')
const activeStages: TicketStatus[] = ['OPEN', 'IN_PROGRESS', 'RESOLVED']
const completedStages: TicketStatus[] = ['CLOSED', 'CANCELLED']

function setToggle(toggle: 'All' | 'Active' | 'Completed') {
  activeToggle.value = toggle
  statusFilter.value = ''
  currentPage.value = 1
}
const availableStages = computed(() => {
  if (activeToggle.value === 'All') return [...activeStages, ...completedStages]
  return activeToggle.value === 'Active' ? activeStages : completedStages
})
const filteredTickets = computed(() => {
  const q = search.value.trim().toLowerCase()
  return tickets.value.filter((t) => {
    if (!availableStages.value.includes(t.status)) return false
    if (statusFilter.value && t.status !== statusFilter.value) return false
    if (priorityFilter.value && t.priority !== priorityFilter.value) return false
    if (categoryFilter.value !== '' && String(t.categoryId) !== String(categoryFilter.value)) return false
    if (q) {
      const matchTitle = t.title.toLowerCase().includes(q)
      const matchDesc = t.description?.toLowerCase().includes(q) ?? false
      if (!matchTitle && !matchDesc) return false
    }
    return true
  })
})
const totalPages = computed(() =>
  Math.max(1, Math.ceil(filteredTickets.value.length / pageSize)),
)
function resetFilters() {
  search.value = ''
  activeToggle.value = 'Active'
  statusFilter.value = ''
  priorityFilter.value = ''
  categoryFilter.value = ''
  currentPage.value = 1
}
watch([search, statusFilter, priorityFilter, categoryFilter], () => {
  currentPage.value = 1
})

function getAssigneeName(assignedToId?: number | string): string | null {
  if (assignedToId === undefined || assignedToId === null || assignedToId === '') return null
  const found = users.value.find((u) => String(u.id) === String(assignedToId))
  return found ? found.username : `User #${assignedToId}`
}

const paginatedTickets = computed(() => {
  const start = (currentPage.value - 1) * pageSize
  return filteredTickets.value.slice(start, start + pageSize)
})
async function loadingData(){
  if (!auth.isStaff) return
  isloading.value = true;
  errorMessage.value = '';
  try{
    const [tList, cList, uList] = await Promise.all([
      getTickets(),
      getCategories(),
      getUsers(),
    ]);
    tickets.value = tList;
    categories.value = cList;
    users.value = uList;
  }
  catch {
    errorMessage.value = 'Failed to load your tickets. Is the server running?'
  } finally {
    isloading.value = false
  }
}
  onMounted(async () => {
    loadingData();
  })

</script>
<template>
  <div class="queue-page">
    <div class="page-header">
      <h2>Ticket Queue</h2>
      <div class="toggle-group">
        <button type="button" :class="{ active: activeToggle === 'All' }" @click="setToggle('All')">All</button>
        <button type="button" :class="{ active: activeToggle === 'Active' }" @click="setToggle('Active')">Active</button>
        <button type="button" :class="{ active: activeToggle === 'Completed' }" @click="setToggle('Completed')">Completed</button>
      </div>
    </div>
    <div class="filter-bar">
      <input v-model="search" type="search" placeholder="Search title or description..." />

      <select v-model="statusFilter">
        <option value="">All Statuses</option>
        <option v-for="st in availableStages" :key="st" :value="st">{{ st }}</option>
      </select>

      <select v-model="priorityFilter">
        <option value="">All Priorities</option>
        <option value="LOW">Low</option>
        <option value="MEDIUM">Medium</option>
        <option value="HIGH">High</option>
      </select>

      <select v-model="categoryFilter">
        <option value="">All Categories</option>
        <option v-for="cat in categories" :key="cat.id" :value="cat.id">{{ cat.name }}</option>
      </select>

      <button type="button" class="btn-reset" @click="resetFilters">Reset</button>
    </div>
    <div v-if="isloading" class="state-box">Loading tickets...</div>

    <div v-else-if="errorMessage" class="state-box error-box">
      <p>{{ errorMessage }}</p>
      <button type="button" class="btn-primary" @click="loadingData">Retry</button>
    </div>

    <div v-else-if="paginatedTickets.length === 0" class="state-box">
      <p>No tickets match your filters.</p>
      <button type="button" class="btn-primary" @click="resetFilters">Reset filters</button>
    </div>
    <div v-else class="table-card">
      <table>
        <thead>
          <tr>
            <th>ID</th>
            <th>Title</th>
            <th>Priority</th>
            <th>Status</th>
            <th>Assigned To</th>
            <th>Category</th>
          </tr>
        </thead>
        <tbody>
          <tr v-for="t in paginatedTickets" :key="t.id" @click="router.push(`/tickets/${t.id}`)">
            <td>#{{ t.id }}</td>
            <td>{{ t.title }}</td>
            <td><PriorityBadge :priority="t.priority" /></td>
            <td><StatusBadge :status="t.status" /></td>
            <td>
              <span v-if="getAssigneeName(t.assignedToId)">{{ getAssigneeName(t.assignedToId) }}</span>
              <span v-else class="unassigned">Unassigned</span>
            </td>
            <td>{{ getCategoryName(categories, t.categoryId) }}</td>
          </tr>
        </tbody>
      </table>

      <div v-if="totalPages > 1" class="pagination">
        <button type="button" :disabled="currentPage === 1" @click="currentPage--">Prev</button>
        <span>Page {{ currentPage }} of {{ totalPages }}</span>
        <button type="button" :disabled="currentPage === totalPages" @click="currentPage++">Next</button>
      </div>
    </div>
  </div>
</template>
<style scoped>
.queue-page {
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

.toggle-group {
  display: inline-flex;
  gap: 0.25rem;
  padding: 0.25rem;
  background-color: var(--surface-muted);
  border: 1px solid var(--border);
  border-radius: var(--radius-md);
}

.toggle-group button {
  padding: 0.4rem 0.9rem;
  border: none;
  border-radius: var(--radius-sm);
  background: transparent;
  color: var(--text-muted);
  font-size: var(--text-sm);
  font-weight: 500;
  cursor: pointer;
}

.toggle-group button.active {
  background-color: var(--surface);
  color: var(--text);
  font-weight: 600;
  box-shadow: var(--shadow-sm);
}

.filter-bar {
  background-color: var(--surface);
  border: 1px solid var(--border);
  border-radius: var(--radius-md);
  padding: 1rem;
  display: flex;
  flex-wrap: wrap;
  gap: 0.75rem;
  align-items: center;
}

.filter-bar input {
  flex: 1;
  min-width: 220px;
  padding: 0.5rem 0.75rem;
  border: 1px solid var(--border-strong);
  border-radius: var(--radius-sm);
  font-size: var(--text-sm);
  color: var(--text);
  background-color: var(--surface);
  outline: none;
}

.filter-bar input:focus,
.filter-bar select:focus {
  border-color: var(--primary);
  box-shadow: 0 0 0 2px var(--primary-ring);
}

.filter-bar select {
  padding: 0.5rem 0.75rem;
  border: 1px solid var(--border-strong);
  border-radius: var(--radius-sm);
  font-size: var(--text-sm);
  color: var(--text-secondary);
  background-color: var(--surface);
  outline: none;
}

.btn-reset {
  background: none;
  border: none;
  color: var(--primary);
  font-size: var(--text-sm);
  font-weight: 500;
  cursor: pointer;
  padding: 0.4rem 0.5rem;
}

.btn-reset:hover {
  text-decoration: underline;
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

.error-box {
  background-color: var(--danger-bg);
  border-color: var(--danger-border);
  color: var(--danger-text);
}

.btn-primary {
  margin-top: 0.75rem;
  padding: 0.5rem 1rem;
  border: none;
  border-radius: var(--radius-sm);
  background-color: var(--primary);
  color: var(--surface);
  font-size: var(--text-sm);
  font-weight: 600;
  cursor: pointer;
}

.btn-primary:hover {
  background-color: var(--primary-hover);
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
}

tbody tr {
  cursor: pointer;
  transition: background-color 0.12s ease;
}

tbody tr:hover {
  background-color: var(--bg);
}

.pagination {
  display: flex;
  align-items: center;
  justify-content: flex-end;
  gap: 0.75rem;
  padding: 0.75rem 1rem;
  background-color: var(--bg);
  border-top: 1px solid var(--border);
  font-size: var(--text-sm);
  color: var(--text-muted);
}

.pagination button {
  background-color: var(--surface);
  border: 1px solid var(--border-strong);
  border-radius: var(--radius-sm);
  padding: 0.35rem 0.75rem;
  font-size: var(--text-xs);
  color: var(--text);
  cursor: pointer;
}

.pagination button:disabled {
  opacity: 0.5;
  cursor: not-allowed;
}

.unassigned {
  color: var(--text-muted);
  font-style: italic;
}
</style>