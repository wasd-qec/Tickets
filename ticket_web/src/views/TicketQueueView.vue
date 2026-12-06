<script setup lang="ts">
import { ref, onMounted } from 'vue'
import { getCategories, getTickets } from '@/services/api'
import type { Ticket } from '@/Data/Ticket'
import type { Category } from '@/Data/Categories'
import { useAuthStore } from '@/stores/auth'
  
const tickets = ref<Ticket[]>([]);
const categories = ref<Category[]>([]);
const isloading = ref(true);
const errorMessage = ref('');
const auth = useAuthStore();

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
  <div class="queue-page">
    <h2>Ticket Queue</h2>
    <p>Loaded {{ tickets.length }} tickets</p>
  </div>
</template>
<style scoped>
.queue-page {
  padding: 1.5rem;
}
</style>