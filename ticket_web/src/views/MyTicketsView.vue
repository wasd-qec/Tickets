<script setup lang="ts">
  import {ref, computed, onMounted} from 'vue'
  import type {Ticket} from '@/Data/Ticket'
  import { useRouter } from 'vue-router'
  import { getTickets, getCategories} from '@/services/api'
  import type { Category } from '@/Data/Categories'
  import StatusBadge from '@/components/StatusBadge.vue'
  import PriorityBadge from '@/components/PriorityBadge.vue'
  import { useAuthStore } from '@/stores/auth'
  import type { Category } from '@/Data/Categories'
  import { getCategoryName } from '@/utils/lookups'
  //My ticket need to verify who it is
  //Then it shows only the specific person
  //Each ticket should have a card, with badges
  
  const router = useRouter();
  const auth = useAuthStore();

  const categories = ref<Category[]>([]);
  const ticket = ref<Ticket[]>([]);
  const isloading = ref(true);
  const errorMessage = ref('');
  
  const myTickets = computed(()=>{
    const currentID = auth.currentUser?.id
    if(!currentID) return []
    if (activeTab.value === 'closed'){
      return tickets.value.filter((t)=>
    t.status==='OPEN'||t.status==='IN_PROGRESS')
    }
    if (activeTab.value === 'closed') {
    return myTickets.value.filter((t) => ['RESOLVED', 'CLOSED', 'CANCELLED'].includes(t.status))
  }
  if (activeTab.value === 'closed') {
    return ownTickets.filter((t) =>
      ['RESOLVED', 'CLOSED', 'CANCELLED'].includes(t.status),
    )
  }
  return ownTickets
})  
  async function loadData(){
    isloading.value= true;
    errorMessage.value=''
    try{
      const [tlist, clist] = await Promise.all([getTickets()],[getCategories()]);
      ticket.value=tlist;
      categories.value=clist;
    }
    catch {
    errorMessage.value = 'Failed to load your tickets. Is the server running?'
  } finally {
    isloading.value = false
  }
  }
  onMounted(async()=>
  {
      loadData();
  })

</script>
<template>
  <div class="my-Ticket">
    <h2>My Tickets</h2>

    <div class="tabs">
      <button type="button" :class="{ active: activeTab === 'all' }" @click="activeTab = 'all'">All</button>
      <button type="button" :class="{ active: activeTab === 'open' }" @click="activeTab = 'open'">Open</button>
      <button type="button" :class="{ active: activeTab === 'closed' }" @click="activeTab = 'closed'">Closed</button>
    </div>

    <div v-if="isloading" class="state-box">Loading your tickets...</div>

    <div v-else-if="errorMessage" class="state-box error-box">
      <p>{{ errorMessage }}</p>
      <button type="button" class="btn-primary" @click="loadData">Retry</button>
    </div>

    <div v-else-if="myTickets.length === 0" class="state-box">No tickets found.</div>

    <div v-else class="ticket-list">
      <div
        v-for="t in myTickets"
        :key="t.id"
        class="ticket-card"
        @click="router.push(`/tickets/${t.id}`)"
      >
        <div class="ticket-title">#{{ t.id }} — {{ t.title }}</div>
        <div class="ticket-category">{{ getCategoryName(categories, t.categoryId) }}</div>
        <div class="ticket-badges">
          <StatusBadge :status="t.status" />
          <PriorityBadge :priority="t.priority" />
        </div>
      </div>
    </div>
  </div>
</template>

<style scoped>
.my-Ticket {
  padding: 1.5rem;
  display: flex;
  flex-direction: column;
  gap: 1.25rem;
}

.my-Ticket h2 {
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
