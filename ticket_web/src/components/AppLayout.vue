<script setup lang="ts">
import { computed } from 'vue'
import { RouterLink, useRoute, useRouter } from 'vue-router'
import { useAuthStore } from '@/stores/auth'
import RoleBadge from '@/components/RoleBadge.vue'

const auth = useAuthStore()
const route = useRoute()
const router = useRouter()

function handleLogout() {
  auth.clearUser()
  router.push('/login')
}

// Current section title for breadcrumb in top nav
const pageTitle = computed(() => {
  const path = route.path
  if (path.startsWith('/tickets/new')) return 'New Ticket'
  if (path.startsWith('/tickets/')) return 'Ticket Details'
  if (path.startsWith('/tickets')) return 'My Tickets'
  if (path.startsWith('/queue')) return 'Ticket Queue'
  if (path.startsWith('/claimed_ticket')) return 'My Claimed Tickets'
  if (path.startsWith('/categories')) return 'Categories'
  if (path.startsWith('/user')) return 'Users'
  return ''
})

interface NavItem {
  label: string
  to: string
}

const navLinks = computed<NavItem[]>(() => {
  const role = auth.currentUser?.role

  if (role === 'CLIENT') {
    return [
      { label: 'My Tickets', to: '/tickets' },
      { label: 'New Ticket', to: '/tickets/new' },
    ]
  }

  if (role === 'TECHNICIAN') {
    return [
      { label: 'Ticket Queue', to: '/queue' },
      { label: 'My Claimed Tickets', to: '/claimed_ticket' },
    ]
  }

  if (role === 'ADMIN') {
    return [
      { label: 'Ticket Queue', to: '/queue' },
      { label: 'Categories', to: '/categories' },
      { label: 'Users', to: '/user' },
    ]
  }

  return []
})

function handleLogout() {
  auth.clearUser()
  router.push('/login')
}
</script>

<template>
  <div class="app-layout">
    <!-- Top Navbar -->
    <header class="top-navbar">
      <div class="nav-left">
        <RouterLink :to="auth.homeRoute" class="brand-link">
          <span class="brand-title">HelpDesk</span>
        </RouterLink>

        <span v-if="pageTitle" class="breadcrumb-divider">|</span>
        <span v-if="pageTitle" class="breadcrumb-current">{{ pageTitle }}</span>
      </div>

      <div class="nav-right">
        <!-- User identity pill -->
        <div class="user-pill">
          <span class="user-name">{{ auth.currentUser?.username }}</span>
          <RoleBadge v-if="auth.currentUser" :role="auth.currentUser.role" />
        </div>

        <!-- Logout button -->
        <button type="button" class="logout-btn" @click="handleLogout">
          Logout
        </button>
      </div>
    </header>

    <!-- Shell Body -->
    <div class="layout-body">
      <!-- Sidebar -->
      <aside class="sidebar">
        <div class="sidebar-nav">
          <RouterLink
            v-for="link in navLinks"
            :key="link.to"
            :to="link.to"
            class="nav-item"
            :class="{ active: route.path === link.to || (link.to !== '/tickets' && route.path.startsWith(link.to)) }"
          >
            <span class="nav-label">{{ link.label }}</span>
          </RouterLink>
        </div>
      </aside>

      <!-- Main Content Slot -->
      <main class="main-content">
        <slot />
      </main>
    </div>
  </div>
</template>

<style scoped>
.app-layout {
  min-height: 100vh;
  display: flex;
  flex-direction: column;
  background-color: var(--bg);
  font-family: var(--font-sans);
  color: var(--text);
}

.top-navbar {
  height: 64px;
  background-color: var(--surface);
  border-bottom: 1px solid var(--border);
  display: flex;
  align-items: center;
  justify-content: space-between;
  padding: 0 1.5rem;
  position: sticky;
  top: 0;
  z-index: 50;
}

.nav-left {
  display: flex;
  align-items: center;
  gap: 0.875rem;
}

.brand-link {
  text-decoration: none;
  color: inherit;
}

.brand-title {
  font-size: var(--text-xl);
  font-weight: 700;
  letter-spacing: -0.01em;
  color: var(--primary);
}

.breadcrumb-divider {
  color: var(--border-strong);
  font-size: 1.1rem;
  font-weight: 300;
}

.breadcrumb-current {
  font-size: 0.95rem;
  font-weight: 500;
  color: var(--text-subtle);
}

.nav-right {
  display: flex;
  align-items: center;
  gap: 1.25rem;
}

.user-pill {
  display: flex;
  align-items: center;
  gap: 0.625rem;
}

.user-name {
  font-size: 0.9rem;
  font-weight: 600;
  color: var(--text);
}

.logout-btn {
  padding: 0.45rem 0.85rem;
  background-color: var(--surface);
  border: 1px solid var(--border);
  border-radius: var(--radius-md);
  font-size: var(--text-sm);
  font-weight: 500;
  color: var(--text-subtle);
  cursor: pointer;
  transition: all 0.15s ease-in-out;
}

.logout-btn:hover {
  background-color: var(--bg);
  color: var(--text);
  border-color: var(--border-strong);
}

.layout-body {
  display: flex;
  flex: 1;
  min-height: calc(100vh - 64px);
}

.sidebar {
  width: 220px;
  background-color: var(--surface);
  border-right: 1px solid var(--border);
  padding: 1.25rem 0.875rem;
  display: flex;
  flex-direction: column;
  flex-shrink: 0;
}

.sidebar-nav {
  display: flex;
  flex-direction: column;
  gap: 0.35rem;
}

.nav-item {
  display: flex;
  align-items: center;
  padding: 0.65rem 0.875rem;
  border-radius: var(--radius-md);
  font-size: 0.9rem;
  font-weight: 500;
  color: var(--text-subtle);
  text-decoration: none;
  transition: all 0.15s ease-in-out;
}

.nav-item:hover {
  background-color: var(--surface-muted);
  color: var(--text);
}

.nav-item.active {
  background-color: var(--primary-soft);
  color: var(--primary-hover);
  font-weight: 600;
}

.main-content {
  flex: 1;
  background-color: var(--bg);
  overflow-y: auto;
}
</style>
