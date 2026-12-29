"use client";

import { useCallback, useEffect, useState } from "react";
import {
  Bookmark,
  Camera,
  CheckCircle2,
  ChevronLeft,
  ChevronRight,
  Film,
  Globe,
  Grid,
  MapPin,
  MessageSquare,
  Pencil,
  Plus,
  Tag,
  Trash2,
  UploadCloud,
  X,
} from "lucide-react";
import type { HighlightDoc, PostDoc, UserDoc } from "@/types/nafzone";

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
  onProfileUpdated: (updatedUser?: UserDoc) => void;
  onOpenComments: (post: PostDoc) => void;
}) {
  const [user, setUser] = useState<UserDoc | null>(null);
  const [posts, setPosts] = useState<PostDoc[]>([]);
  const [savedPosts, setSavedPosts] = useState<PostDoc[]>([]);
  const [followers, setFollowers] = useState<UserDoc[]>([]);
  const [following, setFollowing] = useState<UserDoc[]>([]);
  const [highlights, setHighlights] = useState<HighlightDoc[]>([]);
  const [viewingHighlight, setViewingHighlight] = useState<HighlightDoc | null>(null);
  const [hlSlideIdx, setHlSlideIdx] = useState(0);
  const [createHlOpen, setCreateHlOpen] = useState(false);
  const [hlTitle, setHlTitle] = useState("");
  const [hlCaption, setHlCaption] = useState("");
  const [hlMediaUrl, setHlMediaUrl] = useState("");
  const [hlFile, setHlFile] = useState<File | null>(null);
  const [hlSaving, setHlSaving] = useState(false);
  const [subTab, setSubTab] = useState<"unggahan" | "reels" | "tersimpan" | "ditandai">("unggahan");
  const [listModal, setListModal] = useState<"followers" | "following" | null>(null);
  const [editOpen, setEditOpen] = useState(false);

  const [editUsername, setEditUsername] = useState("");
  const [editName, setEditName] = useState("");
  const [editBio, setEditBio] = useState("");
  const [editLoc, setEditLoc] = useState("");
  const [editWebsite, setEditWebsite] = useState("");
  const [editAvatarUrl, setEditAvatarUrl] = useState("");
  const [avatarFile, setAvatarFile] = useState<File | null>(null);
  const [avatarPreview, setAvatarPreview] = useState<string>("");
  const [editError, setEditError] = useState("");
  const [saving, setSaving] = useState(false);

  const loadProfile = useCallback(async () => {
    if (!profileUserId) return;
    const [res, hlRes] = await Promise.all([
      fetch(`/api/users/${profileUserId}`),
      fetch(`/api/highlights?userId=${profileUserId}`),
    ]);
    if (!res.ok) return;
    const data = await res.json();
    const hlData = hlRes.ok ? await hlRes.json() : { highlights: [] };
    setUser(data.user);
    setPosts(data.posts || []);
    setSavedPosts(data.savedPosts || []);
    setFollowers(data.followers || []);
    setFollowing(data.following || []);
    setHighlights(hlData.highlights || []);
    setEditUsername(data.user.username || "");
    setEditName(data.user.displayName || "");
    setEditBio(data.user.bio || "");
    setEditLoc(data.user.location || "");
    setEditWebsite(data.user.website || "");
    setEditAvatarUrl("");
    setAvatarFile(null);
    setAvatarPreview(data.user.avatarUrl || "");
  }, [profileUserId]);

  const handleCreateHighlight = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!user || !hlTitle.trim()) return;
    setHlSaving(true);
    try {
      const fd = new FormData();
      fd.append("userId", user._id);
      fd.append("title", hlTitle.trim());
      fd.append("caption", hlCaption.trim() || hlTitle.trim());
      fd.append("location", user.location || "Nusantara");
      if (hlMediaUrl.trim()) fd.append("mediaUrl", hlMediaUrl.trim());
      if (hlFile) fd.append("file", hlFile);

      const res = await fetch("/api/highlights", { method: "POST", body: fd });
      if (res.ok) {
        setCreateHlOpen(false);
        setHlTitle("");
        setHlCaption("");
        setHlMediaUrl("");
        setHlFile(null);
        await loadProfile();
      }
    } finally {
      setHlSaving(false);
    }
  };

  const handleDeleteHighlight = async (hlId: string) => {
    const res = await fetch(`/api/highlights?id=${hlId}`, { method: "DELETE" });
    if (res.ok) {
      setViewingHighlight(null);
      await loadProfile();
    }
  };

  useEffect(() => {
    loadProfile();
  }, [loadProfile]);

  const handleAvatarChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0] || null;
    setAvatarFile(file);
    if (file) {
      setAvatarPreview(URL.createObjectURL(file));
    }
  };

  const handleSaveEdit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!user) return;
    setSaving(true);
    setEditError("");
    try {
      const formData = new FormData();
      formData.append("username", editUsername.trim());
      formData.append("displayName", editName.trim());
      formData.append("bio", editBio.trim());
      formData.append("location", editLoc.trim());
      formData.append("website", editWebsite.trim());
      if (editAvatarUrl.trim()) {
        formData.append("avatarUrl", editAvatarUrl.trim());
      }
      if (avatarFile) {
        formData.append("avatar", avatarFile);
      }

      const res = await fetch(`/api/users/${user._id}`, {
        method: "PATCH",
        body: formData,
      });
      const data = await res.json();
      if (!res.ok) {
        throw new Error(data.error || "Gagal memperbarui profil");
      }

      setEditOpen(false);
      await loadProfile();
      onProfileUpdated(data.user);
    } catch (err) {
      setEditError(err instanceof Error ? err.message : "Terjadi kesalahan");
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

  const isOwn = String(activeUser?._id) === String(user._id);
  const isFollowing = followingIds.includes(user._id);
  const shownPosts = subTab === "tersimpan" ? savedPosts : posts;

  return (
    <div className="rounded-2xl border border-[var(--border-subtle)] bg-[var(--bg-surface)] p-6 shadow-xs">
      {/* Header matching Figma G01 Profil sendiri */}
      <div className="flex flex-col items-start gap-6 sm:flex-row sm:items-center">
        <div className="relative rounded-full bg-gradient-to-tr from-[var(--accent-primary)] to-emerald-300 p-[3px]">
          <img
            src={user.avatarUrl}
            alt={user.username}
            className="h-24 w-24 rounded-full border-4 border-[var(--bg-surface)] bg-[var(--bg-elevated)] object-cover"
          />
          {isOwn && (
            <button
              onClick={() => setEditOpen(true)}
              title="Ubah foto profil"
              className="absolute right-0 bottom-0 flex h-8 w-8 items-center justify-center rounded-full border-2 border-[var(--bg-surface)] bg-[var(--accent-primary)] text-white shadow-sm transition hover:scale-105"
            >
              <Camera className="h-3.5 w-3.5" />
            </button>
          )}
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
            <button onClick={() => setListModal("followers")} className="hover:underline">
              <strong className="text-[var(--text-primary)]">{user.stats.followersCount}</strong>{" "}
              <span className="text-[var(--text-muted)]">pengikut</span>
            </button>
            <button onClick={() => setListModal("following")} className="hover:underline">
              <strong className="text-[var(--text-primary)]">{user.stats.followingCount}</strong>{" "}
              <span className="text-[var(--text-muted)]">mengikuti</span>
            </button>
          </div>

          <p className="mt-2.5 text-sm font-bold text-[var(--text-primary)]">
            {user.displayName}
          </p>
          <p className="mt-0.5 text-sm text-[var(--text-secondary)]">{user.bio}</p>
          <div className="mt-1.5 flex flex-wrap items-center gap-4 text-xs font-medium text-[var(--accent-link)]">
            <span className="flex items-center gap-1">
              <MapPin className="h-3.5 w-3.5" />
              {user.location}
            </span>
            {user.website && (
              <span className="flex items-center gap-1">
                <Globe className="h-3.5 w-3.5" />
                {user.website}
              </span>
            )}
          </div>

          <div className="mt-4 flex flex-wrap gap-2.5">
            {isOwn ? (
              <button
                onClick={() => {
                  setEditError("");
                  setEditOpen(true);
                }}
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

      {/* Interactive Story Highlights Row (Instagram-style) */}
      <div className="mt-6 flex gap-4 overflow-x-auto border-b border-[var(--border-subtle)] pb-5">
        {isOwn && (
          <button
            onClick={() => setCreateHlOpen(true)}
            className="flex shrink-0 flex-col items-center gap-1.5"
          >
            <div className="flex h-[60px] w-[60px] items-center justify-center rounded-full border-2 border-dashed border-[var(--border-subtle)] bg-[var(--bg-elevated)] text-[var(--text-secondary)] transition hover:border-[var(--accent-primary)] hover:text-[var(--accent-primary)]">
              <Plus className="h-6 w-6" />
            </div>
            <span className="text-[11px] font-medium text-[var(--text-secondary)]">Baru</span>
          </button>
        )}
        {highlights.map((h) => (
          <button
            key={h._id}
            onClick={() => {
              setViewingHighlight(h);
              setHlSlideIdx(0);
            }}
            className="flex shrink-0 flex-col items-center gap-1.5"
          >
            <div className="rounded-full border-2 border-[var(--accent-primary)] p-0.5 transition hover:scale-105">
              <img
                src={h.coverUrl}
                alt={h.title}
                className="h-14 w-14 rounded-full object-cover"
              />
            </div>
            <span className="max-w-[68px] truncate text-[11px] font-medium text-[var(--text-secondary)]">
              {h.title}
            </span>
          </button>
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

      {/* Highlight Viewer Modal */}
      {viewingHighlight && viewingHighlight.items.length > 0 && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/90 sm:p-4">
          <div className="relative h-[100dvh] w-full overflow-hidden bg-black sm:h-[84vh] sm:max-h-[740px] sm:w-auto sm:aspect-[9/16] sm:rounded-3xl">
            <img
              src={(viewingHighlight.items[hlSlideIdx] || viewingHighlight.items[0]).mediaUrl}
              alt={viewingHighlight.title}
              className="h-full w-full object-cover"
            />
            <div className="pointer-events-none absolute inset-0 bg-gradient-to-t from-black/80 via-transparent to-black/55" />

            <div className="absolute inset-x-3 top-3 z-20 flex gap-1.5">
              {viewingHighlight.items.map((it, i) => (
                <div key={it.id} className="h-1 flex-1 overflow-hidden rounded-full bg-white/30">
                  <div className={`h-full bg-teal-400 ${i <= hlSlideIdx ? "w-full" : "w-0"}`} />
                </div>
              ))}
            </div>

            <div className="absolute inset-x-4 top-7 z-20 flex items-center justify-between text-white">
              <div className="flex items-center gap-2.5">
                <img
                  src={viewingHighlight.coverUrl}
                  alt={viewingHighlight.title}
                  className="h-9 w-9 rounded-full border-2 border-teal-400 object-cover"
                />
                <div>
                  <p className="text-xs font-bold">{viewingHighlight.title}</p>
                  <p className="text-[10px] text-white/80">
                    @{user.username} · {(viewingHighlight.items[hlSlideIdx] || viewingHighlight.items[0]).location}
                  </p>
                </div>
              </div>
              <div className="flex items-center gap-1.5">
                {isOwn && (
                  <button
                    onClick={() => handleDeleteHighlight(viewingHighlight._id)}
                    className="rounded-full bg-red-500/75 p-1.5 hover:bg-red-500"
                    title="Hapus sorotan"
                  >
                    <Trash2 className="h-4 w-4" />
                  </button>
                )}
                <button
                  onClick={() => setViewingHighlight(null)}
                  className="rounded-full bg-black/45 p-1.5 hover:bg-black/75"
                >
                  <X className="h-4 w-4" />
                </button>
              </div>
            </div>

            {hlSlideIdx > 0 && (
              <button
                onClick={() => setHlSlideIdx((i) => Math.max(0, i - 1))}
                className="absolute top-1/2 left-2.5 z-20 -translate-y-1/2 rounded-full bg-black/45 p-2 text-white"
              >
                <ChevronLeft className="h-5 w-5" />
              </button>
            )}
            {hlSlideIdx < viewingHighlight.items.length - 1 && (
              <button
                onClick={() =>
                  setHlSlideIdx((i) => Math.min(viewingHighlight.items.length - 1, i + 1))
                }
                className="absolute top-1/2 right-2.5 z-20 -translate-y-1/2 rounded-full bg-black/45 p-2 text-white"
              >
                <ChevronRight className="h-5 w-5" />
              </button>
            )}

            <div className="absolute inset-x-4 bottom-6 z-20 rounded-2xl bg-black/50 p-3.5 text-white backdrop-blur-xs">
              <p className="text-xs leading-relaxed">
                {(viewingHighlight.items[hlSlideIdx] || viewingHighlight.items[0]).caption}
              </p>
            </div>
          </div>
        </div>
      )}

      {/* Create Highlight Modal */}
      {createHlOpen && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/60 p-4 backdrop-blur-xs">
          <div className="w-full max-w-md rounded-2xl border border-[var(--border-subtle)] bg-[var(--bg-surface)] p-6 shadow-2xl">
            <div className="mb-4 flex items-center justify-between">
              <div>
                <p className="text-[11px] font-bold tracking-widest text-[var(--accent-primary)] uppercase">
                  Sorotan Profil
                </p>
                <h3 className="text-lg font-extrabold text-[var(--text-primary)]">
                  Buat Sorotan Baru
                </h3>
              </div>
              <button onClick={() => setCreateHlOpen(false)}>
                <X className="h-5 w-5 text-[var(--text-muted)]" />
              </button>
            </div>
            <form onSubmit={handleCreateHighlight} className="space-y-3.5">
              <input
                type="text"
                required
                maxLength={20}
                value={hlTitle}
                onChange={(e) => setHlTitle(e.target.value)}
                placeholder="Nama sorotan (contoh: Liburan Bali)"
                className="w-full rounded-xl border border-[var(--border-subtle)] bg-[var(--bg-elevated)] px-3.5 py-2.5 text-sm text-[var(--text-primary)] outline-none"
              />
              <label className="flex cursor-pointer flex-col items-center justify-center rounded-xl border-2 border-dashed border-[var(--border-subtle)] bg-[var(--bg-elevated)] p-4 text-center hover:border-[var(--accent-primary)]">
                <UploadCloud className="mb-1 h-6 w-6 text-[var(--accent-primary)]" />
                <span className="text-xs font-semibold text-[var(--text-primary)]">
                  {hlFile ? hlFile.name : "Unggah foto sorotan (Railway Bucket)"}
                </span>
                <input
                  type="file"
                  accept="image/*"
                  onChange={(e) => setHlFile(e.target.files?.[0] || null)}
                  className="hidden"
                />
              </label>

              {posts.length > 0 && (
                <div>
                  <p className="mb-1.5 text-[11px] font-semibold text-[var(--text-muted)]">
                    Atau pilih dari unggahanmu:
                  </p>
                  <div className="flex gap-2 overflow-x-auto pb-1">
                    {posts.slice(0, 6).map((p) => (
                      <button
                        type="button"
                        key={p._id}
                        onClick={() => setHlMediaUrl(p.mediaUrl)}
                        className={`h-14 w-14 shrink-0 overflow-hidden rounded-lg border-2 ${
                          hlMediaUrl === p.mediaUrl
                            ? "border-[var(--accent-primary)]"
                            : "border-transparent"
                        }`}
                      >
                        <img src={p.mediaUrl} alt="" className="h-full w-full object-cover" />
                      </button>
                    ))}
                  </div>
                </div>
              )}

              <input
                type="text"
                value={hlCaption}
                onChange={(e) => setHlCaption(e.target.value)}
                placeholder="Cerita / keterangan sorotan (opsional)"
                className="w-full rounded-xl border border-[var(--border-subtle)] bg-[var(--bg-elevated)] px-3.5 py-2.5 text-sm text-[var(--text-primary)] outline-none"
              />

              <button
                type="submit"
                disabled={hlSaving || !hlTitle.trim()}
                className="w-full rounded-xl bg-[var(--accent-primary)] py-2.5 text-sm font-bold text-white disabled:opacity-60"
              >
                {hlSaving ? "Menyimpan..." : "Simpan Sorotan"}
              </button>
            </form>
          </div>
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
                  <img
                    src={u.avatarUrl}
                    alt={u.username}
                    className="h-9 w-9 rounded-full object-cover"
                  />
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

      {/* Edit Profile Modal (Figma H01 — Lengkap dengan Foto Profil, Username, Nama, Bio, Lokasi, Website) */}
      {editOpen && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/55 p-4 backdrop-blur-xs">
          <div className="max-h-[90vh] w-full max-w-md overflow-y-auto rounded-2xl border border-[var(--border-subtle)] bg-[var(--bg-surface)] p-6 shadow-2xl">
            <div className="mb-4 flex items-center justify-between">
              <div>
                <p className="text-[11px] font-bold tracking-widest text-[var(--accent-primary)] uppercase">
                  Pengaturan Akun
                </p>
                <h3 className="text-lg font-extrabold text-[var(--text-primary)]">Edit profil</h3>
              </div>
              <button onClick={() => setEditOpen(false)}>
                <X className="h-5 w-5 text-[var(--text-muted)]" />
              </button>
            </div>

            <form onSubmit={handleSaveEdit} className="space-y-3.5">
              {/* Foto Profil Upload */}
              <div className="flex items-center gap-4 rounded-xl bg-[var(--bg-elevated)] p-3.5">
                <img
                  src={editAvatarUrl.trim() || avatarPreview || user.avatarUrl}
                  alt="Preview foto profil"
                  className="h-16 w-16 shrink-0 rounded-full border-2 border-[var(--accent-primary)] object-cover"
                />
                <div className="flex-1">
                  <p className="text-xs font-bold text-[var(--text-primary)]">Foto Profil</p>
                  <p className="mt-0.5 text-[11px] text-[var(--text-muted)]">
                    JPG/PNG/WebP maks. 5 MB (tersimpan ke Railway Bucket)
                  </p>
                  <label className="mt-2 inline-flex cursor-pointer items-center gap-1.5 rounded-lg bg-[var(--bg-selected)] px-3 py-1.5 text-xs font-bold text-[var(--accent-link)] hover:opacity-90">
                    <Camera className="h-3.5 w-3.5" />
                    {avatarFile ? "Ganti file lain" : "Pilih foto dari perangkat"}
                    <input
                      type="file"
                      accept="image/*"
                      onChange={handleAvatarChange}
                      className="hidden"
                    />
                  </label>
                </div>
              </div>

              <div>
                <label className="mb-1 block text-xs font-semibold text-[var(--text-secondary)]">
                  Atau URL Foto Profil (opsional)
                </label>
                <input
                  type="url"
                  value={editAvatarUrl}
                  onChange={(e) => setEditAvatarUrl(e.target.value)}
                  placeholder="https://images.unsplash.com/..."
                  className="w-full rounded-xl border border-[var(--border-subtle)] bg-[var(--bg-elevated)] px-3 py-2 text-xs text-[var(--text-primary)] outline-none focus:border-[var(--accent-primary)]"
                />
              </div>

              <div className="grid grid-cols-2 gap-3">
                <div>
                  <label className="mb-1 block text-xs font-semibold text-[var(--text-secondary)]">
                    Nama Tampilan
                  </label>
                  <input
                    type="text"
                    required
                    value={editName}
                    onChange={(e) => setEditName(e.target.value)}
                    className="w-full rounded-xl border border-[var(--border-subtle)] bg-[var(--bg-elevated)] px-3 py-2 text-sm text-[var(--text-primary)] outline-none focus:border-[var(--accent-primary)]"
                  />
                </div>
                <div>
                  <label className="mb-1 block text-xs font-semibold text-[var(--text-secondary)]">
                    Nama Pengguna
                  </label>
                  <input
                    type="text"
                    required
                    value={editUsername}
                    onChange={(e) => setEditUsername(e.target.value)}
                    className="w-full rounded-xl border border-[var(--border-subtle)] bg-[var(--bg-elevated)] px-3 py-2 text-sm text-[var(--text-primary)] outline-none focus:border-[var(--accent-primary)]"
                  />
                </div>
              </div>

              <div>
                <label className="mb-1 block text-xs font-semibold text-[var(--text-secondary)]">
                  Bio
                </label>
                <textarea
                  rows={3}
                  value={editBio}
                  onChange={(e) => setEditBio(e.target.value)}
                  placeholder="Ceritakan singkat tentang dirimu..."
                  className="w-full rounded-xl border border-[var(--border-subtle)] bg-[var(--bg-elevated)] px-3 py-2 text-sm text-[var(--text-primary)] outline-none focus:border-[var(--accent-primary)]"
                />
              </div>

              <div className="grid grid-cols-2 gap-3">
                <div>
                  <label className="mb-1 block text-xs font-semibold text-[var(--text-secondary)]">
                    Kota / Lokasi
                  </label>
                  <input
                    type="text"
                    value={editLoc}
                    onChange={(e) => setEditLoc(e.target.value)}
                    className="w-full rounded-xl border border-[var(--border-subtle)] bg-[var(--bg-elevated)] px-3 py-2 text-sm text-[var(--text-primary)] outline-none focus:border-[var(--accent-primary)]"
                  />
                </div>
                <div>
                  <label className="mb-1 block text-xs font-semibold text-[var(--text-secondary)]">
                    Tautan / Website
                  </label>
                  <input
                    type="text"
                    value={editWebsite}
                    onChange={(e) => setEditWebsite(e.target.value)}
                    placeholder="nafzone.id/kamu"
                    className="w-full rounded-xl border border-[var(--border-subtle)] bg-[var(--bg-elevated)] px-3 py-2 text-sm text-[var(--text-primary)] outline-none focus:border-[var(--accent-primary)]"
                  />
                </div>
              </div>

              {editError && (
                <p className="rounded-xl bg-red-500/10 px-3 py-2 text-xs font-medium text-red-500">
                  {editError}
                </p>
              )}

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
                  className="rounded-xl bg-[var(--accent-primary)] px-5 py-2 text-xs font-bold text-white transition hover:opacity-90 disabled:opacity-60"
                >
                  {saving ? "Menyimpan..." : "Simpan perubahan"}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}
    </div>
  );
}
