<script setup lang="ts">
import { RouterLink } from 'vue-router'
</script>

<template>
  <div class="landing-page">
    <header class="navbar">
      <div class="navbar-inner">
        <div class="brand">
          <span class="brand-icon">HD</span>
          <span class="brand-name">HelpDesk</span>
        </div>

        <nav class="nav-actions">
          <RouterLink to="/login" class="nav-link">Log In</RouterLink>
          <RouterLink to="/Register" class="btn btn-primary btn-sm">Get Started</RouterLink>
        </nav>
      </div>
    </header>

    <main class="main-content">
      <section class="hero">
        <div class="hero-copy">
          <span class="eyebrow">IT Support &amp; Issue Tracking</span>
          <h1 class="hero-title">Resolve support requests with clarity and speed.</h1>
          <p class="hero-subtitle">
            A centralized ticketing portal where clients submit requests, technicians claim and
            resolve issues, and admins manage queues with full audit history.
          </p>

          <div class="hero-cta">
            <RouterLink to="/Register" class="btn btn-primary">Create an Account</RouterLink>
            <RouterLink to="/login" class="btn btn-secondary">Sign In</RouterLink>
          </div>
        </div>

        <div class="preview-card" aria-hidden="true">
          <div class="preview-header">
            <span class="preview-title">Live Ticket Queue</span>
            <span class="preview-count">Active</span>
          </div>

          <div class="preview-list">
            <div class="preview-row">
              <div class="preview-meta">
                <span class="preview-id">#104</span>
                <span class="preview-subject">Cannot connect to campus Wi-Fi</span>
                <span class="preview-sub">Network · Assigned to tech</span>
              </div>
              <div class="preview-badges">
                <span class="pill pill-red">HIGH</span>
                <span class="pill pill-yellow">IN_PROGRESS</span>
              </div>
            </div>

            <div class="preview-row">
              <div class="preview-meta">
                <span class="preview-id">#103</span>
                <span class="preview-subject">External monitor flickering</span>
                <span class="preview-sub">Hardware · Unassigned</span>
              </div>
              <div class="preview-badges">
                <span class="pill pill-blue">MEDIUM</span>
                <span class="pill pill-blue">OPEN</span>
              </div>
            </div>

            <div class="preview-row">
              <div class="preview-meta">
                <span class="preview-id">#102</span>
                <span class="preview-subject">Adobe license renewal</span>
                <span class="preview-sub">Software · Resolved by tech</span>
              </div>
              <div class="preview-badges">
                <span class="pill pill-gray">LOW</span>
                <span class="pill pill-green">RESOLVED</span>
              </div>
            </div>
          </div>
        </div>
      </section>

      <section class="roles-section">
        <h2 class="section-title">Built for every role</h2>
        <div class="roles-grid">
          <article class="role-card">
            <span class="pill pill-blue">CLIENT</span>
            <h3>Submit &amp; Track</h3>
            <p>
              Create categorized tickets with priority levels, follow status changes, and reply in
              the discussion timeline.
            </p>
          </article>

          <article class="role-card">
            <span class="pill pill-purple">TECHNICIAN</span>
            <h3>Claim &amp; Resolve</h3>
            <p>
              Filter the active queue by status, priority, or keyword, claim unassigned tickets, and
              update progress cleanly.
            </p>
          </article>

          <article class="role-card">
            <span class="pill pill-orange">ADMIN</span>
            <h3>Organize &amp; Oversee</h3>
            <p>
              Reassign tickets across staff, manage issue categories and user roles, and keep every
              workflow accountable.
            </p>
          </article>
        </div>
      </section>
    </main>

    <footer class="footer">
      <div class="footer-inner">
        <span>HelpDesk IT Ticketing Portal</span>
        <span>Vue 3 · NestJS · PostgreSQL</span>
      </div>
    </footer>
  </div>
</template>

<style scoped>
.landing-page {
  min-height: 100vh;
  display: flex;
  flex-direction: column;
  background-color: var(--bg);
  color: var(--text);
}

.navbar {
  position: sticky;
  top: 0;
  z-index: 10;
  background-color: var(--surface);
  border-bottom: 1px solid var(--border);
}

.navbar-inner {
  max-width: 1120px;
  margin: 0 auto;
  padding: 0.9rem 1.5rem;
  display: flex;
  align-items: center;
  justify-content: space-between;
}

.brand {
  display: inline-flex;
  align-items: center;
  gap: 0.6rem;
}

.brand-icon {
  display: inline-flex;
  align-items: center;
  justify-content: center;
  width: 2rem;
  height: 2rem;
  border-radius: var(--radius-sm);
  background-color: var(--primary);
  color: var(--surface);
  font-size: var(--text-xs);
  font-weight: 700;
  letter-spacing: 0.03em;
}

.brand-name {
  font-size: var(--text-lg);
  font-weight: 700;
  color: var(--text);
}

.nav-actions {
  display: flex;
  align-items: center;
  gap: 1rem;
}

.nav-link {
  font-size: var(--text-sm);
  font-weight: 600;
  color: var(--text-secondary);
  text-decoration: none;
  padding: 0.4rem 0.6rem;
  border-radius: var(--radius-sm);
}

.nav-link:hover {
  color: var(--text);
  background-color: var(--surface-muted);
}

.main-content {
  flex: 1;
  width: 100%;
  max-width: 1120px;
  margin: 0 auto;
  padding: 4rem 1.5rem 3rem;
  display: flex;
  flex-direction: column;
  gap: 4.5rem;
}

.hero {
  display: grid;
  grid-template-columns: 1.05fr 0.95fr;
  gap: 3rem;
  align-items: center;
}

