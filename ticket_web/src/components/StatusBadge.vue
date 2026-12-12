<script setup lang="ts">
import type { TicketStatus } from '@/Data/Ticket'
import { computed } from 'vue'

const props = defineProps<{
  status: TicketStatus
}>()

const statusClass = computed(() => {
  switch (props.status) {
    case 'OPEN':
      return 'stage-blue'
    case 'IN_PROGRESS':
      return 'stage-orange'
    case 'RESOLVED':
      return 'stage-green'
    case 'CLOSED':
      return 'stage-gray'
    case 'CANCELLED':
      return 'stage-red'
    default:
      return 'stage-gray'
  }
})

const label = computed(() => {
  switch (props.status) {
    case 'OPEN':
      return 'Open'
    case 'IN_PROGRESS':
      return 'In Progress'
    case 'RESOLVED':
      return 'Resolved'
    case 'CLOSED':
      return 'Closed'
    case 'CANCELLED':
      return 'Cancelled'
    default:
      return props.status
  }
})
</script>

<template>
  <span class="stage-badge" :class="statusClass">{{ label }}</span>
</template>

<style scoped>
.stage-badge {
  display: inline-flex;
  align-items: center;
  padding: 0.2rem 0.6rem;
  border-radius: var(--radius-full);
  font-size: var(--text-xs);
  font-weight: 600;
  line-height: 1.2;
  white-space: nowrap;
}

.stage-blue {
  background-color: var(--badge-blue-bg);
  color: var(--badge-blue-text);
}

.stage-orange {
  background-color: var(--badge-orange-bg);
  color: var(--badge-orange-text);
}

.stage-green {
  background-color: var(--badge-green-bg);
  color: var(--badge-green-text);
}

.stage-gray {
  background-color: var(--badge-gray-bg);
  color: var(--badge-gray-text);
}

.stage-red {
  background-color: var(--badge-red-bg);
  color: var(--badge-red-text);
}
</style>
