"use client";

import { useCallback, useEffect, useState } from "react";
import {
  Bookmark,
  CheckCircle2,
  Film,
  Grid,
  MapPin,
  MessageSquare,
  Pencil,
  Tag,
  X,
} from "lucide-react";
import type { PostDoc, UserDoc } from "@/types/nafzone";

export function ProfileView({
  profileUserId,
  activeUser,
  followingIds,
  onToggleFollow,
  onMessageUser,
  onSelectProfile,
  onProfileUpdated,
  onOpenComments,
}: {
  profileUserId: string;
  activeUser: UserDoc | null;
  followingIds: string[];
  onToggleFollow: (user: UserDoc) => void;
  onMessageUser: (userId: string) => void;
  onSelectProfile: (userId: string) => void;
  onProfileUpdated: () => void;
  onOpenComments: (post: PostDoc) => void;
}) {
  const [user, setUser] = useState<UserDoc | null>(null);
  const [posts, setPosts] = useState<PostDoc[]>([]);
  const [savedPosts, setSavedPosts] = useState<PostDoc[]>([]);
  const [followers, setFollowers] = useState<UserDoc[]>([]);
  const [following, setFollowing] = useState<UserDoc[]>([]);
  const [subTab, setSubTab] = useState<"unggahan" | "reels" | "tersimpan" | "ditandai">("unggahan");
  const [listModal, setListModal] = useState<"followers" | "following" | null>(null);
  const [editOpen, setEditOpen] = useState(false);

  const [editName, setEditName] = useState("");
  const [editBio, setEditBio] = useState("");
  const [editLoc, setEditLoc] = useState("");
  const [saving, setSaving] = useState(false);

  const loadProfile = useCallback(async () => {
    if (!profileUserId) return;
    const res = await fetch(`/api/users/${profileUserId}`);
    if (!res.ok) return;
    const data = await res.json();
    setUser(data.user);
    setPosts(data.posts || []);
    setSavedPosts(data.savedPosts || []);
    setFollowers(data.followers || []);
    setFollowing(data.following || []);
    setEditName(data.user.displayName || "");
    setEditBio(data.user.bio || "");
    setEditLoc(data.user.location || "");
  }, [profileUserId]);

  useEffect(() => {
    loadProfile();
  }, [loadProfile]);

  const handleSaveEdit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!user) return;
    setSaving(true);
    try {
      const res = await fetch(`/api/users/${user._id}`, {
        method: "PATCH",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          displayName: editName,
          bio: editBio,
          location: editLoc,
        }),
      });
      if (res.ok) {
        setEditOpen(false);
        await loadProfile();
        onProfileUpdated();
      }
    } finally {
      setSaving(false);
    }
  };

  if (!user) {
    return (
      <div className="rounded-2xl border border-[var(--border-subtle)] bg-[var(--bg-surface)] p-8 text-center text-sm text-[var(--text-muted)]">
        Memuat profil...
      </div>
    );
  }

  const isOwn = activeUser?._id === user._id;
  const isFollowing = followingIds.includes(user._id);
  const shownPosts = subTab === "tersimpan" ? savedPosts : posts;

  return (
    <div className="rounded-2xl border border-[var(--border-subtle)] bg-[var(--bg-surface)] p-6 shadow-xs">
      {/* Header matching Figma G01 Profil sendiri */}
      <div className="flex flex-col items-start gap-6 sm:flex-row sm:items-center">
        <div className="rounded-full bg-gradient-to-tr from-[var(--accent-primary)] to-emerald-300 p-[3px]">
          <img
            src={user.avatarUrl}
            alt={user.username}
            className="h-24 w-24 rounded-full border-4 border-[var(--bg-surface)] bg-[var(--bg-elevated)]"
          />
        </div>

        <div className="flex-1">
          <div className="flex flex-wrap items-center gap-2">
            <h1 className="text-2xl font-extrabold text-[var(--text-primary)]">
              @{user.username}
            </h1>
            {user.isVerified && (
              <CheckCircle2 className="h-5 w-5 text-[var(--accent-primary)]" />
            )}
          </div>

          <div className="mt-2 flex flex-wrap gap-5 text-sm">
            <span>
              <strong className="text-[var(--text-primary)]">{user.stats.postsCount}</strong>{" "}
              <span className="text-[var(--text-muted)]">unggahan</span>
            </span>
            <button
              onClick={() => setListModal("followers")}
              className="hover:underline"
            >
              <strong className="text-[var(--text-primary)]">{user.stats.followersCount}</strong>{" "}
              <span className="text-[var(--text-muted)]">pengikut</span>
            </button>
            <button
              onClick={() => setListModal("following")}
              className="hover:underline"
            >
              <strong className="text-[var(--text-primary)]">{user.stats.followingCount}</strong>{" "}
              <span className="text-[var(--text-muted)]">mengikuti</span>
            </button>
          </div>

          <p className="mt-2.5 text-sm font-bold text-[var(--text-primary)]">
            {user.displayName}
          </p>
          <p className="mt-0.5 text-sm text-[var(--text-secondary)]">{user.bio}</p>
          <p className="mt-1 flex items-center gap-1 text-xs font-medium text-[var(--accent-link)]">
            <MapPin className="h-3.5 w-3.5" />
            {user.location}
          </p>

          <div className="mt-4 flex flex-wrap gap-2.5">
            {isOwn ? (
              <button
                onClick={() => setEditOpen(true)}
                className="inline-flex items-center gap-1.5 rounded-xl bg-[var(--accent-primary)] px-4 py-2 text-xs font-bold text-white hover:opacity-90"
              >
                <Pencil className="h-3.5 w-3.5" />
                Edit profil
              </button>
            ) : (
              <>
                <button
                  onClick={() => {
                    onToggleFollow(user);
                    setTimeout(loadProfile, 400);
                  }}
                  className={`rounded-xl px-4 py-2 text-xs font-bold transition ${
                    isFollowing
                      ? "border border-[var(--border-subtle)] bg-[var(--bg-elevated)] text-[var(--text-primary)]"
                      : "bg-[var(--accent-primary)] text-white"
                  }`}
                >
                  {isFollowing ? "Mengikuti" : "Ikuti"}
                </button>
                <button
                  onClick={() => onMessageUser(user._id)}
                  className="inline-flex items-center gap-1.5 rounded-xl border border-[var(--border-subtle)] bg-[var(--bg-elevated)] px-4 py-2 text-xs font-bold text-[var(--text-primary)] hover:border-[var(--accent-primary)]"
                >
                  <MessageSquare className="h-3.5 w-3.5" />
                  Kirim pesan
                </button>
              </>
            )}
          </div>
        </div>
      </div>

      {/* Highlights Row matching Figma */}
      <div className="mt-6 flex gap-4 overflow-x-auto border-b border-[var(--border-subtle)] pb-5">
        {[
          { title: "Kota Lama", img: "https://images.unsplash.com/photo-1513407030348-c983a97b98d8?w=200&q=70" },
          { title: "Kopi pagi", img: "https://images.unsplash.com/photo-1495474472287-4d71bcdd2085?w=200&q=70" },
          { title: "Nusantara", img: "https://images.unsplash.com/photo-1537996194471-e657df975ab4?w=200&q=70" },
          { title: "Pesisir", img: "https://images.unsplash.com/photo-1518548419970-58e3b4079ab2?w=200&q=70" },
        ].map((h) => (
          <div key={h.title} className="flex shrink-0 flex-col items-center gap-1.5">
            <div className="rounded-full border-2 border-[var(--accent-primary)] p-0.5">
              <img src={h.img} alt={h.title} className="h-14 w-14 rounded-full object-cover" />
            </div>
            <span className="text-[11px] font-medium text-[var(--text-secondary)]">
              {h.title}
            </span>
          </div>
        ))}
      </div>

      {/* Tabs */}
      <div className="mt-4 mb-5 flex flex-wrap gap-2">
        {[
          { id: "unggahan" as const, label: "Unggahan", icon: Grid },
          { id: "reels" as const, label: "Reels", icon: Film },
          { id: "tersimpan" as const, label: `Tersimpan (${savedPosts.length})`, icon: Bookmark },
          { id: "ditandai" as const, label: "Ditandai", icon: Tag },
        ].map((t) => {
          const Icon = t.icon;
          const active = subTab === t.id;
          return (
            <button
              key={t.id}
              onClick={() => setSubTab(t.id)}
              className={`inline-flex items-center gap-1.5 rounded-xl px-3.5 py-2 text-xs font-bold transition ${
                active
                  ? "bg-[var(--bg-selected)] text-[var(--accent-link)]"
                  : "text-[var(--text-muted)] hover:bg-[var(--bg-elevated)]"
              }`}
            >
              <Icon className="h-3.5 w-3.5" />
              {t.label}
            </button>
          );
        })}
      </div>

      {/* Grid */}
      {shownPosts.length === 0 ? (
        <p className="py-10 text-center text-xs text-[var(--text-muted)]">
          {subTab === "tersimpan"
            ? "Belum ada unggahan tersimpan. Klik ikon bookmark pada unggahan untuk menyimpannya!"
            : "Belum ada unggahan di tab ini."}
        </p>
      ) : (
        <div className="grid grid-cols-2 gap-3 sm:grid-cols-3">
          {shownPosts.map((p) => (
            <button
              key={p._id}
              onClick={() => onOpenComments(p)}
              className="group relative aspect-square overflow-hidden rounded-xl border border-[var(--border-subtle)] bg-[var(--bg-elevated)] text-left"
            >
              <img
                src={p.mediaUrl}
                alt={p.caption}
                className="h-full w-full object-cover transition group-hover:scale-105"
              />
              <div className="absolute inset-0 flex items-end bg-gradient-to-t from-black/75 via-transparent to-transparent p-2.5 opacity-90 transition group-hover:opacity-100">
                <p className="text-xs font-bold text-white">
                  ♥ {p.stats.likesCount} · 💬 {p.stats.commentsCount}
                </p>
              </div>
            </button>
          ))}
        </div>
      )}

      {/* Followers / Following Modal */}
      {listModal && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/50 p-4 backdrop-blur-xs">
          <div className="w-full max-w-sm rounded-2xl border border-[var(--border-subtle)] bg-[var(--bg-surface)] p-5 shadow-2xl">
            <div className="mb-3 flex items-center justify-between">
              <h3 className="text-sm font-bold text-[var(--text-primary)]">
                {listModal === "followers" ? "Pengikut" : "Mengikuti"}
              </h3>
              <button onClick={() => setListModal(null)}>
                <X className="h-4 w-4 text-[var(--text-muted)]" />
              </button>
            </div>
            <div className="max-h-72 space-y-2 overflow-y-auto">
              {(listModal === "followers" ? followers : following).map((u) => (
                <button
                  key={u._id}
                  onClick={() => {
                    setListModal(null);
                    onSelectProfile(u._id);
                  }}
                  className="flex w-full items-center gap-3 rounded-xl px-2.5 py-2 text-left hover:bg-[var(--bg-elevated)]"
                >
                  <img src={u.avatarUrl} alt={u.username} className="h-9 w-9 rounded-full" />
                  <div>
                    <p className="text-xs font-bold text-[var(--text-primary)]">@{u.username}</p>
                    <p className="text-[11px] text-[var(--text-muted)]">{u.displayName}</p>
                  </div>
                </button>
              ))}
            </div>
          </div>
        </div>
      )}

      {/* Edit Profile Modal (Figma H01) */}
      {editOpen && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/50 p-4 backdrop-blur-xs">
          <div className="w-full max-w-md rounded-2xl border border-[var(--border-subtle)] bg-[var(--bg-surface)] p-6 shadow-2xl">
            <div className="mb-4 flex items-center justify-between">
              <h3 className="text-base font-extrabold text-[var(--text-primary)]">Edit profil</h3>
              <button onClick={() => setEditOpen(false)}>
                <X className="h-5 w-5 text-[var(--text-muted)]" />
              </button>
            </div>
            <form onSubmit={handleSaveEdit} className="space-y-3.5">
              <div>
                <label className="mb-1 block text-xs font-semibold text-[var(--text-secondary)]">
                  Nama Tampilan
                </label>
                <input
                  type="text"
                  value={editName}
                  onChange={(e) => setEditName(e.target.value)}
                  className="w-full rounded-xl border border-[var(--border-subtle)] bg-[var(--bg-elevated)] px-3 py-2 text-sm text-[var(--text-primary)] outline-none"
                />
              </div>
              <div>
                <label className="mb-1 block text-xs font-semibold text-[var(--text-secondary)]">
                  Bio
                </label>
                <textarea
                  rows={3}
                  value={editBio}
                  onChange={(e) => setEditBio(e.target.value)}
                  className="w-full rounded-xl border border-[var(--border-subtle)] bg-[var(--bg-elevated)] px-3 py-2 text-sm text-[var(--text-primary)] outline-none"
                />
              </div>
              <div>
                <label className="mb-1 block text-xs font-semibold text-[var(--text-secondary)]">
                  Kota / Lokasi
                </label>
                <input
                  type="text"
                  value={editLoc}
                  onChange={(e) => setEditLoc(e.target.value)}
                  className="w-full rounded-xl border border-[var(--border-subtle)] bg-[var(--bg-elevated)] px-3 py-2 text-sm text-[var(--text-primary)] outline-none"
                />
              </div>
              <div className="flex justify-end gap-2 pt-2">
                <button
                  type="button"
                  onClick={() => setEditOpen(false)}
                  className="rounded-xl border border-[var(--border-subtle)] px-4 py-2 text-xs font-bold text-[var(--text-secondary)]"
                >
                  Batal
                </button>
                <button
                  type="submit"
                  disabled={saving}
                  className="rounded-xl bg-[var(--accent-primary)] px-5 py-2 text-xs font-bold text-white"
                >
                  {saving ? "Menyimpan..." : "Simpan"}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}
    </div>
  );
}
