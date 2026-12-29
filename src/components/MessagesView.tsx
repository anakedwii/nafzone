"use client";

import { useCallback, useEffect, useState } from "react";
import { ChevronLeft, Edit3, Info, Phone, Search, Send, Video, X } from "lucide-react";
import type { ConversationItem, MessageDoc, UserDoc } from "@/types/nafzone";

function formatShortTime(iso: string) {
  const d = new Date(iso);
  return d.toLocaleTimeString("id-ID", { hour: "2-digit", minute: "2-digit" });
}

export function MessagesView({
  activeUser,
  users,
  initialPeerId,
  onSelectProfile,
}: {
  activeUser: UserDoc | null;
  users: UserDoc[];
  initialPeerId?: string | null;
  onSelectProfile: (userId: string) => void;
}) {
  const [conversations, setConversations] = useState<ConversationItem[]>([]);
  const [selectedPeerId, setSelectedPeerId] = useState<string>(initialPeerId || "");
  const [mobileShowThread, setMobileShowThread] = useState<boolean>(Boolean(initialPeerId));
  const [thread, setThread] = useState<MessageDoc[]>([]);
  const [search, setSearch] = useState("");
  const [draft, setDraft] = useState("");
  const [sending, setSending] = useState(false);
  const [newChatOpen, setNewChatOpen] = useState(false);

  const loadMessages = useCallback(
    async (peerOverride?: string) => {
      if (!activeUser) return;
      const peer = peerOverride !== undefined ? peerOverride : selectedPeerId;
      const res = await fetch(
        `/api/messages?userId=${activeUser._id}${peer ? `&peerId=${peer}` : ""}`
      );
      const data = await res.json();
      const convs: ConversationItem[] = data.conversations || [];
      setConversations(convs);

      if (!peer && convs.length > 0) {
        const firstPeer = convs[0].peerId;
        setSelectedPeerId(firstPeer);
        const tRes = await fetch(
          `/api/messages?userId=${activeUser._id}&peerId=${firstPeer}`
        );
        const tData = await tRes.json();
        setThread(tData.thread || []);
      } else {
        setThread(data.thread || []);
      }
    },
    [activeUser, selectedPeerId]
  );

  useEffect(() => {
    if (initialPeerId) {
      setSelectedPeerId(initialPeerId);
      loadMessages(initialPeerId);
    } else {
      loadMessages();
    }
  }, [initialPeerId, loadMessages]);

  const handleSend = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!activeUser || !selectedPeerId || !draft.trim()) return;
    setSending(true);
    try {
      const res = await fetch("/api/messages", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          senderId: activeUser._id,
          receiverId: selectedPeerId,
          text: draft.trim(),
        }),
      });
      if (res.ok) {
        setDraft("");
        await loadMessages(selectedPeerId);
      }
    } finally {
      setSending(false);
    }
  };

  const selectedPeer =
    conversations.find((c) => c.peerId === selectedPeerId)?.peer ||
    users.find((u) => u._id === selectedPeerId) ||
    null;

  const filteredConvs = conversations.filter(
    (c) =>
      c.peer.displayName.toLowerCase().includes(search.toLowerCase()) ||
      c.peer.username.toLowerCase().includes(search.toLowerCase())
  );

  return (
    <div className="grid h-[calc(100dvh-140px)] min-h-[500px] grid-cols-1 overflow-hidden rounded-2xl border border-[var(--border-subtle)] bg-[var(--bg-surface)] shadow-xs lg:h-[calc(100vh-110px)] lg:grid-cols-[310px_1fr]">
      {/* Left Pane: Inbox List (Figma E02 — hidden on mobile when chat is open) */}
      <div
        className={`${
          mobileShowThread ? "hidden lg:flex" : "flex"
        } flex-col border-r border-[var(--border-subtle)]`}
      >
        <div className="flex items-center justify-between px-4 pt-4 pb-2">
          <div>
            <h1 className="text-lg font-extrabold text-[var(--text-primary)]">Pesan</h1>
            <p className="text-xs text-[var(--text-muted)]">@{activeUser?.username}</p>
          </div>
          <button
            onClick={() => setNewChatOpen((o) => !o)}
            className="rounded-xl bg-[var(--bg-elevated)] p-2 text-[var(--text-primary)] hover:bg-[var(--bg-selected)] hover:text-[var(--accent-link)]"
            title="Pesan baru"
          >
            <Edit3 className="h-4 w-4" />
          </button>
        </div>

        <div className="px-4 py-2">
          <div className="flex items-center gap-2 rounded-xl bg-[var(--bg-elevated)] px-3 py-2">
            <Search className="h-3.5 w-3.5 text-[var(--text-muted)]" />
            <input
              type="text"
              value={search}
              onChange={(e) => setSearch(e.target.value)}
              placeholder="Cari percakapan"
              className="w-full bg-transparent text-xs text-[var(--text-primary)] outline-none placeholder:text-[var(--text-muted)]"
            />
          </div>
        </div>

        {/* Catatan (Notes) Row matching Figma */}
        <div className="border-b border-[var(--border-subtle)] px-4 py-2.5">
          <p className="mb-2 text-[11px] font-bold text-[var(--text-primary)]">Catatan</p>
          <div className="flex gap-3 overflow-x-auto pb-1">
            {users.slice(0, 5).map((u, i) => (
              <button
                key={u._id}
                onClick={() => {
                  if (u._id !== activeUser?._id) {
                    setSelectedPeerId(u._id);
                    loadMessages(u._id);
                  }
                }}
                className="flex shrink-0 flex-col items-center gap-1"
              >
                <span className="rounded-full bg-[var(--bg-elevated)] px-2 py-0.5 text-[9px] text-[var(--text-muted)]">
                  {i === 0 ? "+ Tulis" : i === 1 ? "Hujan ☁️" : i === 2 ? "Kopi?" : "On set"}
                </span>
                <img
                  src={u.avatarUrl}
                  alt={u.username}
                  className="h-10 w-10 rounded-full border border-[var(--border-subtle)]"
                />
                <span className="max-w-[52px] truncate text-[10px] text-[var(--text-secondary)]">
                  {i === 0 ? "Anda" : u.displayName.split(" ")[0]}
                </span>
              </button>
            ))}
          </div>
        </div>

        {/* Filter Pills */}
        <div className="flex gap-1.5 px-4 py-2.5">
          <span className="rounded-lg bg-[var(--bg-selected)] px-2.5 py-1 text-[11px] font-bold text-[var(--accent-link)]">
            Inbox
          </span>
          <span className="rounded-lg bg-[var(--bg-elevated)] px-2.5 py-1 text-[11px] font-semibold text-[var(--text-muted)]">
            Umum
          </span>
          <span className="rounded-lg bg-[var(--bg-elevated)] px-2.5 py-1 text-[11px] font-semibold text-[var(--text-muted)]">
            Permintaan
          </span>
        </div>

        {/* Conversation List */}
        <div className="flex-1 space-y-1 overflow-y-auto px-2.5 pb-3">
          {filteredConvs.map((c) => {
            const active = c.peerId === selectedPeerId;
            return (
              <button
                key={c.peerId}
                onClick={() => {
                  setSelectedPeerId(c.peerId);
                  setMobileShowThread(true);
                  loadMessages(c.peerId);
                }}
                className={`flex w-full items-center gap-3 rounded-xl px-3 py-2.5 text-left transition ${
                  active
                    ? "bg-[var(--bg-selected)]"
                    : "hover:bg-[var(--bg-elevated)]"
                }`}
              >
                <img
                  src={c.peer.avatarUrl}
                  alt={c.peer.username}
                  className="h-10 w-10 shrink-0 rounded-full border border-[var(--border-subtle)]"
                />
                <div className="min-w-0 flex-1">
                  <div className="flex items-center justify-between">
                    <p className="truncate text-xs font-bold text-[var(--text-primary)]">
                      {c.peer.displayName}
                    </p>
                    <span className="text-[10px] text-[var(--text-muted)]">
                      {formatShortTime(c.lastAt)}
                    </span>
                  </div>
                  <div className="flex items-center justify-between gap-2">
                    <p className="truncate text-[11px] text-[var(--text-secondary)]">
                      {c.lastMessage}
                    </p>
                    {c.unreadCount > 0 && (
                      <span className="flex h-4 min-w-4 items-center justify-center rounded-full bg-[var(--accent-primary)] px-1 text-[10px] font-bold text-white">
                        {c.unreadCount}
                      </span>
                    )}
                  </div>
                </div>
              </button>
            );
          })}
        </div>
      </div>

      {/* Right Pane: Active Chat Thread (hidden on mobile when viewing inbox) */}
      <div className={`${mobileShowThread ? "flex" : "hidden lg:flex"} flex-col`}>
        {selectedPeer ? (
          <>
            <div className="flex items-center justify-between border-b border-[var(--border-subtle)] px-4 py-3.5 sm:px-5">
              <div className="flex items-center gap-2">
                <button
                  onClick={() => setMobileShowThread(false)}
                  className="rounded-lg p-1.5 text-[var(--text-primary)] hover:bg-[var(--bg-elevated)] lg:hidden"
                  aria-label="Kembali ke inbox"
                >
                  <ChevronLeft className="h-5 w-5" />
                </button>
                <button
                  onClick={() => onSelectProfile(selectedPeer._id)}
                  className="flex items-center gap-3 text-left"
                >
                <img
                  src={selectedPeer.avatarUrl}
                  alt={selectedPeer.username}
                  className="h-10 w-10 rounded-full border border-[var(--border-subtle)]"
                />
                <div>
                  <p className="text-sm font-bold text-[var(--text-primary)]">
                    {selectedPeer.displayName}
                  </p>
                  <p className="text-[11px] text-[var(--accent-primary)]">
                    Aktif sekarang · @{selectedPeer.username}
                  </p>
                </div>
                </button>
              </div>
              <div className="flex items-center gap-3 text-[var(--accent-link)]">
                <Phone className="h-4 w-4 cursor-pointer opacity-80 hover:opacity-100" />
                <Video className="h-4 w-4 cursor-pointer opacity-80 hover:opacity-100" />
                <Info className="h-4 w-4 cursor-pointer opacity-80 hover:opacity-100" />
              </div>
            </div>

            <div className="flex-1 space-y-3 overflow-y-auto p-5">
              {thread.length === 0 ? (
                <p className="py-12 text-center text-xs text-[var(--text-muted)]">
                  Mulai percakapan dengan @{selectedPeer.username}. Pesan disimpan ke MongoDB!
                </p>
              ) : (
                thread.map((msg) => {
                  const isMine = msg.senderId === activeUser?._id;
                  return (
                    <div
                      key={msg._id}
                      className={`flex items-end gap-2 ${
                        isMine ? "justify-end" : "justify-start"
                      }`}
                    >
                      {!isMine && (
                        <img
                          src={selectedPeer.avatarUrl}
                          alt={selectedPeer.username}
                          className="h-7 w-7 rounded-full border border-[var(--border-subtle)]"
                        />
                      )}
                      <div
                        className={`max-w-[75%] rounded-2xl px-3.5 py-2.5 text-xs leading-relaxed ${
                          isMine
                            ? "rounded-br-sm bg-[var(--bg-selected)] text-[var(--text-primary)]"
                            : "rounded-bl-sm bg-[var(--bg-elevated)] text-[var(--text-primary)]"
                        }`}
                      >
                        <p>{msg.text}</p>
                        <p className="mt-1 text-right text-[10px] text-[var(--text-muted)]">
                          {formatShortTime(msg.createdAt)}
                        </p>
                      </div>
                    </div>
                  );
                })
              )}
            </div>

            <form
              onSubmit={handleSend}
              className="flex items-center gap-2 border-t border-[var(--border-subtle)] px-4 py-3"
            >
              <input
                type="text"
                value={draft}
                onChange={(e) => setDraft(e.target.value)}
                placeholder="Tulis pesan..."
                className="flex-1 rounded-xl bg-[var(--bg-elevated)] px-4 py-2.5 text-xs text-[var(--text-primary)] outline-none placeholder:text-[var(--text-muted)] focus:ring-1 focus:ring-[var(--accent-primary)]"
              />
              <button
                type="submit"
                disabled={sending || !draft.trim()}
                className="inline-flex items-center gap-1.5 rounded-xl bg-[var(--accent-primary)] px-4 py-2.5 text-xs font-bold text-white transition hover:opacity-90 disabled:opacity-50"
              >
                <Send className="h-3.5 w-3.5" />
                Kirim
              </button>
            </form>
          </>
        ) : (
          <div className="flex flex-1 items-center justify-center p-8 text-sm text-[var(--text-muted)]">
            Pilih percakapan untuk mulai berkirim pesan.
          </div>
        )}
      </div>

      {/* New Chat Picker Modal */}
      {newChatOpen && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/45 p-4 backdrop-blur-xs">
          <div className="w-full max-w-sm rounded-2xl border border-[var(--border-subtle)] bg-[var(--bg-surface)] p-5 shadow-2xl">
            <div className="mb-3 flex items-center justify-between">
              <h3 className="text-sm font-bold text-[var(--text-primary)]">Pesan baru</h3>
              <button onClick={() => setNewChatOpen(false)}>
                <X className="h-4 w-4 text-[var(--text-muted)]" />
              </button>
            </div>
            <div className="max-h-72 space-y-1.5 overflow-y-auto">
              {users
                .filter((u) => u._id !== activeUser?._id)
                .map((u) => (
                  <button
                    key={u._id}
                    onClick={() => {
                      setSelectedPeerId(u._id);
                      setMobileShowThread(true);
                      setNewChatOpen(false);
                      loadMessages(u._id);
                    }}
                    className="flex w-full items-center gap-3 rounded-xl px-3 py-2 text-left hover:bg-[var(--bg-elevated)]"
                  >
                    <img src={u.avatarUrl} alt={u.username} className="h-8 w-8 rounded-full" />
                    <div>
                      <p className="text-xs font-bold text-[var(--text-primary)]">{u.displayName}</p>
                      <p className="text-[11px] text-[var(--text-muted)]">@{u.username}</p>
                    </div>
                  </button>
                ))}
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
