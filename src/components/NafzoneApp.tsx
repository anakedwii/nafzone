"use client";

import { useCallback, useEffect, useMemo, useState } from "react";
import {
  Bell,
  Bookmark,
  CheckCheck,
  CheckCircle2,
  Compass,
  Database,
  Film,
  Heart,
  Home,
  LogOut,
  MapPin,
  MessageCircle,
  Moon,
  Plus,
  PlusSquare,
  Search,
  Send,
  Sparkles,
  Sun,
  User as UserIcon,
  X,
} from "lucide-react";
import { NafzoneLogo } from "./NafzoneLogo";
import { AuthScreen } from "./AuthScreen";
import { CreatePostModal } from "./CreatePostModal";
import { LabNoSQLView } from "./LabNoSQLView";
import { MessagesView } from "./MessagesView";
import { ReelsView } from "./ReelsView";
import { StoryModal } from "./StoryModal";
import { ProfileView } from "./ProfileView";
import { RegisterModal } from "./RegisterModal";
import type {
  FullCommentDoc,
  LabData,
  NotificationDoc,
  PostDoc,
  StoryDoc,
  UserDoc,
} from "@/types/nafzone";

type NavTab = "beranda" | "jelajahi" | "reels" | "pesan" | "notifikasi" | "profil" | "lab";

function timeAgo(iso: string): string {
  const diffMs = Date.now() - new Date(iso).getTime();
  const mins = Math.max(1, Math.floor(diffMs / 60000));
  if (mins < 60) return `${mins} mnt`;
  const hrs = Math.floor(mins / 60);
  if (hrs < 24) return `${hrs} jam`;
  const days = Math.floor(hrs / 24);
  return `${days} hari`;
}

