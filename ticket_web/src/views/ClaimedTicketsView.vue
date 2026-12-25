<script setup lang="ts">
import { useAuthStore } from '@/stores/auth';
import { getCategories, getTickets } from '@/services/api';
import type { Ticket } from '@/Data/Ticket';
import {computed, onMounted, ref} from 'vue';
import type { Category } from '@/Data/Categories';
import { useRouter } from 'vue-router';
import { getCategoryName } from '@/utils/lookups';
import StatusBadge from '@/components/StatusBadge.vue'
import PriorityBadge from '@/components/PriorityBadge.vue'

const router = useRouter();
const auth = useAuthStore();
const tickets = ref<Ticket[]>([]);
const categories = ref<Category[]>([]);
const errorMessage = ref('');
const isLoading = ref(true);
const activeTab = ref<'OPEN' | 'COMPLETED' | 'ALL' >('ALL')

const Mytickets = computed(() =>{
    const assigneeID = auth.currentUser?.id;
    if(!assigneeID) return []

    const ownedTickets = tickets.value.filter((t)=>
    assigneeID === t.assignedToId
    )
    if(activeTab.value==='COMPLETED'){return ownedTickets.filter((t)=>
      t.status==='CANCELLED'||t.status==='CLOSED'
    )}
    else if(activeTab.value==='OPEN'){
      return ownedTickets.filter((t)=>
      t.status==='OPEN'||t.status==='IN_PROGRESS'||t.status==='RESOLVED'
    )
    }
    return ownedTickets
})
async function loadData(){
  isLoading.value=true;
  errorMessage.value='';
  try{
    const [tRes, clist] = await Promise.all([
      getTickets({ assignedToId: auth.currentUser?.id, limit: 100 }),
      getCategories(),
    ]);
    tickets.value = tRes.data;
    categories.value = clist;
  }
  catch {
    errorMessage.value = 'Failed to load your tickets. Is the server running?'
  }
  finally{
    isLoading.value=false;
  }
}
onMounted(async()=>
{
  loadData();
})
</script>
<template>
  <div class="claimed-page">
    <h2>Claimed Tickets</h2>
    <div class="tabs">
      <button type="button" :class="{ active: activeTab === 'ALL' }" @click="activeTab = 'ALL'">ALL</button>
      <button type="button" :class="{ active: activeTab === 'OPEN' }" @click="activeTab = 'OPEN'">OPEN</button>
      <button type="button" :class="{ active: activeTab === 'COMPLETED' }" @click="activeTab = 'COMPLETED'">COMPLETED</button>
    </div>
    <div v-if="isLoading" class="state-box">loading</div>
    <div v-else-if="errorMessage" class="state-box error-box">
      <p>{{ errorMessage }}</p>
      <button type="button" class="btn-primary" @click="loadData">retry</button>
    </div>
    <div v-else-if="Mytickets.length === 0" class="state-box">No claimed tickets found.</div>
    <div v-else class="ticket-list">
      <div
        v-for="t in Mytickets"
        :key="t.id"
        class="ticket-card"
        @click="router.push(`/tickets/${t.id}`)">
        <div class="ticket-title">#{{ t.id }} — {{ t.title }}</div>
        <div class="ticket-category">{{ t.category?.name ??  getCategoryName(categories, t.categoryId) }}</div>
        <div class="ticket-badges">
          <StatusBadge :status="t.status" />
          <PriorityBadge :priority="t.priority" />
        </div>
      </div>
    </div>
  </div>
</template>

<style scoped>
.claimed-page {
  padding: 1.5rem;
  display: flex;
  flex-direction: column;
  gap: 1.25rem;
}

.claimed-page h2 {
  margin: 0;
  font-size: var(--text-2xl);
  color: var(--text);
}

.tabs {
  display: inline-flex;
  align-self: flex-start;
  gap: 0.25rem;
  padding: 0.25rem;
  background-color: var(--surface-muted);
  border: 1px solid var(--border);
  border-radius: var(--radius-md);
}

.tabs button {
  padding: 0.45rem 0.9rem;
  border: none;
  border-radius: var(--radius-sm);
  background: transparent;
  color: var(--text-muted);
  font-size: var(--text-sm);
  font-weight: 500;
  cursor: pointer;
}

.tabs button.active {
  background-color: var(--surface);
  color: var(--text);
  font-weight: 600;
  box-shadow: var(--shadow-sm);
}

.state-box {
  background-color: var(--surface);
  border: 1px solid var(--border);
  border-radius: var(--radius-md);
  padding: 2rem 1.5rem;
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

.ticket-list {
  display: grid;
  grid-template-columns: repeat(auto-fill, minmax(300px, 1fr));
  gap: 1rem;
}

.ticket-card {
  background-color: var(--surface);
  border: 1px solid var(--border);
  border-radius: var(--radius-md);
  padding: 1.25rem;
  display: flex;
  flex-direction: column;
  gap: 0.6rem;
  cursor: pointer;
  transition: transform 0.12s ease, box-shadow 0.12s ease;
}

.ticket-card:hover {
  transform: translateY(-2px);
  box-shadow: var(--shadow-md);
}

.ticket-title {
  font-size: var(--text-base);
  font-weight: 600;
  color: var(--text);
}

.ticket-category {
  font-size: var(--text-xs);
  color: var(--text-muted);
}

.ticket-badges {
  display: flex;
  gap: 0.5rem;
  margin-top: 0.25rem;
}
</style>

