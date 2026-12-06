<script setup lang="ts">
  import type { Ticket } from '@/Data/Ticket';
  import type { Category } from '@/Data/Categories';
  import type { Comment } from '@/Data/Comment';
  import type { User } from '@/Data/User';
  import {ref, computed, onMounted} from 'vue';
  import {useRouter, useRoute} from 'vue-router';
  import { useAuthStore } from '@/stores/auth';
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
  function getUserName(id?: number): string {
  if (!id) return 'Unknown'
  return users.value.find((u) => Number(u.id) === Number(id))?.username ?? `User #${id}`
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
          <p>By {{ getUserName(ticket.authorId) }} · Category #{{ ticket.categoryId }}</p>
          <p>{{ ticket.description || 'No description provided.' }}</p>
        </div>
        
        <div class="card">
          <h3>Discussion</h3>
          <div v-if="comments.length === 0">No comments yet.</div>
          <div v-for="c in comments" :key="c.id" class="comment">
            <strong v-if="!c.isSystem">{{ getUserName(c.authorId) }}:</strong>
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
      <aside v-if="isStaff(auth.currentUser)" class="sidebar card">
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
