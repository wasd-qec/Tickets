<script setup lang="ts">
import type { TicketPriority } from '@/Data/Ticket'
import { computed } from 'vue'

const props = defineProps<{
  priority: TicketPriority
}>()

const priorityClass = computed(() => {
  switch (props.priority) {
    case 'HIGH':
      return 'priority-red'
    case 'MEDIUM':
      return 'priority-yellow'
    case 'LOW':
      return 'priority-gray'
    default:
      return 'priority-gray'
  }
})

const label = computed(() => {
  switch (props.priority) {
    case 'HIGH':
      return 'High'
    case 'MEDIUM':
      return 'Medium'
    case 'LOW':
      return 'Low'
    default:
      return props.priority
  }
})
</script>

<template>
  <span class="badge" :class="priorityClass">{{ label }}</span>
</template>

<style scoped>
.badge {
  display: inline-flex;
  align-items: center;
  padding: 0.2rem 0.6rem;
  border-radius: var(--radius-full);
  font-size: var(--text-xs);
  font-weight: 600;
  line-height: 1.2;
  white-space: nowrap;
}

.priority-red {
  background-color: var(--badge-red-bg);
  color: var(--badge-red-text);
}

.priority-yellow {
  background-color: var(--badge-yellow-bg);
  color: var(--badge-yellow-text);
}

.priority-gray {
  background-color: var(--badge-gray-bg);
  color: var(--badge-gray-text);
}
</style>
