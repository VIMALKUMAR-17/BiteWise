import { api } from "./api";

export async function sendAssistantMessage(message, conversationId) {
  const { data } = await api.post("/assistant/chat/", {
    message,
    ...(conversationId ? { conversation_id: conversationId } : {}),
  });
  return data;
}

export async function fetchAssistantConversations() {
  const { data } = await api.get("/assistant/conversations/");
  return data;
}

export async function fetchAssistantConversation(id) {
  const { data } = await api.get(`/assistant/conversations/${id}/`);
  return data;
}

export async function deleteAssistantConversation(id) {
  await api.delete(`/assistant/conversations/${id}/`);
}
