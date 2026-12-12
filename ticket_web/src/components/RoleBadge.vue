<script setup lang="ts">
import { computed } from 'vue'
import type { Role } from '@/Data/User'

const props = defineProps<{
  role: Role
}>()

const badgeClass = computed(() => {
  if (props.role === 'ADMIN') return 'badge-purple'
  if (props.role === 'TECHNICIAN') return 'badge-blue'
  return 'badge-gray'
})
</script>
<style scoped>
.badge {
  display: inline-flex;
  align-items: center;
  padding: 0.2rem 0.6rem;
  border-radius: var(--radius-full);
  font-size: var(--text-xs);
  font-weight: 600;
}
.badge-gray { background-color: var(--badge-gray-bg); color: var(--badge-gray-text); }
.badge-blue { background-color: var(--badge-blue-bg); color: var(--badge-blue-text); }
.badge-purple { background-color: var(--badge-purple-bg); color: var(--badge-purple-text); }
.badge-orange { background-color: var(--badge-orange-bg); color: var(--badge-orange-text); }
.badge-green { background-color: var(--badge-green-bg); color: var(--badge-green-text); }
.badge-red { background-color: var(--badge-red-bg); color: var(--badge-red-text); }
.badge-yellow { background-color: var(--badge-yellow-bg); color: var(--badge-yellow-text); }
</style>
<template>
  <span class="badge" :class="badgeClass">{{ role }}</span>
</template>