export default function NafzoneApp() {
  const [tab, setTab] = useState<NavTab>("beranda");
  const [darkMode, setDarkMode] = useState(false);
  const [authChecking, setAuthChecking] = useState(true);
  const [sessionUser, setSessionUser] = useState<UserDoc | null>(null);
  const [users, setUsers] = useState<UserDoc[]>([]);
  const [activeUserId, setActiveUserId] = useState<string>("");
  const [viewingProfileId, setViewingProfileId] = useState<string>("");
  const [dmPeerId, setDmPeerId] = useState<string | null>(null);
  const [followingIds, setFollowingIds] = useState<string[]>([]);
  const [feedPosts, setFeedPosts] = useState<PostDoc[]>([]);
  const [explorePosts, setExplorePosts] = useState<PostDoc[]>([]);
  const [stories, setStories] = useState<StoryDoc[]>([]);
  const [notifications, setNotifications] = useState<NotificationDoc[]>([]);
  const [notifFilter, setNotifFilter] = useState<string>("all");
  const [labData, setLabData] = useState<LabData | null>(null);
  const [loading, setLoading] = useState(true);

  const [searchQuery, setSearchQuery] = useState("");
  const [selectedHashtag, setSelectedHashtag] = useState<string>("");
  const [createOpen, setCreateOpen] = useState(false);
  const [registerOpen, setRegisterOpen] = useState(false);
  const [showUserSwitcher, setShowUserSwitcher] = useState(false);

  // Story modal state (strictly separated per user!)
  const [viewingStories, setViewingStories] = useState<StoryDoc[]>([]);
  const [viewingIsOwnStory, setViewingIsOwnStory] = useState(false);
  const [createStoryOpen, setCreateStoryOpen] = useState(false);

  // Comment modal state
  const [commentModalPost, setCommentModalPost] = useState<PostDoc | null>(null);
  const [fullComments, setFullComments] = useState<FullCommentDoc[]>([]);
  const [inlineCommentMap, setInlineCommentMap] = useState<Record<string, string>>({});
  const [toast, setToast] = useState<string>("");

  const activeUser = useMemo(
    () => users.find((u) => u._id === activeUserId) || sessionUser || null,
    [users, activeUserId, sessionUser]
  );

  const savedIds = useMemo(
    () => (activeUser?.savedPostIds || []).map(String),
    [activeUser]
  );

  const unreadNotifCount = useMemo(
    () => notifications.filter((n) => !n.isRead).length,
    [notifications]
  );

  const notify = (msg: string) => {
    setToast(msg);
    setTimeout(() => setToast(""), 3500);
  };

  const loadAll = useCallback(
    async (overrideUserId?: string) => {
      try {
        const currentId = overrideUserId || activeUserId;
        const usersRes = await fetch(
          `/api/users${currentId ? `?activeUserId=${currentId}` : ""}`
        );
        const usersJson = await usersRes.json();
        const fetchedUsers: UserDoc[] = usersJson.users || [];
        setUsers(fetchedUsers);

        const resolvedId = currentId || fetchedUsers[0]?._id || "";
        if (!currentId && resolvedId) {
          setActiveUserId(resolvedId);
          setViewingProfileId(resolvedId);
          const followRes = await fetch(`/api/users?activeUserId=${resolvedId}`);
          const followJson = await followRes.json();
          setFollowingIds(followJson.followingIds || []);
        } else {
          setFollowingIds(usersJson.followingIds || []);
        }

        const [feedRes, exploreRes, notifRes, storiesRes, labRes] = await Promise.all([
          fetch(`/api/feed?mode=following&userId=${resolvedId}`),
          fetch(
            `/api/feed?mode=explore${selectedHashtag ? `&hashtag=${encodeURIComponent(selectedHashtag)}` : ""}${searchQuery ? `&q=${encodeURIComponent(searchQuery)}` : ""}`
          ),
          fetch(
            `/api/notifications?userId=${resolvedId}${notifFilter !== "all" ? `&type=${notifFilter}` : ""}`
          ),
          fetch("/api/stories"),
          fetch("/api/lab"),
        ]);

        const [feedJson, exploreJson, notifJson, storiesJson, labJson] = await Promise.all([
          feedRes.json(),
          exploreRes.json(),
          notifRes.json(),
          storiesRes.json(),
          labRes.json(),
        ]);

        setFeedPosts(feedJson.posts || []);
        setExplorePosts(exploreJson.posts || []);
        setNotifications(notifJson.notifications || []);
        setStories(storiesJson.stories || []);
        setLabData(labJson);
      } finally {
        setLoading(false);
      }
    },
    [activeUserId, selectedHashtag, searchQuery, notifFilter]
  );

  useEffect(() => {
    let active = true;
    fetch("/api/auth/me")
      .then((r) => r.json())
      .then((data) => {
        if (!active) return;
        if (data.authenticated && data.user) {
          setSessionUser(data.user);
          setActiveUserId(data.user._id);
          setViewingProfileId(data.user._id);
        }
      })
      .finally(() => {
        if (active) setAuthChecking(false);
      });
    return () => {
      active = false;
    };
  }, []);

  useEffect(() => {
    if (activeUserId) {
      loadAll(activeUserId);
    }
  }, [activeUserId, loadAll]);

  const handleLogout = async () => {
    await fetch("/api/auth/logout", { method: "POST" });
    setSessionUser(null);
    setActiveUserId("");
    setViewingProfileId("");
    setTab("beranda");
    notify("Kamu telah keluar dari nafzone.");
  };

  useEffect(() => {
    document.documentElement.classList.toggle("dark", darkMode);
  }, [darkMode]);

  const openProfile = (userId: string) => {
    setViewingProfileId(userId);
    setTab("profil");
  };

  const openDirectMessage = (peerId: string) => {
    setDmPeerId(peerId);
    setTab("pesan");
  };

  const handleToggleFollow = async (targetUser: UserDoc) => {
    if (!activeUser) return;
    const isFollowing = followingIds.includes(targetUser._id);
    const res = await fetch("/api/follow", {
      method: isFollowing ? "DELETE" : "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({
        followerId: activeUser._id,
        followingId: targetUser._id,
      }),
    });
    const data = await res.json();
    if (!res.ok) {
      notify(data.error || "Gagal memproses follow");
      return;
    }
    notify(
      isFollowing
        ? `Berhenti mengikuti @${targetUser.username} (ACID Transaction)`
        : `Mengikuti @${targetUser.username} via MongoDB ACID Transaction!`
    );
    await loadAll(activeUser._id);
  };

  const handleLikeOrShare = async (postId: string, action: "like" | "share") => {
    if (!activeUser) return;
    const res = await fetch(`/api/posts/${postId}/like`, {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ actorId: activeUser._id, action }),
    });
    if (res.ok) {
      await loadAll(activeUser._id);
      if (action === "share") notify("Unggahan dibagikan!");
    }
  };

  const handleBookmark = async (postId: string) => {
    if (!activeUser) return;
    const res = await fetch(`/api/posts/${postId}/bookmark`, {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ userId: activeUser._id }),
    });
    const data = await res.json();
    if (res.ok) {
      notify(data.saved ? "Disimpan ke koleksi Tersimpan!" : "Dihapus dari Tersimpan.");
      await loadAll(activeUser._id);
    }
  };

  const handleAddComment = async (postId: string, text: string) => {
    if (!activeUser || !text.trim()) return;
    const res = await fetch(`/api/posts/${postId}/comments`, {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ userId: activeUser._id, text }),
    });
    if (res.ok) {
      setInlineCommentMap((prev) => ({ ...prev, [postId]: "" }));
      notify("Komentar tersimpan & 3 recentComments diperbarui!");
      await loadAll(activeUser._id);
      if (commentModalPost && commentModalPost._id === postId) {
        const cmRes = await fetch(`/api/posts/${postId}/comments`);
        const cmJson = await cmRes.json();
        setFullComments(cmJson.comments || []);
      }
    }
  };

  const handleMarkNotificationsRead = async () => {
    if (!activeUser) return;
    await fetch("/api/notifications", {
      method: "PATCH",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ userId: activeUser._id }),
    });
    notify("Semua notifikasi ditandai sudah dibaca.");
    await loadAll(activeUser._id);
  };

  const openFullComments = async (post: PostDoc) => {
    setCommentModalPost(post);
    const res = await fetch(`/api/posts/${post._id}/comments`);
    const json = await res.json();
    setFullComments(json.comments || []);
  };

  const suggestedUsers = useMemo(
    () =>
      users
        .filter((u) => u._id !== activeUser?._id && !followingIds.includes(u._id))
        .slice(0, 4),
    [users, activeUser, followingIds]
  );

  // Pisahkan Story sendiri vs Story pengguna lain (dikelompokkan per author agar tidak tercampur)
  const myStories = useMemo(
    () =>
      stories.filter(
        (s) => activeUser && String(s.authorId) === String(activeUser._id)
      ),
    [stories, activeUser]
  );

  const otherStoryGroups = useMemo(() => {
    const map = new Map<
      string,
      {
        authorId: string;
        authorSnapshot: StoryDoc["authorSnapshot"];
        stories: StoryDoc[];
      }
    >();
    for (const s of stories) {
      if (activeUser && String(s.authorId) === String(activeUser._id)) continue;
      const key = String(s.authorId);
      const existing = map.get(key);
      if (existing) {
        existing.stories.push(s);
      } else {
        map.set(key, {
          authorId: key,
          authorSnapshot: s.authorSnapshot,
          stories: [s],
        });
      }
    }
    return Array.from(map.values());
  }, [stories, activeUser]);

  const showRightSidebar = tab === "beranda" || tab === "jelajahi" || tab === "notifikasi";

  const renderPostCard = (post: PostDoc) => {
    const isSaved = savedIds.includes(post._id);
    return (
      <article
        key={post._id}
        className="overflow-hidden rounded-2xl border border-[var(--border-subtle)] bg-[var(--bg-surface)] shadow-xs"
      >
        <div className="flex items-center justify-between px-4 py-3.5">
          <button
            onClick={() => openProfile(post.authorId)}
            className="flex items-center gap-3 text-left"
          >
            <img
              src={post.authorSnapshot.avatarUrl}
              alt={post.authorSnapshot.username}
              className="h-10 w-10 rounded-full border border-[var(--border-subtle)] bg-[var(--bg-elevated)]"
            />
            <div>
              <div className="flex items-center gap-1.5">
                <span className="text-sm font-bold text-[var(--text-primary)] hover:underline">
                  {post.authorSnapshot.username}
                </span>
                {post.authorSnapshot.isVerified && (
                  <CheckCircle2 className="h-3.5 w-3.5 text-[var(--accent-primary)]" />
                )}
                <span className="text-xs text-[var(--text-muted)]">
                  · {timeAgo(post.createdAt)}
                </span>
              </div>
              <div className="flex items-center gap-1 text-xs text-[var(--text-muted)]">
                <MapPin className="h-3 w-3 text-[var(--accent-primary)]" />
                <span>{post.location.name}</span>
              </div>
            </div>
          </button>
          {post.hashtags.some((h) => h === "#spam" || h === "#judol") && (
            <span className="rounded-full bg-red-500/10 px-2.5 py-1 text-[11px] font-semibold text-red-500">
              Terdeteksi Spam
            </span>
          )}
        </div>

        <div className="relative aspect-[4/3] w-full bg-[var(--bg-elevated)]">
          <img
            src={post.mediaUrl}
            alt={post.caption}
            className="h-full w-full object-cover"
            loading="lazy"
          />
        </div>

        <div className="px-4 py-3.5">
          <div className="mb-2.5 flex items-center justify-between">
            <div className="flex items-center gap-4">
              <button
                onClick={() => handleLikeOrShare(post._id, "like")}
                className="flex items-center gap-1.5 text-[var(--text-primary)] transition hover:text-rose-500"
                aria-label="Suka"
              >
                <Heart className="h-5 w-5" />
              </button>
              <button
                onClick={() => openFullComments(post)}
                className="flex items-center gap-1.5 text-[var(--text-primary)] transition hover:text-[var(--accent-primary)]"
                aria-label="Komentar"
              >
                <MessageCircle className="h-5 w-5" />
              </button>
              <button
                onClick={() => handleLikeOrShare(post._id, "share")}
                className="flex items-center gap-1.5 text-[var(--text-primary)] transition hover:text-[var(--accent-primary)]"
                aria-label="Bagikan"
              >
                <Send className="h-5 w-5" />
              </button>
            </div>
            <button
              onClick={() => handleBookmark(post._id)}
              aria-label="Simpan"
              className="transition hover:scale-110"
            >
              <Bookmark
                className={`h-5 w-5 ${
                  isSaved
                    ? "fill-[var(--accent-primary)] text-[var(--accent-primary)]"
                    : "text-[var(--text-muted)]"
                }`}
              />
            </button>
          </div>

          <p className="text-sm font-bold text-[var(--text-primary)]">
            {post.stats.likesCount.toLocaleString("id-ID")} suka
            <span className="ml-2 text-xs font-normal text-[var(--text-muted)]">
              · {post.stats.sharesCount} dibagikan
            </span>
          </p>

          <p className="mt-1 text-sm leading-relaxed text-[var(--text-secondary)]">
            <button
              onClick={() => openProfile(post.authorId)}
              className="mr-1.5 font-bold text-[var(--text-primary)] hover:underline"
            >
              {post.authorSnapshot.username}
            </button>
            {post.caption}
          </p>

          <div className="mt-2 flex flex-wrap gap-1.5">
            {post.hashtags.map((tag) => (
              <button
                key={tag}
                onClick={() => {
                  setSelectedHashtag(tag);
                  setTab("jelajahi");
                }}
                className="rounded-full bg-[var(--bg-selected)] px-2.5 py-0.5 text-xs font-medium text-[var(--accent-link)] transition hover:opacity-80"
              >
                {tag}
              </button>
            ))}
          </div>

          <div className="mt-3 border-t border-[var(--border-subtle)] pt-3">
            <div className="mb-1.5 flex items-center justify-between">
              <button
                onClick={() => openFullComments(post)}
                className="text-xs font-medium text-[var(--text-muted)] hover:text-[var(--accent-link)]"
              >
                Lihat semua {post.stats.commentsCount} komentar
              </button>
              <span className="rounded bg-[var(--bg-elevated)] px-1.5 py-0.5 font-mono text-[10px] text-[var(--text-muted)]">
                embedded: {post.recentComments.length}/3
              </span>
            </div>

            <div className="space-y-1.5">
              {post.recentComments.slice(0, 3).map((cm) => (
                <p key={cm.commentId} className="text-xs text-[var(--text-secondary)]">
                  <button
                    onClick={() => openProfile(cm.userId)}
                    className="mr-1.5 font-semibold text-[var(--text-primary)] hover:underline"
                  >
                    {cm.username}
                  </button>
                  {cm.text}
                </p>
              ))}
            </div>

            <form
              onSubmit={(e) => {
                e.preventDefault();
                handleAddComment(post._id, inlineCommentMap[post._id] || "");
              }}
              className="mt-3 flex items-center gap-2"
            >
              <input
                type="text"
                value={inlineCommentMap[post._id] || ""}
                onChange={(e) =>
                  setInlineCommentMap((prev) => ({ ...prev, [post._id]: e.target.value }))
                }
                placeholder="Tambahkan komentar..."
                className="w-full rounded-xl bg-[var(--bg-elevated)] px-3 py-2 text-xs text-[var(--text-primary)] outline-none placeholder:text-[var(--text-muted)] focus:ring-1 focus:ring-[var(--accent-primary)]"
              />
              <button
                type="submit"
                className="rounded-xl px-3 py-2 text-xs font-bold text-[var(--accent-link)] hover:bg-[var(--bg-selected)]"
              >
                Kirim
              </button>
            </form>
          </div>
        </div>
      </article>
    );
  };

  if (authChecking) {
    return (
      <div className="flex min-h-screen items-center justify-center bg-[var(--bg-canvas)]">
        <div className="flex items-center gap-3 text-sm font-semibold text-[var(--text-muted)]">
          <NafzoneLogo className="h-7 w-7 animate-pulse text-[var(--accent-primary)]" />
          <span>Memuat nafzone...</span>
        </div>
      </div>
    );
  }

  if (!sessionUser) {
    return (
      <AuthScreen
        onAuthenticated={(user) => {
          setSessionUser(user);
          setActiveUserId(user._id);
          setViewingProfileId(user._id);
          setLoading(true);
          loadAll(user._id);
        }}
      />
    );
  }

  return (
    <div className="min-h-screen bg-[var(--bg-canvas)] text-[var(--text-primary)]">
      {toast && (
        <div className="fixed right-4 bottom-20 z-50 rounded-xl bg-[var(--text-primary)] px-4 py-3 text-xs font-semibold text-[var(--bg-surface)] shadow-xl md:bottom-5">
          {toast}
        </div>
      )}

      {/* Mobile Sticky Top Header (Instagram-style responsive header) */}
      <header className="sticky top-0 z-30 flex items-center justify-between border-b border-[var(--border-subtle)] bg-[var(--bg-surface)]/95 px-4 py-3 backdrop-blur-md md:hidden">
        <button onClick={() => setTab("beranda")} className="flex items-center gap-2">
          <NafzoneLogo className="h-6 w-6 text-[var(--text-primary)]" />
          <span className="text-lg font-extrabold tracking-tight text-[var(--text-primary)]">
            nafzone
          </span>
        </button>

        <div className="flex items-center gap-1.5">
          <button
            onClick={() => setCreateOpen(true)}
            className="rounded-xl p-2 text-[var(--text-primary)] hover:bg-[var(--bg-elevated)]"
            aria-label="Buat unggahan"
          >
            <PlusSquare className="h-5 w-5" />
          </button>
          <button
            onClick={() => setTab("notifikasi")}
            className="relative rounded-xl p-2 text-[var(--text-primary)] hover:bg-[var(--bg-elevated)]"
            aria-label="Notifikasi"
          >
            <Bell className="h-5 w-5" />
            {unreadNotifCount > 0 && (
              <span className="absolute top-1.5 right-1.5 h-2 w-2 rounded-full bg-[var(--accent-primary)]" />
            )}
          </button>
          <button
            onClick={() => setTab("lab")}
            className={`rounded-xl p-2 ${
              tab === "lab"
                ? "bg-[var(--bg-selected)] text-[var(--accent-link)]"
                : "text-[var(--text-primary)] hover:bg-[var(--bg-elevated)]"
            }`}
            aria-label="Lab NoSQL"
          >
            <Database className="h-5 w-5" />
          </button>
          <button
            onClick={() => setDarkMode((d) => !d)}
            className="rounded-xl p-2 text-[var(--text-primary)] hover:bg-[var(--bg-elevated)]"
            aria-label="Ganti tema"
          >
            {darkMode ? <Sun className="h-5 w-5" /> : <Moon className="h-5 w-5" />}
          </button>
          <button
            onClick={handleLogout}
            className="rounded-xl p-2 text-red-500 hover:bg-red-500/10"
            aria-label="Keluar"
          >
            <LogOut className="h-5 w-5" />
          </button>
        </div>
      </header>

      <div className="mx-auto flex max-w-[1440px]">
        {/* Left Navigation Sidebar matching Figma */}
        <aside className="sticky top-0 hidden h-screen w-60 shrink-0 flex-col justify-between border-r border-[var(--border-subtle)] bg-[var(--bg-surface)] px-4 py-6 md:flex">
          <div>
            <button
              onClick={() => setTab("beranda")}
              className="mb-7 flex items-center gap-2.5 px-2"
            >
              <NafzoneLogo className="h-7 w-7 text-[var(--text-primary)]" />
              <span className="text-xl font-extrabold tracking-tight text-[var(--text-primary)]">
                nafzone
              </span>
            </button>

            <nav className="space-y-1">
              {[
                { id: "beranda" as NavTab, label: "Beranda", icon: Home },
                { id: "jelajahi" as NavTab, label: "Jelajahi", icon: Compass },
                { id: "reels" as NavTab, label: "Reels", icon: Film },
                { id: "pesan" as NavTab, label: "Pesan", icon: Send },
                {
                  id: "notifikasi" as NavTab,
                  label: "Notifikasi",
                  icon: Bell,
                  badge: unreadNotifCount,
                },
                { id: "profil" as NavTab, label: "Profil", icon: UserIcon },
                { id: "lab" as NavTab, label: "Lab NoSQL", icon: Database },
              ].map((item) => {
                const Icon = item.icon;
                const active = tab === item.id;
                return (
                  <button
                    key={item.id}
                    onClick={() => {
                      if (item.id === "profil" && activeUser) {
                        setViewingProfileId(activeUser._id);
                      }
                      setTab(item.id);
                    }}
                    className={`flex w-full items-center justify-between rounded-xl px-3.5 py-2.5 text-sm font-semibold transition ${
                      active
                        ? "bg-[var(--bg-selected)] text-[var(--accent-link)]"
                        : "text-[var(--text-secondary)] hover:bg-[var(--bg-elevated)] hover:text-[var(--text-primary)]"
                    }`}
                  >
                    <span className="flex items-center gap-3.5">
                      <Icon className="h-5 w-5" />
                      <span>{item.label}</span>
                    </span>
                    {item.badge ? (
                      <span className="rounded-full bg-[var(--accent-primary)] px-2 py-0.5 text-[10px] font-bold text-white">
                        {item.badge}
                      </span>
                    ) : null}
                  </button>
                );
              })}

              <button
                onClick={() => setCreateOpen(true)}
                className="flex w-full items-center gap-3.5 rounded-xl px-3.5 py-2.5 text-sm font-semibold text-[var(--text-secondary)] transition hover:bg-[var(--bg-elevated)] hover:text-[var(--text-primary)]"
              >
                <PlusSquare className="h-5 w-5" />
                <span>Buat</span>
              </button>
            </nav>
          </div>

          <div className="space-y-1.5 border-t border-[var(--border-subtle)] pt-4">
            {activeUser && (
              <button
                onClick={() => openProfile(activeUser._id)}
                className="flex w-full items-center gap-3 rounded-xl px-2 py-2 text-left hover:bg-[var(--bg-elevated)]"
              >
                <img
                  src={activeUser.avatarUrl}
                  alt={activeUser.username}
                  className="h-9 w-9 rounded-full border border-[var(--border-subtle)]"
                />
                <div className="min-w-0">
                  <p className="truncate text-xs font-bold text-[var(--text-primary)]">
                    {activeUser.displayName}
                  </p>
                  <p className="truncate text-[11px] text-[var(--text-muted)]">
                    @{activeUser.username}
                  </p>
                </div>
              </button>
            )}

            <button
              onClick={handleLogout}
              className="flex w-full items-center gap-3 rounded-xl px-3 py-2 text-xs font-semibold text-red-500 hover:bg-red-500/10"
            >
              <LogOut className="h-4 w-4" />
              <span>Keluar</span>
            </button>

            <button
              onClick={() => setDarkMode((d) => !d)}
              className="flex w-full items-center gap-3 rounded-xl px-3 py-2 text-xs font-semibold text-[var(--text-secondary)] hover:bg-[var(--bg-elevated)]"
            >
              {darkMode ? <Sun className="h-4 w-4" /> : <Moon className="h-4 w-4" />}
              <span>{darkMode ? "Mode Terang" : "Mode Gelap"}</span>
            </button>
          </div>
        </aside>

        {/* Main Content Column */}
        <main
          className={`mx-auto w-full flex-1 px-4 py-6 pb-24 md:px-8 md:py-8 ${
            tab === "pesan"
              ? "max-w-[1040px]"
              : tab === "profil" || tab === "lab"
              ? "max-w-[860px]"
              : "max-w-[680px]"
          }`}
        >
          {loading ? (
            <div className="space-y-4">
              <div className="h-24 animate-pulse rounded-2xl bg-[var(--bg-surface)]" />
              <div className="h-96 animate-pulse rounded-2xl bg-[var(--bg-surface)]" />
            </div>
          ) : tab === "beranda" ? (
            <div className="space-y-6">
              <div className="flex flex-wrap items-center justify-between gap-4">
                <div>
                  <p className="text-[11px] font-bold tracking-widest text-[var(--accent-primary)] uppercase">
                    Ruang Untuk Berbagi
                  </p>
                  <h1 className="text-3xl font-extrabold tracking-tight text-[var(--text-primary)]">
                    Beranda
                  </h1>
                  <p className="mt-0.5 text-sm text-[var(--text-muted)]">
                    Momen kecil dari orang yang kamu ikuti (10 terbaru via Aggregation Pipeline).
                  </p>
                </div>
                <button
                  onClick={() => setCreateOpen(true)}
                  className="rounded-xl bg-[var(--accent-primary)] px-4 py-2.5 text-sm font-semibold text-white shadow-xs transition hover:opacity-90"
                >
                  Buat unggahan
                </button>
              </div>

              {/* Interactive Story Bar (Strictly separated: Story kamu vs Other users) */}
              <section className="rounded-2xl border border-[var(--border-subtle)] bg-[var(--bg-surface)] p-4">
                <div className="mb-3 flex items-center justify-between">
                  <p className="text-xs font-bold text-[var(--text-primary)]">Story</p>
                  <button
                    onClick={() => setCreateStoryOpen(true)}
                    className="text-[11px] font-bold text-[var(--accent-link)] hover:underline"
                  >
                    + Buat Story
                  </button>
                </div>
                <div className="flex gap-4 overflow-x-auto pb-1">
                  {/* Story Kamu */}
                  <div className="relative flex shrink-0 flex-col items-center gap-1.5">
                    <button
                      onClick={() => {
                        if (myStories.length > 0) {
                          setViewingStories(myStories);
                          setViewingIsOwnStory(true);
                        } else {
                          setCreateStoryOpen(true);
                        }
                      }}
                      className="relative"
                    >
                      <div
                        className={`rounded-full p-[2.5px] transition hover:scale-105 ${
                          myStories.length > 0
                            ? "bg-gradient-to-tr from-[var(--accent-primary)] to-emerald-300"
                            : "border-2 border-dashed border-[var(--accent-primary)]"
                        }`}
                      >
                        <img
                          src={activeUser?.avatarUrl || ""}
                          alt="Story kamu"
                          className="h-14 w-14 rounded-full border-2 border-[var(--bg-surface)] bg-[var(--bg-elevated)] object-cover"
                        />
                      </div>
                    </button>
                    <button
                      onClick={() => setCreateStoryOpen(true)}
                      title="Tambah Story baru"
                      className="absolute top-10 right-0 flex h-5 w-5 items-center justify-center rounded-full border-2 border-[var(--bg-surface)] bg-[var(--accent-primary)] text-white"
                    >
                      <Plus className="h-3 w-3" />
                    </button>
                    <span className="max-w-[64px] truncate text-[11px] font-medium text-[var(--text-secondary)]">
                      Story kamu
                    </span>
                  </div>

                  {/* Story Pengguna Lain (dikelompokkan per pengguna) */}
                  {otherStoryGroups.slice(0, 10).map((group) => (
                    <button
                      key={group.authorId}
                      onClick={() => {
                        setViewingStories(group.stories);
                        setViewingIsOwnStory(false);
                      }}
                      className="flex shrink-0 flex-col items-center gap-1.5"
                    >
                      <div className="rounded-full bg-gradient-to-tr from-[var(--accent-primary)] to-emerald-300 p-[2.5px] transition hover:scale-105">
                        <img
                          src={group.authorSnapshot.avatarUrl}
                          alt={group.authorSnapshot.username}
                          className="h-14 w-14 rounded-full border-2 border-[var(--bg-surface)] bg-[var(--bg-elevated)] object-cover"
                        />
                      </div>
                      <span className="max-w-[64px] truncate text-[11px] font-medium text-[var(--text-secondary)]">
                        {group.authorSnapshot.username}
                      </span>
                    </button>
                  ))}
                </div>
              </section>

              <section className="space-y-5">
                {feedPosts.length === 0 ? (
                  <div className="rounded-2xl border border-[var(--border-subtle)] bg-[var(--bg-surface)] p-8 text-center text-sm text-[var(--text-muted)]">
                    Belum ada unggahan dari akun yang kamu ikuti. Ikuti kreator di panel kanan!
                  </div>
                ) : (
                  feedPosts.map(renderPostCard)
                )}
              </section>
            </div>
          ) : tab === "jelajahi" ? (
            <div className="space-y-5">
              <div>
                <p className="text-[11px] font-bold tracking-widest text-[var(--accent-primary)] uppercase">
                  Temukan Komunitas
                </p>
                <h1 className="text-2xl font-extrabold text-[var(--text-primary)]">
                  Cari &amp; Jelajahi
                </h1>
              </div>

              <div className="flex items-center gap-2 rounded-2xl border border-[var(--border-subtle)] bg-[var(--bg-surface)] px-4 py-3">
                <Search className="h-4 w-4 text-[var(--text-muted)]" />
                <input
                  type="text"
                  value={searchQuery}
                  onChange={(e) => setSearchQuery(e.target.value)}
                  placeholder="Cari caption, kreator, kota, atau #tagar..."
                  className="w-full bg-transparent text-sm text-[var(--text-primary)] outline-none placeholder:text-[var(--text-muted)]"
                />
                {(searchQuery || selectedHashtag) && (
                  <button
                    onClick={() => {
                      setSearchQuery("");
                      setSelectedHashtag("");
                    }}
                    className="text-xs font-semibold text-[var(--accent-link)]"
                  >
                    Reset
                  </button>
                )}
              </div>

              {labData && (
                <div className="flex flex-wrap gap-2">
                  {labData.pipelines.trendingHashtags.map((t) => (
                    <button
                      key={t.hashtag}
                      onClick={() =>
                        setSelectedHashtag(selectedHashtag === t.hashtag ? "" : t.hashtag)
                      }
                      className={`rounded-full px-3 py-1.5 text-xs font-semibold transition ${
                        selectedHashtag === t.hashtag
                          ? "bg-[var(--accent-primary)] text-white"
                          : "border border-[var(--border-subtle)] bg-[var(--bg-surface)] text-[var(--accent-link)]"
                      }`}
                    >
                      {t.hashtag} ({t.postCount})
                    </button>
                  ))}
                </div>
              )}

              <div className="space-y-5">{explorePosts.map(renderPostCard)}</div>
            </div>
          ) : tab === "reels" ? (
            <ReelsView
              activeUser={activeUser}
              users={users}
              followingIds={followingIds}
              onToggleFollow={handleToggleFollow}
              onSelectProfile={openProfile}
              onNotify={notify}
            />
          ) : tab === "pesan" ? (
            <MessagesView
              activeUser={activeUser}
              users={users}
              initialPeerId={dmPeerId}
              onSelectProfile={openProfile}
            />
          ) : tab === "notifikasi" ? (
            <div className="space-y-4">
              <div className="flex flex-wrap items-center justify-between gap-2">
                <div>
                  <p className="text-[11px] font-bold tracking-widest text-[var(--accent-primary)] uppercase">
                    Aktivitas · TTL Index 30 Hari
                  </p>
                  <h1 className="text-2xl font-extrabold text-[var(--text-primary)]">
                    Notifikasi
                  </h1>
                </div>
                <button
                  onClick={handleMarkNotificationsRead}
                  className="inline-flex items-center gap-1.5 rounded-xl bg-[var(--bg-selected)] px-3 py-2 text-xs font-bold text-[var(--accent-link)] hover:opacity-90"
                >
                  <CheckCheck className="h-4 w-4" />
                  Tandai semua dibaca
                </button>
              </div>

              <div className="flex flex-wrap gap-2">
                {[
                  { id: "all", label: "Semua" },
                  { id: "like", label: "Suka" },
                  { id: "comment", label: "Komentar" },
                  { id: "follow", label: "Pengikut" },
                  { id: "share", label: "Bagikan" },
                ].map((f) => (
                  <button
                    key={f.id}
                    onClick={() => setNotifFilter(f.id)}
                    className={`rounded-xl px-3 py-1.5 text-xs font-bold transition ${
                      notifFilter === f.id
                        ? "bg-[var(--accent-primary)] text-white"
                        : "border border-[var(--border-subtle)] bg-[var(--bg-surface)] text-[var(--text-secondary)]"
                    }`}
                  >
                    {f.label}
                  </button>
                ))}
              </div>

              <div className="divide-y divide-[var(--border-subtle)] overflow-hidden rounded-2xl border border-[var(--border-subtle)] bg-[var(--bg-surface)]">
                {notifications.length === 0 ? (
                  <p className="p-6 text-center text-sm text-[var(--text-muted)]">
                    Belum ada notifikasi pada filter ini.
                  </p>
                ) : (
                  notifications.map((n) => (
                    <button
                      key={n._id}
                      onClick={() => openProfile(n.actorId)}
                      className={`flex w-full items-center gap-3.5 px-4 py-3.5 text-left hover:bg-[var(--bg-elevated)] ${
                        !n.isRead ? "bg-[var(--bg-selected)]/35" : ""
                      }`}
                    >
                      <img
                        src={n.actorSnapshot.avatarUrl}
                        alt={n.actorSnapshot.username}
                        className="h-10 w-10 rounded-full border border-[var(--border-subtle)]"
                      />
                      <div className="min-w-0 flex-1">
                        <p className="text-sm text-[var(--text-primary)]">{n.message}</p>
                        <p className="text-xs text-[var(--text-muted)]">
                          {timeAgo(n.createdAt)} · tipe: {n.type}
                        </p>
                      </div>
                      {!n.isRead && (
                        <span className="h-2.5 w-2.5 rounded-full bg-[var(--accent-primary)]" />
                      )}
                    </button>
                  ))
                )}
              </div>
            </div>
          ) : tab === "profil" ? (
            <ProfileView
              profileUserId={viewingProfileId || activeUser?._id || ""}
              activeUser={activeUser}
              followingIds={followingIds}
              onToggleFollow={handleToggleFollow}
              onMessageUser={openDirectMessage}
              onSelectProfile={openProfile}
              onProfileUpdated={(updatedUser) => {
                if (updatedUser && String(updatedUser._id) === String(activeUser?._id)) {
                  setSessionUser(updatedUser);
                }
                notify("Profil berhasil diperbarui!");
                loadAll(activeUser?._id);
              }}
              onOpenComments={openFullComments}
            />
          ) : (
            <LabNoSQLView
              labData={labData}
              activeUser={activeUser}
              users={users}
              onRefresh={() => loadAll(activeUser?._id)}
            />
          )}
        </main>

        {/* Right Sidebar (Beranda, Jelajahi, Notifikasi) */}
        {showRightSidebar && (
          <aside className="sticky top-0 hidden h-screen w-[320px] shrink-0 space-y-5 overflow-y-auto px-5 py-8 xl:block">
            {activeUser && (
              <div className="rounded-2xl border border-[var(--border-subtle)] bg-[var(--bg-surface)] p-4">
                <div className="flex items-center justify-between gap-3">
                  <button
                    onClick={() => openProfile(activeUser._id)}
                    className="flex items-center gap-3 text-left"
                  >
                    <img
                      src={activeUser.avatarUrl}
                      alt={activeUser.username}
                      className="h-11 w-11 rounded-full border border-[var(--border-subtle)]"
                    />
                    <div>
                      <p className="text-sm font-bold text-[var(--text-primary)]">
                        {activeUser.username}
                      </p>
                      <p className="text-xs text-[var(--text-muted)]">
                        {activeUser.displayName}
                      </p>
                    </div>
                  </button>
                  <div className="flex items-center gap-2">
                    <button
                      onClick={() => setShowUserSwitcher((s) => !s)}
                      className="text-xs font-bold text-[var(--text-primary)] hover:text-[var(--accent-link)]"
                    >
                      Ganti
                    </button>
                    <button
                      onClick={handleLogout}
                      className="text-xs font-bold text-red-500 hover:underline"
                    >
                      Keluar
                    </button>
                  </div>
                </div>

                {showUserSwitcher && (
                  <div className="mt-3 max-h-52 space-y-1 overflow-y-auto border-t border-[var(--border-subtle)] pt-3">
                    {users.map((u) => (
                      <button
                        key={u._id}
                        onClick={() => {
                          setActiveUserId(u._id);
                          setViewingProfileId(u._id);
                          setShowUserSwitcher(false);
                          loadAll(u._id);
                        }}
                        className={`flex w-full items-center gap-2 rounded-lg px-2 py-1.5 text-left text-xs ${
                          u._id === activeUser._id
                            ? "bg-[var(--bg-selected)] font-bold text-[var(--accent-link)]"
                            : "hover:bg-[var(--bg-elevated)]"
                        }`}
                      >
                        <img src={u.avatarUrl} alt={u.username} className="h-6 w-6 rounded-full" />
                        <span>@{u.username}</span>
                      </button>
                    ))}
                  </div>
                )}
              </div>
            )}

            <div className="rounded-2xl border border-[var(--border-subtle)] bg-[var(--bg-surface)] p-4">
              <div className="mb-3 flex items-center justify-between">
                <h2 className="text-sm font-bold text-[var(--text-primary)]">Saran untukmu</h2>
                <button
                  onClick={() => setTab("jelajahi")}
                  className="text-xs font-semibold text-[var(--accent-link)] hover:underline"
                >
                  Lihat semua
                </button>
              </div>
              <div className="space-y-3">
                {suggestedUsers.map((u) => (
                  <div key={u._id} className="flex items-center justify-between gap-2">
                    <button
                      onClick={() => openProfile(u._id)}
                      className="flex min-w-0 items-center gap-2.5 text-left"
                    >
                      <img
                        src={u.avatarUrl}
                        alt={u.username}
                        className="h-9 w-9 shrink-0 rounded-full border border-[var(--border-subtle)]"
                      />
                      <div className="min-w-0">
                        <p className="truncate text-xs font-bold text-[var(--text-primary)] hover:underline">
                          {u.username}
                        </p>
                        <p className="truncate text-[11px] text-[var(--text-muted)]">
                          {u.location} · {u.stats.followersCount} pengikut
                        </p>
                      </div>
                    </button>
                    <button
                      onClick={() => handleToggleFollow(u)}
                      className="shrink-0 rounded-lg px-2.5 py-1 text-xs font-bold text-[var(--text-primary)] hover:bg-[var(--bg-selected)] hover:text-[var(--accent-link)]"
                    >
                      Ikuti
                    </button>
                  </div>
                ))}
              </div>
            </div>

            <div className="rounded-2xl bg-[var(--bg-selected)] p-5">
              <div className="mb-1 flex items-center gap-1.5 text-[11px] font-bold tracking-wider text-[var(--accent-link)] uppercase">
                <Sparkles className="h-3.5 w-3.5" />
                Temukan Komunitas
              </div>
              <h3 className="text-base font-extrabold text-[var(--text-primary)]">
                Ruang baru, cerita baru.
              </h3>
              <p className="mt-1 text-xs leading-relaxed text-[var(--text-secondary)]">
                Tagar paling trending dalam 24 jam terakhir dari kreator Nusantara:
              </p>
              <div className="mt-3 flex flex-wrap gap-1.5">
                {labData?.pipelines.trendingHashtags.map((t) => (
                  <button
                    key={t.hashtag}
                    onClick={() => {
                      setSelectedHashtag(t.hashtag);
                      setTab("jelajahi");
                    }}
                    className="rounded-full bg-[var(--bg-surface)] px-2.5 py-1 text-[11px] font-semibold text-[var(--accent-link)] shadow-2xs"
                  >
                    {t.hashtag} · {t.postCount}
                  </button>
                ))}
              </div>
              <button
                onClick={() => setTab("jelajahi")}
                className="mt-4 inline-block text-xs font-bold text-[var(--text-primary)] hover:underline"
              >
                Jelajahi →
              </button>
            </div>

            <footer className="px-2 text-[11px] leading-relaxed text-[var(--text-muted)]">
              <p>Tentang · Bantuan · Privasi · Ketentuan</p>
              <p className="mt-1">© 2026 nafzone · Dibuat untuk berbagi</p>
            </footer>
          </aside>
        )}
      </div>

      {/* Mobile Bottom Nav */}
      <nav className="fixed inset-x-0 bottom-0 z-40 flex items-center justify-around border-t border-[var(--border-subtle)] bg-[var(--bg-surface)] py-2.5 md:hidden">
        {[
          { id: "beranda" as NavTab, icon: Home, label: "Beranda" },
          { id: "jelajahi" as NavTab, icon: Compass, label: "Jelajahi" },
          { id: "reels" as NavTab, icon: Film, label: "Reels" },
          { id: "pesan" as NavTab, icon: Send, label: "Pesan" },
          { id: "profil" as NavTab, icon: UserIcon, label: "Profil" },
        ].map((item) => {
          const Icon = item.icon;
          return (
            <button
              key={item.id}
              onClick={() => {
                if (item.id === "profil" && activeUser) setViewingProfileId(activeUser._id);
                setTab(item.id);
              }}
              className={`flex flex-col items-center gap-0.5 text-[10px] font-semibold ${
                tab === item.id ? "text-[var(--accent-primary)]" : "text-[var(--text-muted)]"
              }`}
            >
              <Icon className="h-5 w-5" />
              <span>{item.label}</span>
            </button>
          );
        })}
      </nav>

      {/* Modals */}
      <CreatePostModal
        open={createOpen}
        onClose={() => setCreateOpen(false)}
        activeUser={activeUser}
        onCreated={() => {
          notify("Unggahan baru berhasil dipublikasikan!");
          loadAll(activeUser?._id);
        }}
      />

      <RegisterModal
        open={registerOpen}
        onClose={() => setRegisterOpen(false)}
        onRegistered={(newUser) => {
          setActiveUserId(newUser._id);
          setViewingProfileId(newUser._id);
          notify(`Selamat datang di nafzone, @${newUser.username}!`);
          loadAll(newUser._id);
        }}
      />

      <StoryModal
        viewingStories={viewingStories}
        isOwnStory={viewingIsOwnStory}
        createMode={createStoryOpen}
        activeUser={activeUser}
        onClose={() => {
          setViewingStories([]);
          setViewingIsOwnStory(false);
          setCreateStoryOpen(false);
        }}
        onOpenCreate={() => {
          setViewingStories([]);
          setCreateStoryOpen(true);
        }}
        onChanged={() => {
          notify("Story diperbarui!");
          loadAll(activeUser?._id);
        }}
      />

      {commentModalPost && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/50 p-4 backdrop-blur-xs">
          <div className="flex max-h-[80vh] w-full max-w-lg flex-col rounded-2xl border border-[var(--border-subtle)] bg-[var(--bg-surface)] shadow-2xl">
            <div className="flex items-center justify-between border-b border-[var(--border-subtle)] px-5 py-4">
              <div>
                <h3 className="text-sm font-bold text-[var(--text-primary)]">
                  Semua Komentar ({fullComments.length})
                </h3>
                <p className="text-[11px] text-[var(--text-muted)]">
                  Diambil dari collection <code className="font-mono">comments</code> (referencing)
                </p>
              </div>
              <button
                onClick={() => setCommentModalPost(null)}
                className="rounded-full p-1.5 text-[var(--text-muted)] hover:bg-[var(--bg-elevated)]"
              >
                <X className="h-5 w-5" />
              </button>
            </div>
            <div className="flex-1 space-y-3 overflow-y-auto p-5">
              {fullComments.map((cm) => (
                <div key={cm._id} className="flex gap-3">
                  <img
                    src={cm.authorSnapshot.avatarUrl}
                    alt={cm.authorSnapshot.username}
                    className="h-8 w-8 shrink-0 rounded-full border border-[var(--border-subtle)]"
                  />
                  <div className="rounded-xl bg-[var(--bg-elevated)] px-3 py-2 text-xs">
                    <p className="font-bold text-[var(--text-primary)]">
                      {cm.authorSnapshot.username}{" "}
                      <span className="font-normal text-[var(--text-muted)]">
                        · {timeAgo(cm.createdAt)}
                      </span>
                    </p>
                    <p className="mt-0.5 text-[var(--text-secondary)]">{cm.text}</p>
                  </div>
                </div>
              ))}
            </div>
            <form
              onSubmit={(e) => {
                e.preventDefault();
                handleAddComment(
                  commentModalPost._id,
                  inlineCommentMap[commentModalPost._id] || ""
                );
              }}
              className="flex gap-2 border-t border-[var(--border-subtle)] p-4"
            >
              <input
                type="text"
                value={inlineCommentMap[commentModalPost._id] || ""}
                onChange={(e) =>
                  setInlineCommentMap((prev) => ({
                    ...prev,
                    [commentModalPost._id]: e.target.value,
                  }))
                }
                placeholder="Tulis komentar..."
                className="w-full rounded-xl bg-[var(--bg-elevated)] px-3 py-2 text-xs text-[var(--text-primary)] outline-none"
              />
              <button
                type="submit"
                className="rounded-xl bg-[var(--accent-primary)] px-4 py-2 text-xs font-bold text-white"
              >
                Kirim
              </button>
            </form>
          </div>
        </div>
      )}
    </div>
  );
}
