<script setup lang="ts">
import { ref, onMounted, computed } from 'vue'
import { getCategories, getTickets } from '@/services/api'
import type { Ticket, TicketStatus } from '@/Data/Ticket'
import type { Category } from '@/Data/Categories'
import { useAuthStore } from '@/stores/auth'
import { getCategoryName, getUserName } from '@/utils/lookups'
import { useRouter} from 'vue-router'
  
const tickets = ref<Ticket[]>([]);
const categories = ref<Category[]>([]);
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
const activeToggle = ref<'Active' | 'Completed'>('Active')
const activeStages: TicketStatus[] = ['OPEN', 'IN_PROGRESS']
const completedStages: TicketStatus[] = ['RESOLVED', 'CLOSED', 'CANCELLED']

function setToggle(toggle: 'Active' | 'Completed') {
  activeToggle.value = toggle
  statusFilter.value = ''
  currentPage.value = 1
}
const availableStages = computed(() =>
  activeToggle.value === 'Active' ? activeStages : completedStages,
)
const filteredTickets = computed(() => {
  return tickets.value.filter((t) => {
    if (statusFilter.value && t.status !== statusFilter.value) return false
    if (priorityFilter.value && t.priority !== priorityFilter.value) return false
    if (categoryFilter.value && t.categoryId !== Number(categoryFilter.value)) return false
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
const paginatedTickets = computed(() => {
  const start = (currentPage.value - 1) * pageSize
  return filteredTickets.value.slice(start, start + pageSize)
})
async function loadingData(){
  if (!auth.isStaff) return
  isloading.value = true;
  errorMessage.value = '';
  try{
    tickets.value = await getTickets();
    categories.value = await getCategories();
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
  <div class="page-header">
  <h2>Ticket Queue</h2>
  <div class="toggle-group">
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

  <button type="button" @click="resetFilters">Reset</button>
</div>
<div v-if="isloading">Loading tickets...</div>

<div v-else-if="errorMessage">
  <p>{{ errorMessage }}</p>
  <button type="button" @click="loadingData">Retry</button>
</div>

<div v-else-if="paginatedTickets.length === 0">
  <p>No tickets match your filters.</p>
  <button type="button" @click="resetFilters">Reset filters</button>
</div>
<div v-else>
  <table>
    <thead>
      <tr>
        <th>ID</th>
        <th>Title</th>
        <th>Priority</th>
        <th>Status</th>
        <th>Category</th>
      </tr>
    </thead>
    <tbody>
      <tr v-for="t in paginatedTickets" :key="t.id" @click="router.push(`/tickets/${t.id}`)">
        <td>#{{ t.id }}</td>
        <td>{{ t.title }}</td>
        <td><PriorityBadge :priority="t.priority" /></td>
        <td><StatusBadge :status="t.status" /></td>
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
</template>
<style scoped>
.queue-page {
  padding: 1.5rem;
}
</style>