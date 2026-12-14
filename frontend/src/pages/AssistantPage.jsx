import { useCallback, useEffect, useRef, useState } from "react";
import { Bot, ChevronDown, ChevronUp, History, LoaderCircle, MessageCircle, Plus, Send, Sparkles, Trash2, UserRound } from "lucide-react";
import { errorMessage } from "../services/api";
import {
  deleteAssistantConversation,
  fetchAssistantConversation,
  fetchAssistantConversations,
  sendAssistantMessage,
} from "../services/assistant";

const SUGGESTIONS = [
  "Suggest a balanced breakfast using common Indian foods.",
  "How can I include more protein in my meals?",
  "Help me understand my daily nutrition targets.",
  "Suggest simple ways to improve my eating habits.",
];

export default function AssistantPage() {
  const [conversations, setConversations] = useState([]);
  const [conversationId, setConversationId] = useState(null);
  const [messages, setMessages] = useState([]);
  const [draft, setDraft] = useState("");
  const [loading, setLoading] = useState(true);
  const [sending, setSending] = useState(false);
  const [showHistory, setShowHistory] = useState(false);
  const [error, setError] = useState("");
  const endRef = useRef(null);

  const loadConversations = useCallback(async () => {
    try {
      const data = await fetchAssistantConversations();
      setConversations(data);
    } catch (err) {
      setError(errorMessage(err) || "Could not load chat history.");
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => { loadConversations(); }, [loadConversations]);
  useEffect(() => { endRef.current?.scrollIntoView({ behavior: "smooth", block: "end" }); }, [messages, sending]);

  async function openConversation(id) {
    setError("");
    try {
      const data = await fetchAssistantConversation(id);
      setConversationId(data.id);
      setMessages(data.messages || []);
      setShowHistory(false);
    } catch (err) {
      setError(errorMessage(err) || "Could not open this conversation.");
    }
  }

  function newConversation() {
    setConversationId(null);
    setMessages([]);
    setDraft("");
    setError("");
    setShowHistory(false);
  }

  async function send(event) {
    event?.preventDefault();
    const message = draft.trim();
    if (!message || sending) return;
    setSending(true);
    setError("");
    setDraft("");
    // Show the user's message immediately; replace the temporary row with server IDs on success.
    const temporary = { id: `temp-${Date.now()}`, role: "user", content: message };
    setMessages((items) => [...items, temporary]);
    try {
      const result = await sendAssistantMessage(message, conversationId);
      setConversationId(result.conversation_id);
      setMessages((items) => [
        ...items.filter((item) => item.id !== temporary.id),
        result.user_message,
        result.assistant_message,
      ]);
      await loadConversations();
    } catch (err) {
      setMessages((items) => items.filter((item) => item.id !== temporary.id));
      setDraft(message);
      setError(errorMessage(err) || "The assistant could not reply. Please try again.");
    } finally {
      setSending(false);
    }
  }

  async function removeConversation(event, id) {
    event.stopPropagation();
    if (!window.confirm("Delete this chat history?")) return;
    try {
      await deleteAssistantConversation(id);
      setConversations((items) => items.filter((item) => item.id !== id));
      if (conversationId === id) newConversation();
    } catch (err) {
      setError(errorMessage(err) || "Could not delete this conversation.");
    }
  }

  return <div className="w-full min-w-0">
    <header className="mb-6">
      <p className="flex items-center gap-2 text-xs font-bold uppercase tracking-[.18em] text-brand"><Sparkles className="h-4 w-4"/> BiteWise · Phase 10</p>
      <h1 className="mt-2 font-display text-3xl font-bold text-deep sm:text-4xl">AI nutrition assistant</h1>
      <p className="mt-2 max-w-2xl text-sm text-forest/75">Ask general food and nutrition questions. BiteWise can use your profile goals and recent food diary to make its suggestions more relevant.</p>
    </header>

    <div className="mb-3 flex items-center justify-between gap-2 lg:hidden">
      <button
        type="button"
        onClick={() => setShowHistory((open) => !open)}
        aria-expanded={showHistory}
        aria-controls="assistant-history"
        className="inline-flex min-h-[42px] cursor-pointer items-center gap-2 rounded-xl border border-forest/20 bg-white px-3.5 py-2 text-sm font-semibold text-deep hover:bg-forest/5"
      >
        <History className="h-4 w-4 text-brand" aria-hidden="true" />
        <span>Chats ({conversations.length})</span>
        {showHistory ? <ChevronUp className="h-4 w-4" aria-hidden="true" /> : <ChevronDown className="h-4 w-4" aria-hidden="true" />}
      </button>
      <button
        type="button"
        onClick={newConversation}
        className="inline-flex min-h-[42px] cursor-pointer items-center gap-1.5 rounded-xl bg-deep px-3.5 py-2 text-sm font-semibold text-white hover:bg-forest"
      >
        <Plus className="h-4 w-4" aria-hidden="true" />
        New chat
      </button>
    </div>

    <div className="grid min-w-0 gap-4 lg:h-[calc(100dvh-13rem)] lg:min-h-[540px] lg:max-h-[720px] lg:grid-cols-[260px_minmax(0,1fr)]">
      <aside
        id="assistant-history"
        className={`${showHistory ? "flex" : "hidden"} max-h-72 min-w-0 flex-col overflow-hidden rounded-3xl border border-forest/15 bg-white p-4 shadow-sm lg:flex lg:h-full lg:max-h-none`}
      >
        <button type="button" onClick={newConversation} className="hidden w-full shrink-0 cursor-pointer items-center justify-center gap-2 rounded-xl bg-deep px-4 py-3 text-sm font-bold text-white hover:bg-forest lg:flex"><Plus className="h-4 w-4"/> New chat</button>
        <h2 className="mb-2 shrink-0 text-xs font-bold uppercase tracking-wide text-forest/65 lg:mt-5">Recent chats</h2>
        {loading ? <p className="py-4 text-sm text-forest/60">Loading history…</p> : conversations.length === 0 ? <p className="py-4 text-sm text-forest/60">Your saved chats will appear here.</p> : <div className="min-h-0 flex-1 space-y-1 overflow-y-auto">{conversations.map((item) => <div key={item.id} className={`group flex min-w-0 items-center gap-1 rounded-xl ${conversationId === item.id ? "bg-ivory" : "hover:bg-forest/5"}`}><button type="button" onClick={() => openConversation(item.id)} className="min-w-0 flex-1 px-3 py-2.5 text-left"><span className="block truncate text-sm font-semibold text-deep">{item.title}</span><span className="text-xs text-forest/60">{item.message_count} messages</span></button><button type="button" onClick={(event) => removeConversation(event, item.id)} aria-label={`Delete ${item.title}`} className="mr-1 inline-flex min-h-[44px] min-w-[44px] shrink-0 cursor-pointer items-center justify-center rounded-xl text-forest/65 hover:bg-red-50 hover:text-red-600"><Trash2 className="h-4 w-4"/></button></div>)}</div>}
      </aside>

      <section className="flex h-[calc(100dvh-16rem)] min-h-[300px] max-h-[680px] min-w-0 flex-col overflow-hidden rounded-3xl border border-forest/15 bg-white shadow-sm sm:min-h-[400px] lg:h-full lg:max-h-none" aria-label="Nutrition assistant chat">
        <div className="flex shrink-0 items-center gap-3 border-b border-forest/10 px-4 py-3.5 sm:px-5 sm:py-4"><div className="rounded-2xl bg-forest/10 p-2.5 text-brand"><Bot className="h-5 w-5"/></div><div className="min-w-0"><h2 className="truncate font-display text-lg font-bold text-deep">BiteWise assistant</h2><p className="truncate text-xs text-forest/65">General nutrition guidance · Claude AI</p></div></div>
        <div className="min-h-0 flex-1 space-y-4 overflow-y-auto bg-ivory/50 p-4 sm:p-6">
          {messages.length === 0 && <div className="mx-auto max-w-xl py-6 text-center sm:py-8"><div className="mx-auto flex h-14 w-14 items-center justify-center rounded-2xl bg-forest/10 text-brand"><MessageCircle className="h-7 w-7"/></div><h3 className="mt-4 font-display text-xl font-bold text-deep">What would you like help with?</h3><p className="mt-2 text-sm text-forest/70">Try one of these questions to get started.</p><div className="mt-5 grid gap-2 sm:grid-cols-2">{SUGGESTIONS.map((suggestion) => <button key={suggestion} type="button" onClick={() => setDraft(suggestion)} className="rounded-2xl border border-forest/15 bg-white p-3 text-left text-sm font-medium text-deep transition hover:border-brand/50 hover:bg-forest/5">{suggestion}</button>)}</div></div>}
          {messages.map((message) => <article key={message.id} className={`flex min-w-0 gap-2.5 ${message.role === "user" ? "justify-end" : "justify-start"}`}><div className={`flex max-w-[88%] min-w-0 gap-2.5 sm:max-w-[82%] ${message.role === "user" ? "flex-row-reverse" : ""}`}><div className={`mt-1 flex h-8 w-8 shrink-0 items-center justify-center rounded-xl ${message.role === "user" ? "bg-deep text-white" : "bg-forest/10 text-brand"}`}>{message.role === "user" ? <UserRound className="h-4 w-4"/> : <Bot className="h-4 w-4"/>}</div><div className={`min-w-0 rounded-2xl px-4 py-3 text-sm leading-6 [overflow-wrap:anywhere] ${message.role === "user" ? "bg-deep text-white" : "border border-forest/10 bg-white text-deep"}`}><p className="whitespace-pre-wrap">{message.content}</p></div></div></article>)}
          {sending && <div className="flex items-center gap-2 text-sm text-forest/70"><LoaderCircle className="h-4 w-4 animate-spin"/> BiteWise is thinking…</div>}
          <div ref={endRef}/>
        </div>
        {error && <p role="alert" className="mx-4 mt-3 rounded-xl bg-red-50 p-3 text-sm text-red-800">{error}</p>}
        <form onSubmit={send} className="shrink-0 border-t border-forest/10 bg-white p-3 sm:p-4"><div className="flex min-w-0 items-end gap-2"><textarea value={draft} onChange={(event) => setDraft(event.target.value)} onKeyDown={(event) => { if (event.key === "Enter" && !event.shiftKey) { event.preventDefault(); send(); } }} maxLength={2000} rows={2} placeholder="Ask about food, meals or nutrition goals…" aria-label="Your message" className="min-h-[52px] max-h-36 min-w-0 flex-1 resize-y rounded-2xl border border-forest/25 px-4 py-3 text-base text-deep focus:border-deep"/><button type="submit" disabled={sending || !draft.trim()} className="inline-flex h-[52px] shrink-0 items-center gap-2 rounded-2xl bg-brand px-4 text-sm font-bold text-white hover:bg-forest disabled:cursor-not-allowed disabled:opacity-50"><Send className="h-4 w-4"/><span className="hidden sm:inline">Send</span></button></div><p className="mt-2 px-1 text-[11px] leading-4 text-forest/60">AI responses can be inaccurate. This is general information, not medical advice. Consult a qualified healthcare professional for personal medical concerns.</p></form>
      </section>
    </div>
  </div>;
}
