<script setup lang="ts">
import { useAuthStore } from '@/stores/auth';
import { getCategories,getTicketById, getTickets } from '@/services/api';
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
      t.status==='CANCELLED'||t.status==='RESOLVED'||t.status==='CLOSED'
    )}
    else if(activeTab.value==='OPEN'){
      return ownedTickets.filter((t)=>
      t.status==='OPEN'||t.status==='IN_PROGRESS'
    )
    }
    return ownedTickets
})
async function loadData(){
  isLoading.value=true;
  errorMessage.value='';
  try{
    const [tlist, clist] = await Promise.all([getTickets(),getCategories()]);
      tickets.value=tlist;
      categories.value=clist;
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
  <div>
    <h2>
      Claimed Tickets
    </h2>
    <div>
      <button type="button" :class="{active: activeTab === 'ALL'}" @click="activeTab='ALL'">ALL</button>
      <button type="button" :class="{active: activeTab === 'OPEN'}" @click="activeTab='OPEN'">OPEN</button>
      <button type="button" :class="{active: activeTab === 'COMPLETED''}" @click="activeTab='COMPLETED'">COMPLETED</button>
    </div>
    <div v-if="isLoading">loading</div>
    <div v-else-if="errorMessage" >
      <p>{{ errorMessage }}</p>
      <button type="button" @click="loadData">retry</button>
    </div>
    <div v-else="TicketList"
      v-for="t in tickets"
      :t.id
      class="ticket card"
      @click="router.push(`/tickets/${t.id}`)">
      <div>#{{ t.id }} — {{ t.title }}</div>
      <div>{{ getCategoryName(categories, t.categoryId) }}</div>
      <StatusBadge :status="t.status" />
      <PriorityBadge :priority="t.priority" />
    </div>
  </div>
</template>

<style scoped>
.claimed-page {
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

.page-title {
  font-size: 1.5rem;
  font-weight: 700;
  color: #0f172a;
  margin: 0;
}

.page-subtitle {
  color: #64748b;
  font-size: 0.875rem;
  margin: 0.25rem 0 0 0;
}

.btn-queue {
  background: #f1f5f9;
  color: #0f172a;
  border: 1px solid #cbd5e1;
  border-radius: 6px;
  padding: 0.55rem 1rem;
  font-size: 0.875rem;
  font-weight: 600;
  cursor: pointer;
  transition: all 0.15s ease;
}

.btn-queue:hover {
  background: #e2e8f0;
}

.tabs-card {
  background: #ffffff;
  border: 1px solid #e2e8f0;
  border-radius: 10px;
  padding: 0.5rem 0.75rem;
}

.filter-tabs {
  display: flex;
  gap: 0.5rem;
}

.tab-btn {
  padding: 0.45rem 0.85rem;
  border-radius: 6px;
  border: none;
  background: transparent;
  font-size: 0.875rem;
  font-weight: 500;
  color: #64748b;
  cursor: pointer;
}

.tab-btn.active {
  background: #f1f5f9;
  color: #0f172a;
  font-weight: 600;
}

.state-card {
  background: #ffffff;
  border: 1px solid #e2e8f0;
  border-radius: 10px;
  padding: 3rem 1.5rem;
  display: flex;
  flex-direction: column;
  align-items: center;
  justify-content: center;
  gap: 1rem;
}

.spinner {
  width: 32px;
  height: 32px;
  border: 3px solid #e2e8f0;
  border-top-color: #2563eb;
  border-radius: 50%;
  animation: spin 0.8s linear infinite;
}

@keyframes spin {
  to {
    transform: rotate(360deg);
  }
}

.state-text {
  color: #64748b;
  font-size: 0.95rem;
}

.error-card {
  border-color: #fecaca;
  background: #fef2f2;
}

.error-text {
  color: #b91c1c;
  font-size: 0.95rem;
}

.empty-card {
  background: #ffffff;
  border: 1px dashed #cbd5e1;
  border-radius: 10px;
  padding: 3rem 1.5rem;
  text-align: center;
  display: flex;
  flex-direction: column;
  align-items: center;
  gap: 0.5rem;
}

.empty-title {
  font-weight: 600;
  color: #334155;
  font-size: 1rem;
}

.empty-subtitle {
  color: #64748b;
  font-size: 0.875rem;
  margin-bottom: 0.75rem;
}

.btn-primary {
  background: #2563eb;
  color: #ffffff;
  border: none;
  padding: 0.5rem 1rem;
  border-radius: 6px;
  font-size: 0.875rem;
  font-weight: 500;
  cursor: pointer;
}

.btn-primary:hover {
  background: #1d4ed8;
}

.tickets-grid {
  display: grid;
  grid-template-columns: repeat(auto-fill, minmax(320px, 1fr));
  gap: 1rem;
}

.ticket-card {
  background: #ffffff;
  border: 1px solid #e2e8f0;
  border-radius: 10px;
  padding: 1.25rem;
  cursor: pointer;
  display: flex;
  flex-direction: column;
  gap: 0.75rem;
  transition: transform 0.12s ease, box-shadow 0.12s ease;
}

.ticket-card:hover {
  transform: translateY(-2px);
  box-shadow: 0 4px 6px -1px rgba(0, 0, 0, 0.07);
}

.ticket-header {
  display: flex;
  align-items: center;
  justify-content: space-between;
}

.ticket-id {
  font-size: 0.8rem;
  font-weight: 700;
  color: #64748b;
}

.badges {
  display: flex;
  gap: 0.4rem;
}

.ticket-title {
  font-size: 1rem;
  font-weight: 600;
  color: #0f172a;
  margin: 0;
  line-height: 1.4;
}

.ticket-desc {
  font-size: 0.85rem;
  color: #64748b;
  margin: 0;
  line-height: 1.5;
  display: -webkit-box;
  -webkit-line-clamp: 2;
  -webkit-box-orient: vertical;
  overflow: hidden;
}

.ticket-footer {
  display: flex;
  align-items: center;
  justify-content: space-between;
  margin-top: auto;
  padding-top: 0.5rem;
  border-top: 1px solid #f1f5f9;
}

.footer-meta {
  display: flex;
  gap: 0.5rem;
  align-items: center;
}

.category-tag {
  font-size: 0.75rem;
  background: #f1f5f9;
  color: #475569;
  padding: 0.2rem 0.5rem;
  border-radius: 4px;
}

.author-tag {
  font-size: 0.75rem;
  color: #64748b;
}

.ticket-date {
  font-size: 0.75rem;
  color: #94a3b8;
}
</style>
