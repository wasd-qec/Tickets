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
  return myTickets.value
  })
  function getCategoryName(catId: number): string {
  const found = categories.value.find((c) => c.id === catId)
  return found ? found.name : 'General'
}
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
  <div>MyTicketsView</div>
</template>
