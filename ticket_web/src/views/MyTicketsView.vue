<script setup lang="ts">
  import {ref, computed, onMounted} from 'vue'
  import type {Ticket} from '@/Data/Ticket'
  import { useRouter } from 'vue-router'
  import { getTickets, getCategories} from '@/services/api'
  import type { Category } from '@/Data/Categories'
  import StatusBadge from '@/components/StatusBadge.vue'
  import PriorityBadge from '@/components/PriorityBadge.vue'
  import { useAuthStore } from '@/stores/auth'

  const router = useRouter();
  const auth = useAuthStore();
  const Categories = getCategories();
  const isloading = ref(true);

  const Tickets = ref<Ticket[]>([]);
</script>
<template>
  <div>MyTicketsView</div>
</template>
