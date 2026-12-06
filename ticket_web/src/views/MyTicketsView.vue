<script setup lang="ts">
  import {ref, computed, onMounted} from 'vue'
  import type {Ticket} from '@/Data/Ticket'
  import { useRouter } from 'vue-router'
  import { getTickets, getCategories} from '@/services/api'
  import StatusBadge from '@/components/StatusBadge.vue'
  import PriorityBadge from '@/components/PriorityBadge.vue'
  import { useAuthStore } from '@/stores/auth'
  import type { Category } from '@/Data/Categories'
  //My ticket need to verify who it is
  //Then it shows only the specific person
  //Each ticket should have a card, with badges
  
  const router = useRouter();
  const auth = useAuthStore();

  const activeTab = ref<'all'|'open'|'closed'>('all');
  const categories = ref<Category[]>([]);
  const tickets = ref<Ticket[]>([]);
  const isloading = ref(true);
  const errorMessage = ref('');
  
const myTickets = computed(() => {
  const currentID = auth.currentUser?.id
  if (!currentID) return []

  const ownTickets = tickets.value.filter(
    (t) => Number(t.authorId) === Number(currentID),
  )

  if (activeTab.value === 'open') {
    return ownTickets.filter(
      (t) => t.status === 'OPEN' || t.status === 'IN_PROGRESS',
    )
  }
  if (activeTab.value === 'closed') {
    return ownTickets.filter((t) =>
      ['RESOLVED', 'CLOSED', 'CANCELLED'].includes(t.status),
    )
  }
  return ownTickets
})  
  function getCategoryName(catId: number): string {
  const found = categories.value.find((c) => c.id === catId)
  return found ? found.name : 'General'
}
  async function loadData(){
    isloading.value= true;
    errorMessage.value=''
    try{
      const [tlist, clist] = await Promise.all([getTickets(),getCategories()]);
      tickets.value=tlist;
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

     <div v-if="isloading">Loading your tickets...</div>

     <div v-else-if="errorMessage">
      <p>{{ errorMessage }}</p>
      <button type="button" @click="loadData">Retry</button>
    </div>

    <div v-else-if="myTickets.length === 0">No tickets found.</div>

    <div v-else class="ticket-list">
      <div
        v-for="t in myTickets"
        :key="t.id"
        class="ticket-card"
        @click="router.push(`/tickets/${t.id}`)"
      >
      <div>#{{ t.id }} — {{ t.title }}</div>
      <div>{{ getCategoryName(t.categoryId) }}</div>
      <StatusBadge :status="t.status" />
      <PriorityBadge :priority="t.priority" />
      </div>
    </div>
  </div>

</template>