.eyebrow {
  display: inline-block;
  padding: 0.3rem 0.75rem;
  border-radius: var(--radius-full);
  background-color: var(--primary-soft);
  color: var(--primary);
  font-size: var(--text-xs);
  font-weight: 600;
  margin-bottom: 1rem;
}

.hero-title {
  margin: 0 0 1rem;
  font-size: clamp(1.85rem, 3.2vw, 2.5rem);
  line-height: 1.2;
  font-weight: 700;
  letter-spacing: -0.02em;
  color: var(--text);
}

.hero-subtitle {
  margin: 0 0 2rem;
  font-size: var(--text-base);
  line-height: 1.6;
  color: var(--text-muted);
  max-width: 520px;
}

.hero-cta {
  display: flex;
  flex-wrap: wrap;
  gap: 0.85rem;
}

.btn {
  display: inline-flex;
  align-items: center;
  justify-content: center;
  padding: 0.7rem 1.4rem;
  font-size: var(--text-sm);
  font-weight: 600;
  border-radius: var(--radius-md);
  text-decoration: none;
  border: 1px solid transparent;
  transition: background-color 0.15s ease, border-color 0.15s ease;
}

.btn-sm {
  padding: 0.5rem 1rem;
}

.btn-primary {
  background-color: var(--primary);
  color: var(--surface);
}

.btn-primary:hover {
  background-color: var(--primary-hover);
}

.btn-secondary {
  background-color: var(--surface);
  color: var(--text);
  border-color: var(--border-strong);
}

.btn-secondary:hover {
  background-color: var(--surface-muted);
  border-color: var(--border-hover);
}

.preview-card {
  background-color: var(--surface);
  border: 1px solid var(--border);
  border-radius: var(--radius-lg);
  box-shadow: var(--shadow-lg);
  overflow: hidden;
}

.preview-header {
  display: flex;
  align-items: center;
  justify-content: space-between;
  padding: 0.9rem 1.25rem;
  background-color: var(--surface-muted);
  border-bottom: 1px solid var(--border);
}

.preview-title {
  font-size: var(--text-sm);
  font-weight: 600;
  color: var(--text);
}

.preview-count {
  font-size: var(--text-xs);
  font-weight: 600;
  color: var(--success-text);
  background-color: var(--success-bg);
  padding: 0.2rem 0.55rem;
  border-radius: var(--radius-full);
}

.preview-list {
  display: flex;
  flex-direction: column;
}

.preview-row {
  display: flex;
  align-items: center;
  justify-content: space-between;
  gap: 1rem;
  padding: 1rem 1.25rem;
  border-bottom: 1px solid var(--border);
}

.preview-row:last-child {
  border-bottom: none;
}

.preview-meta {
  display: flex;
  flex-direction: column;
  gap: 0.2rem;
  min-width: 0;
}

.preview-id {
  font-family: var(--font-mono);
  font-size: var(--text-xs);
  color: var(--text-muted);
}

.preview-subject {
  font-size: var(--text-sm);
  font-weight: 600;
  color: var(--text);
}

.preview-sub {
  font-size: var(--text-xs);
  color: var(--text-muted);
}

.preview-badges {
  display: flex;
  flex-shrink: 0;
  gap: 0.4rem;
}

.pill {
  display: inline-block;
  width: fit-content;
  padding: 0.2rem 0.55rem;
  border-radius: var(--radius-full);
  font-size: 0.7rem;
  font-weight: 700;
  letter-spacing: 0.02em;
}

.pill-blue {
  background-color: var(--badge-blue-bg);
  color: var(--badge-blue-text);
}

.pill-yellow {
  background-color: var(--badge-yellow-bg);
  color: var(--badge-yellow-text);
}

.pill-green {
  background-color: var(--badge-green-bg);
  color: var(--badge-green-text);
}

.pill-red {
  background-color: var(--badge-red-bg);
  color: var(--badge-red-text);
}

.pill-purple {
  background-color: var(--badge-purple-bg);
  color: var(--badge-purple-text);
}

.pill-orange {
  background-color: var(--badge-orange-bg);
  color: var(--badge-orange-text);
}

.pill-gray {
  background-color: var(--badge-gray-bg);
  color: var(--badge-gray-text);
}

.section-title {
  margin: 0 0 1.25rem;
  font-size: var(--text-xl);
  font-weight: 700;
  color: var(--text);
}

.roles-grid {
  display: grid;
  grid-template-columns: repeat(3, 1fr);
  gap: 1.25rem;
}

.role-card {
  background-color: var(--surface);
  border: 1px solid var(--border);
  border-radius: var(--radius-md);
  padding: 1.5rem;
  box-shadow: var(--shadow-sm);
  display: flex;
  flex-direction: column;
  gap: 0.65rem;
}

.role-card h3 {
  margin: 0.25rem 0 0;
  font-size: var(--text-base);
  font-weight: 600;
  color: var(--text);
}

.role-card p {
  margin: 0;
  font-size: var(--text-sm);
  line-height: 1.55;
  color: var(--text-muted);
}

.footer {
  border-top: 1px solid var(--border);
  background-color: var(--surface);
}

.footer-inner {
  max-width: 1120px;
  margin: 0 auto;
  padding: 1.15rem 1.5rem;
  display: flex;
  justify-content: space-between;
  flex-wrap: wrap;
  gap: 0.75rem;
  font-size: var(--text-xs);
  color: var(--text-muted);
}

@media (max-width: 860px) {
  .main-content {
    padding-top: 2.5rem;
    gap: 3rem;
  }

  .hero {
    grid-template-columns: 1fr;
    gap: 2rem;
  }

  .roles-grid {
    grid-template-columns: 1fr;
  }
}
</style>
