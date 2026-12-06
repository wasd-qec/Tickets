<script setup lang="ts">
  import type { Ticket } from '@/Data/Ticket';
  import type { Category } from '@/Data/Categories';
  import type { Comment } from '@/Data/Comment';
  import type { User } from '@/Data/User';
  import {ref, computed, onMounted} from 'vue';
  import {useRouter, useRoute} from 'vue-router';
  import { useAuthStore } from '@/stores/auth';
  import { getCategoryName, getUserName } from '@/utils/lookups';
  import { getTicketById, getCommentsByTicket, getCategories, getUsers, addComment, getUserById, updateTicket} from '@/services/api'

  const route = useRoute();
  const auth = useAuthStore();
  const router = useRouter();

  const ticketId = route.params.id as string
  const ticket = ref<Ticket | null>(null);
  const comments = ref<Comment[]>([]);
  const categories = ref<Category[]>([]);
  const newComment = ref('');
  const errorMessage = ref('');
  const isloading = ref(true);
  const users = ref<User[]>([]);
  const isForbidden = ref(false);

  async function loadingData(){
    isloading.value=true;
    errorMessage.value='';
    isForbidden.value=false;
    try{
      const [tData, cData, catData, uData] = await Promise.all([
        getTicketById(ticketId),
        getCommentsByTicket(ticketId),
        getCategories(),
        getUsers(),
      ])
      if (auth.currentUser?.role === 'CLIENT' && Number(tData.authorId) !== Number(auth.currentUser.id)) {
      isForbidden.value = true;
      return;
    }
      ticket.value = tData
      comments.value = cData
      categories.value = catData
      users.value = uData
  } 
    catch {
    errorMessage.value = 'Failed to load ticket or ticket not found.'
  } 
    finally {
    isloading.value = false
    }
    }
    onMounted(()=>{
      loadingData();
    })
  function isStaff(u: User | null): boolean {
  return u?.role === 'TECHNICIAN' || u?.role === 'ADMIN'
}
  function canPostComment(ticket: Ticket){
    if (ticket.status === 'CLOSED' || ticket.status === 'CANCELLED'){
      return false;
    }
    return true;
  }
  async function handleAddComment() {
    if(!ticket.value||!auth.currentUser||!newComment.value.trim()) return
    const created = await addComment({
      ticketId: Number(ticketId), 
      authorId: auth.currentUser?.id,
      content: newComment.value.trim(),
    })
    comments.value.push(created)
    newComment.value = '';
  }
    async function handleTicketUpdate(patch: Partial<Ticket>) {
  if (!ticket.value) return
  const updated = await updateTicket(ticket.value.id, patch)
  ticket.value = updated
}

  async function handleClaim() {
  if (!auth.currentUser) return
  await handleTicketUpdate({
    assignedToId: auth.currentUser.id,
    status: ticket.value?.status === 'OPEN' ? 'IN_PROGRESS' : ticket.value?.status,
  })
}
</script>
<template>
  <div class="detail-page">
    
      <div v-if="isloading">Loading ticket...</div>

     <div v-else-if="isForbidden">
      <h2>403 — Access Denied</h2>
      <button type="button" @click="router.push('/tickets')">Back</button>
    </div>

     <div v-else-if="errorMessage || !ticket">
      <p>{{ errorMessage || 'Ticket not found.' }}</p>
      <button type="button" @click="loadingData">Retry</button>
    </div>

    <div v-else class="detail-layout">
      <!-- Left: Ticket Info & Comments -->
       
      <div class="main-col"> <!-- main col -->
        <button type="button" @click="router.back()">← Back</button>

        <div class="card">
          <h1>#{{ ticket.id }} — {{ ticket.title }}</h1>
          <p>By {{ getUserName(users, ticket.authorId) }} · {{ getCategoryName(categories, ticket.categoryId) }}</p>
          <p>{{ ticket.description || 'No description provided.' }}</p>
        </div>
        
        <div class="card">
          <h3>Discussion</h3>
          <div v-if="comments.length === 0">No comments yet.</div>
          <div v-for="c in comments" :key="c.id" class="comment">
            <strong v-if="!c.isSystem">{{ getUserName(users, c.authorId) }}:</strong>
            <span>{{ c.content }}</span>
          </div>

          <div v-if="canPostComment(ticket)">
            <textarea v-model="newComment" placeholder="Write a comment..."></textarea>
            <button type="button" @click="handleAddComment">Post Comment</button>
          </div>
          <div v-else>Commenting is disabled for this ticket.</div>
        </div>

      </div> 
      <!-- main col -->

      <!-- Right: Staff Actions -->
      <aside v-if="auth.isStaff" class="sidebar card">
        <h3>Staff Actions</h3>
        <button v-if="!ticket.assignedToId" type="button" @click="handleClaim">
          Claim Ticket
        </button>

        <label>Status</label>
        <select :value="ticket.status" @change="handleTicketUpdate({ status: ($event.target as HTMLSelectElement).value as any })">
          <option value="OPEN">OPEN</option>
          <option value="IN_PROGRESS">IN_PROGRESS</option>
          <option value="RESOLVED">RESOLVED</option>
          <option value="CLOSED">CLOSED</option>
          <option value="CANCELLED">CANCELLED</option>
        </select>

        <label>Priority</label>
        <select :value="ticket.priority" @change="handleTicketUpdate({ priority: ($event.target as HTMLSelectElement).value as any })">
          <option value="LOW">LOW</option>
          <option value="MEDIUM">MEDIUM</option>
          <option value="HIGH">HIGH</option>
        </select>

        <label>Category</label>
        <select :value="ticket.categoryId" @change="handleTicketUpdate({ categoryId: Number(($event.target as HTMLSelectElement).value) })">
          <option v-for="cat in categories" :key="cat.id" :value="cat.id">{{ cat.name }}</option>
        </select>
      </aside>
    </div>

  </div>
