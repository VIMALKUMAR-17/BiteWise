import { useCallback, useEffect, useRef, useState } from "react";
import {
  Bot,
  ChevronDown,
  ChevronUp,
  History,
  LoaderCircle,
  MessageCircle,
  Plus,
  Send,
  Sparkles,
  Trash2,
  UserRound,
} from "lucide-react";
import Alert from "../components/Alert";
import Button from "../components/Button";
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
  const [confirmDeleteId, setConfirmDeleteId] = useState(null);
  const [deletingId, setDeletingId] = useState(null);
  const [error, setError] = useState("");
  const endRef = useRef(null);
  const composerRef = useRef(null);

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

  useEffect(() => {
    loadConversations();
  }, [loadConversations]);

  useEffect(() => {
    const reduced = window.matchMedia?.("(prefers-reduced-motion: reduce)")?.matches;
    endRef.current?.scrollIntoView?.({
      behavior: reduced ? "auto" : "smooth",
      block: "end",
    });
  }, [messages, sending]);

  async function openConversation(id) {
    setError("");
    setConfirmDeleteId(null);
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
    setConfirmDeleteId(null);
    setShowHistory(false);
    composerRef.current?.focus();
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

  async function confirmRemoveConversation(id) {
    if (deletingId) return;
    setDeletingId(id);
    setError("");
    try {
      await deleteAssistantConversation(id);
      setConversations((items) => items.filter((item) => item.id !== id));
      setConfirmDeleteId(null);
      if (conversationId === id) newConversation();
    } catch (err) {
      setError(errorMessage(err) || "Could not delete this conversation.");
    } finally {
      setDeletingId(null);
    }
  }

  return (
    <div className="w-full min-w-0">
      <header className="mb-6">
        <p className="flex items-center gap-2 text-xs font-bold uppercase tracking-[0.16em] text-brand">
          <Sparkles className="h-4 w-4" aria-hidden="true" /> Nutrition Assistant
        </p>
        <h1 className="mt-2 font-display text-3xl font-extrabold tracking-tight text-deep sm:text-4xl">
          AI nutrition assistant
        </h1>
        <p className="mt-2 max-w-2xl text-sm text-forest">
          Ask general food and nutrition questions. BiteWise can use your profile goals and recent food diary to make its suggestions more relevant.
        </p>
      </header>

      <div className="mb-3 flex items-center justify-between gap-2 lg:hidden">
        <button
          type="button"
          onClick={() => setShowHistory((open) => !open)}
          aria-expanded={showHistory}
          aria-controls="assistant-history"
          className="inline-flex min-h-[44px] cursor-pointer items-center gap-2 rounded-xl border border-forest/20 bg-white px-3.5 py-2 text-sm font-semibold text-deep hover:bg-forest/5"
        >
          <History className="h-4 w-4 text-brand" aria-hidden="true" />
          <span>Chats ({conversations.length})</span>
          {showHistory ? (
            <ChevronUp className="h-4 w-4" aria-hidden="true" />
          ) : (
            <ChevronDown className="h-4 w-4" aria-hidden="true" />
          )}
        </button>
        <Button onClick={newConversation} size="sm" className="min-h-[44px]">
          <Plus className="h-4 w-4" aria-hidden="true" />
          New chat
        </Button>
      </div>

      <div className="grid min-w-0 gap-4 lg:h-[min(calc(100dvh-13rem),720px)] lg:min-h-[420px] lg:grid-cols-[260px_minmax(0,1fr)]">
        <aside
          id="assistant-history"
          className={`${
            showHistory ? "flex" : "hidden"
          } max-h-72 min-w-0 flex-col overflow-hidden rounded-3xl border border-sage bg-white p-4 shadow-xs lg:flex lg:h-full lg:max-h-none`}
        >
          <Button
            onClick={newConversation}
            className="hidden w-full shrink-0 min-h-[44px] lg:flex"
          >
            <Plus className="h-4 w-4" aria-hidden="true" />
            New chat
          </Button>
          <h2 className="mb-2 shrink-0 text-xs font-bold uppercase tracking-wide text-muted lg:mt-5">
            Recent chats
          </h2>
          {loading ? (
            <p role="status" aria-live="polite" className="py-4 text-sm text-muted">
              Loading history…
            </p>
          ) : conversations.length === 0 ? (
            <p className="py-4 text-sm text-muted">Your saved chats will appear here.</p>
          ) : (
            <div className="min-h-0 flex-1 space-y-1.5 overflow-y-auto">
              {conversations.map((item) => {
                const confirming = confirmDeleteId === item.id;
                return (
                  <div
                    key={item.id}
                    className={`rounded-2xl transition ${
                      conversationId === item.id
                        ? "border border-brand/25 bg-sage/45"
                        : "hover:bg-ivory"
                    }`}
                  >
                    <div className="flex min-w-0 items-center gap-1">
                      <button
                        type="button"
                        onClick={() => openConversation(item.id)}
                        className="min-h-[44px] min-w-0 flex-1 cursor-pointer px-3 py-2 text-left"
                      >
                        <span className="block truncate text-sm font-semibold text-deep">
                          {item.title}
                        </span>
                        <span className="text-xs tabular-nums text-muted">
                          {item.message_count} messages
                        </span>
                      </button>
                      <button
                        type="button"
                        onClick={() =>
                          setConfirmDeleteId(confirming ? null : item.id)
                        }
                        aria-expanded={confirming}
                        aria-label={`Delete ${item.title}`}
                        className="mr-1 inline-flex min-h-[44px] min-w-[44px] shrink-0 cursor-pointer items-center justify-center rounded-xl text-muted hover:bg-red-50 hover:text-red-700"
                      >
                        <Trash2 className="h-4 w-4" aria-hidden="true" />
                      </button>
                    </div>
                    {confirming && (
                      <div
                        role="alertdialog"
                        aria-label={`Confirm deleting ${item.title}`}
                        className="mx-2 mb-2 flex flex-wrap items-center justify-between gap-2 rounded-xl bg-red-50 p-2.5 ring-1 ring-red-700/20"
                      >
                        <p className="text-xs font-semibold text-red-900">Delete chat?</p>
                        <div className="flex gap-1.5">
                          <Button
                            variant="danger"
                            size="sm"
                            loading={deletingId === item.id}
                            onClick={() => confirmRemoveConversation(item.id)}
                          >
                            Delete
                          </Button>
                          <Button
                            variant="secondary"
                            size="sm"
                            onClick={() => setConfirmDeleteId(null)}
                          >
                            Cancel
                          </Button>
                        </div>
                      </div>
                    )}
                  </div>
                );
              })}
            </div>
          )}
        </aside>

        <section
          className="flex h-[min(calc(100dvh-16rem),680px)] min-h-[280px] min-w-0 flex-col overflow-hidden rounded-3xl border border-sage bg-white shadow-xs sm:min-h-[380px] lg:h-full"
          aria-label="Nutrition assistant chat"
        >
          <div className="flex shrink-0 items-center gap-3 border-b border-sage px-4 py-3.5 sm:px-5 sm:py-4">
            <div className="rounded-2xl bg-sage/55 p-2.5 text-brand">
              <Bot className="h-5 w-5" aria-hidden="true" />
            </div>
            <div className="min-w-0">
              <h2 className="truncate font-display text-lg font-bold text-deep">
                BiteWise assistant
              </h2>
              <p className="truncate text-xs text-muted">
                General nutrition guidance · Profile & diary context
              </p>
            </div>
          </div>

          <div
            role="log"
            aria-live="polite"
            aria-relevant="additions"
            className="min-h-0 flex-1 space-y-4 overflow-y-auto bg-ivory/60 p-4 sm:p-6"
          >
            {messages.length === 0 && (
              <div className="mx-auto max-w-xl py-6 text-center sm:py-8">
                <div className="mx-auto flex h-14 w-14 items-center justify-center rounded-2xl bg-sage/55 text-brand">
                  <MessageCircle className="h-7 w-7" aria-hidden="true" />
                </div>
                <h3 className="mt-4 font-display text-xl font-bold text-deep">
                  What would you like help with?
                </h3>
                <p className="mt-2 text-sm text-muted">
                  Choose a prompt below to prefill your question.
                </p>
                <div className="mt-5 grid gap-2.5 sm:grid-cols-2">
                  {SUGGESTIONS.map((suggestion) => (
                    <button
                      key={suggestion}
                      type="button"
                      onClick={() => {
                        setDraft(suggestion);
                        composerRef.current?.focus();
                      }}
                      className="min-h-[44px] cursor-pointer rounded-2xl border border-sage bg-white p-3.5 text-left text-sm font-medium text-deep shadow-xs transition hover:border-brand hover:bg-ivory"
                    >
                      {suggestion}
                    </button>
                  ))}
                </div>
              </div>
            )}

            {messages.map((message) => (
              <article
                key={message.id}
                className={`flex min-w-0 gap-2.5 ${
                  message.role === "user" ? "justify-end" : "justify-start"
                }`}
              >
                <div
                  className={`flex max-w-[88%] min-w-0 gap-2.5 sm:max-w-[82%] ${
                    message.role === "user" ? "flex-row-reverse" : ""
                  }`}
                >
                  <div
                    className={`mt-1 flex h-8 w-8 shrink-0 items-center justify-center rounded-xl ${
                      message.role === "user"
                        ? "bg-deep text-white"
                        : "bg-forest/10 text-brand"
                    }`}
                  >
                    {message.role === "user" ? (
                      <UserRound className="h-4 w-4" aria-hidden="true" />
                    ) : (
                      <Bot className="h-4 w-4" aria-hidden="true" />
                    )}
                  </div>
                  <div
                    className={`min-w-0 rounded-2xl px-4 py-3 text-sm leading-6 [overflow-wrap:anywhere] ${
                      message.role === "user"
                        ? "bg-deep text-white"
                        : "border border-forest/10 bg-white text-deep"
                    }`}
                  >
                    <p className="whitespace-pre-wrap">{message.content}</p>
                  </div>
                </div>
              </article>
            ))}

            {sending && (
              <div role="status" aria-live="polite" className="flex items-center gap-2 text-sm text-muted">
                <LoaderCircle className="h-4 w-4 animate-spin" aria-hidden="true" /> BiteWise is thinking…
              </div>
            )}
            <div ref={endRef} />
          </div>

          {error && (
            <div className="mx-4 mt-3">
              <Alert>{error}</Alert>
            </div>
          )}

          <form onSubmit={send} className="shrink-0 border-t border-forest/10 bg-white p-3 sm:p-4">
            <div className="flex min-w-0 items-end gap-2">
              <textarea
                ref={composerRef}
                value={draft}
                onChange={(event) => setDraft(event.target.value)}
                onKeyDown={(event) => {
                  if (event.key === "Enter" && !event.shiftKey) {
                    event.preventDefault();
                    send();
                  }
                }}
                maxLength={2000}
                rows={2}
                placeholder="Ask about food, meals or nutrition goals…"
                aria-label="Your message"
                className="min-h-[52px] max-h-36 min-w-0 flex-1 resize-y rounded-2xl border border-forest/25 px-4 py-3 text-base text-deep placeholder:text-forest/75 focus:border-deep"
              />
              <Button
                type="submit"
                disabled={sending || !draft.trim()}
                aria-label="Send message"
                className="h-[52px] shrink-0 !rounded-2xl px-4"
              >
                <Send className="h-4 w-4" aria-hidden="true" />
                <span className="hidden sm:inline">Send</span>
              </Button>
            </div>
            <p className="mt-2 px-1 text-xs leading-4 text-muted">
              AI responses can be inaccurate. This is general information, not medical advice. Consult a qualified healthcare professional for personal medical concerns.
            </p>
          </form>
        </section>
      </div>
    </div>
  );
}