</template>

<style scoped>
.detail-page {
  display: flex;
  flex-direction: column;
}

.state-card {
  background: #ffffff;
  border: 1px solid #e2e8f0;
  border-radius: 10px;
  padding: 4rem 2rem;
  display: flex;
  flex-direction: column;
  align-items: center;
  justify-content: center;
  gap: 1rem;
}

.spinner {
  width: 36px;
  height: 36px;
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

.error-page {
  background: #ffffff;
  border: 1px solid #e2e8f0;
  border-radius: 12px;
  padding: 4rem 2rem;
  text-align: center;
  display: flex;
  flex-direction: column;
  align-items: center;
}

.error-icon {
  font-size: 3rem;
  font-weight: 800;
  color: #94a3b8;
  margin-bottom: 0.5rem;
}

.error-title {
  font-size: 1.5rem;
  font-weight: 700;
  color: #0f172a;
  margin: 0 0 0.5rem 0;
}

.error-desc {
  color: #64748b;
  max-width: 440px;
  margin: 0 0 1.5rem 0;
}

.btn-primary {
  background: #2563eb;
  color: #ffffff;
  border: none;
  padding: 0.6rem 1.25rem;
  border-radius: 6px;
  font-weight: 600;
  cursor: pointer;
}

.detail-container {
  display: grid;
  grid-template-columns: 1fr 320px;
  gap: 1.5rem;
}

@media (max-width: 880px) {
  .detail-container {
    grid-template-columns: 1fr;
  }
}

.detail-main {
  display: flex;
  flex-direction: column;
  gap: 1.25rem;
}

.btn-back {
  align-self: flex-start;
  background: none;
  border: none;
  color: #2563eb;
  font-size: 0.875rem;
  font-weight: 600;
  cursor: pointer;
  padding: 0;
}

.btn-back:hover {
  text-decoration: underline;
}

.view-only-banner {
  background: #fef9c3;
  border: 1px solid #fde047;
  color: #854d0e;
  padding: 0.75rem 1rem;
  border-radius: 8px;
  font-size: 0.875rem;
}

.ticket-header-card {
  background: #ffffff;
  border: 1px solid #e2e8f0;
  border-radius: 12px;
  padding: 1.5rem;
  display: flex;
  flex-direction: column;
  gap: 1rem;
}

.header-top {
  display: flex;
  justify-content: space-between;
  align-items: center;
}

.ticket-id-tag {
  font-weight: 700;
  color: #64748b;
  font-size: 0.9rem;
}

.header-badges {
  display: flex;
  gap: 0.5rem;
}

.ticket-title {
  font-size: 1.4rem;
  font-weight: 700;
  color: #0f172a;
  margin: 0;
  line-height: 1.3;
}

.header-meta {
  display: flex;
  flex-wrap: wrap;
  gap: 0.5rem;
  font-size: 0.85rem;
  color: #64748b;
}

.ticket-desc-box {
  background: #f8fafc;
  border: 1px solid #e2e8f0;
  border-radius: 8px;
  padding: 1rem;
  margin-top: 0.5rem;
}

.desc-heading {
  font-size: 0.85rem;
  font-weight: 700;
  color: #475569;
  text-transform: uppercase;
  letter-spacing: 0.05em;
  margin: 0 0 0.5rem 0;
}

.desc-content {
  font-size: 0.925rem;
  color: #1e293b;
  margin: 0;
  white-space: pre-wrap;
  line-height: 1.5;
}

.desc-empty {
  color: #94a3b8;
  font-style: italic;
  margin: 0;
  font-size: 0.875rem;
}

.timeline-card {
  background: #ffffff;
  border: 1px solid #e2e8f0;
  border-radius: 12px;
  padding: 1.5rem;
  display: flex;
  flex-direction: column;
  gap: 1.25rem;
}

.timeline-title {
  font-size: 1.15rem;
  font-weight: 700;
  color: #0f172a;
  margin: 0;
}

.no-comments {
  color: #94a3b8;
  font-style: italic;
  font-size: 0.875rem;
  padding: 1rem 0;
}

.comments-list {
  display: flex;
  flex-direction: column;
  gap: 1rem;
}

.system-event {
  display: flex;
  align-items: center;
  justify-content: center;
  gap: 0.45rem;
  color: #64748b;
  font-size: 0.8125rem;
  text-align: center;
  padding: 0.35rem 0.75rem;
}

.system-time {
  font-size: 0.75rem;
  color: #94a3b8;
}

.comment-item {
  display: flex;
  gap: 0.75rem;
  padding: 0.9rem;
  border: 1px solid #e2e8f0;
  border-radius: 8px;
  background: #ffffff;
}

.avatar {
  width: 34px;
  height: 34px;
  border-radius: 50%;
  background: #e2e8f0;
  color: #334155;
  font-weight: 700;
  font-size: 0.8rem;
  display: flex;
  align-items: center;
  justify-content: center;
  flex-shrink: 0;
}

.comment-body {
  flex: 1;
  min-width: 0;
}

.comment-header {
  display: flex;
  align-items: center;
  justify-content: space-between;
  gap: 0.5rem;
  margin-bottom: 0.4rem;
}

.comment-author-meta {
  display: flex;
  align-items: center;
  gap: 0.5rem;
  flex-wrap: wrap;
}

.comment-author {
  font-weight: 600;
  font-size: 0.875rem;
  color: #0f172a;
}

.comment-time {
  font-size: 0.75rem;
  color: #94a3b8;
}

.btn-icon {
  background: none;
  border: none;
  color: #94a3b8;
  cursor: pointer;
  padding: 0.2rem;
  border-radius: 4px;
  display: flex;
  align-items: center;
  justify-content: center;
  transition: color 0.15s ease;
}

.btn-icon:hover {
  color: #dc2626;
}

.comment-text {
  font-size: 0.9rem;
  color: #334155;
  white-space: pre-wrap;
  line-height: 1.5;
  margin: 0;
}

.locked-banner {
  padding: 0.85rem 1rem;
  border-radius: 8px;
  background: #f1f5f9;
  border: 1px solid #e2e8f0;
  color: #64748b;
  font-size: 0.875rem;
  font-weight: 500;
  text-align: center;
}

.comment-box {
  display: flex;
  flex-direction: column;
  gap: 0.75rem;
  margin-top: 0.5rem;
}

.comment-textarea {
  width: 100%;
  padding: 0.75rem;
  border: 1px solid #cbd5e1;
  border-radius: 8px;
  font-family: inherit;
  font-size: 0.9rem;
  outline: none;
  resize: vertical;
}

.comment-textarea:focus {
  border-color: #2563eb;
  box-shadow: 0 0 0 2px rgba(37, 99, 235, 0.15);
}

.comment-actions {
  display: flex;
  justify-content: flex-end;
}

.btn-post-comment {
  background: #2563eb;
  color: #ffffff;
  border: none;
  border-radius: 6px;
  padding: 0.55rem 1.25rem;
  font-weight: 600;
  font-size: 0.875rem;
  cursor: pointer;
}

.btn-post-comment:disabled {
  opacity: 0.5;
  cursor: not-allowed;
}

.detail-sidebar {
  display: flex;
  flex-direction: column;
  gap: 1.25rem;
}

.sidebar-card {
  background: #ffffff;
  border: 1px solid #e2e8f0;
  border-radius: 12px;
  padding: 1.25rem;
  display: flex;
  flex-direction: column;
  gap: 0.85rem;
}

.sidebar-title {
  font-size: 1rem;
  font-weight: 700;
  color: #0f172a;
  margin: 0 0 0.25rem 0;
  padding-bottom: 0.5rem;
  border-bottom: 1px solid #f1f5f9;
}

.info-row {
  display: flex;
  justify-content: space-between;
  align-items: center;
  font-size: 0.85rem;
}

.info-label {
  color: #64748b;
}

.info-val {
  color: #0f172a;
}

.action-item {
  display: flex;
  flex-direction: column;
  gap: 0.35rem;
}

.action-label {
  font-size: 0.8rem;
  font-weight: 600;
  color: #475569;
}

.action-select {
  padding: 0.5rem 0.65rem;
  border: 1px solid #cbd5e1;
  border-radius: 6px;
  font-size: 0.85rem;
  background: #ffffff;
}

.btn-claim {
  background: #16a34a;
  color: #ffffff;
  border: none;
  border-radius: 6px;
  padding: 0.6rem;
  font-weight: 600;
  font-size: 0.875rem;
  cursor: pointer;
  width: 100%;
}

.btn-claim:hover {
  background: #15803d;
}

.btn-close-ticket {
  background: #fef2f2;
  color: #dc2626;
  border: 1px solid #fecaca;
  border-radius: 6px;
  padding: 0.55rem;
  font-weight: 600;
  font-size: 0.85rem;
  cursor: pointer;
  width: 100%;
}

.btn-close-ticket:hover {
  background: #fee2e2;
}

.mt-4 {
  margin-top: 0.75rem;
}

.italic {
  font-style: italic;
}

.text-muted {
  color: #94a3b8;
}

.font-semibold {
  font-weight: 600;
}
</style>
