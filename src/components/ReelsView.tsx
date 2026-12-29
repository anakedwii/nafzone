"use client";

import { useCallback, useEffect, useRef, useState } from "react";
import {
  CheckCircle2,
  Film,
  Heart,
  MapPin,
  MessageCircle,
  Music2,
  Pause,
  Play,
  Plus,
  Send,
  UploadCloud,
  Volume2,
  VolumeX,
  X,
} from "lucide-react";
import type { ReelDoc, UserDoc } from "@/types/nafzone";

function ReelCard({
  reel,
  muted,
  onToggleMute,
  isFollowing,
  isOwn,
  onFollow,
  onLike,
  onShare,
  onOpenComments,
  onSelectProfile,
}: {
  reel: ReelDoc;
  muted: boolean;
  onToggleMute: () => void;
  isFollowing: boolean;
  isOwn: boolean;
  onFollow: () => void;
  onLike: () => void;
  onShare: () => void;
  onOpenComments: () => void;
  onSelectProfile: () => void;
}) {
  const videoRef = useRef<HTMLVideoElement | null>(null);
  const [playing, setPlaying] = useState(true);
  const [likedFlash, setLikedFlash] = useState(false);

  // Auto-play/pause saat discroll seperti Instagram Reels
  useEffect(() => {
    const vid = videoRef.current;
    if (!vid) return;
    const observer = new IntersectionObserver(
      (entries) => {
        for (const entry of entries) {
          if (entry.isIntersecting) {
            vid.play().then(() => setPlaying(true)).catch(() => setPlaying(false));
          } else {
            vid.pause();
            setPlaying(false);
          }
        }
      },
      { threshold: 0.65 }
    );
    observer.observe(vid);
    return () => observer.disconnect();
  }, []);

  const togglePlay = () => {
    const vid = videoRef.current;
    if (!vid) return;
    if (vid.paused) {
      vid.play().then(() => setPlaying(true)).catch(() => {});
    } else {
      vid.pause();
      setPlaying(false);
    }
  };

  const handleDoubleTap = () => {
    onLike();
    setLikedFlash(true);
    setTimeout(() => setLikedFlash(false), 700);
  };

  return (
    <div className="relative h-[calc(100dvh-148px)] min-h-[520px] w-full snap-start overflow-hidden rounded-3xl border border-[var(--border-subtle)] bg-black shadow-xl sm:h-[78vh] sm:max-h-[760px]">
      <video
        ref={videoRef}
        src={reel.videoUrl}
        poster={reel.posterUrl}
        autoPlay
        preload="auto"
        loop
        playsInline
        muted={muted}
        onPlay={() => setPlaying(true)}
        onPause={() => setPlaying(false)}
        onClick={togglePlay}
        onDoubleClick={handleDoubleTap}
        className="h-full w-full cursor-pointer object-cover"
      />

      <div className="pointer-events-none absolute inset-0 bg-gradient-to-t from-black/85 via-black/10 to-black/35" />

      {/* Double tap heart */}
      {likedFlash && (
        <div className="pointer-events-none absolute inset-0 flex items-center justify-center">
          <Heart className="h-24 w-24 animate-ping fill-rose-500 text-rose-500" />
        </div>
      )}

      {/* Paused overlay icon */}
      {!playing && (
        <button
          onClick={togglePlay}
          className="absolute inset-0 m-auto flex h-16 w-16 items-center justify-center rounded-full bg-black/55 text-white backdrop-blur-xs"
          aria-label="Putar video"
        >
          <Play className="ml-1 h-7 w-7 fill-white" />
        </button>
      )}

      {/* Top controls */}
      <div className="absolute inset-x-4 top-4 flex items-center justify-between text-white">
        <span className="inline-flex items-center gap-1.5 rounded-full bg-black/45 px-3 py-1 text-[11px] font-bold backdrop-blur-xs">
          <Film className="h-3.5 w-3.5 text-teal-300" /> Reels
        </span>
        <div className="flex items-center gap-2">
          <button
            onClick={togglePlay}
            className="rounded-full bg-black/45 p-2 backdrop-blur-xs hover:bg-black/70"
            aria-label={playing ? "Jeda" : "Putar"}
          >
            {playing ? <Pause className="h-4 w-4" /> : <Play className="h-4 w-4" />}
          </button>
          <button
            onClick={onToggleMute}
            className="rounded-full bg-black/45 p-2 backdrop-blur-xs hover:bg-black/70"
            aria-label={muted ? "Aktifkan suara" : "Matikan suara"}
          >
            {muted ? <VolumeX className="h-4 w-4" /> : <Volume2 className="h-4 w-4" />}
          </button>
        </div>
      </div>

      {/* Right action rail (Instagram style) */}
      <div className="absolute right-3.5 bottom-20 flex flex-col items-center gap-4 text-white">
        <button onClick={onLike} className="flex flex-col items-center gap-1">
          <span className="rounded-full bg-black/45 p-2.5 backdrop-blur-xs transition hover:scale-110 hover:bg-rose-500/80">
            <Heart className="h-5 w-5" />
          </span>
          <span className="text-[11px] font-bold">{reel.stats.likesCount}</span>
        </button>
        <button onClick={onOpenComments} className="flex flex-col items-center gap-1">
          <span className="rounded-full bg-black/45 p-2.5 backdrop-blur-xs transition hover:scale-110 hover:bg-[var(--accent-primary)]">
            <MessageCircle className="h-5 w-5" />
          </span>
          <span className="text-[11px] font-bold">{reel.stats.commentsCount}</span>
        </button>
        <button onClick={onShare} className="flex flex-col items-center gap-1">
          <span className="rounded-full bg-black/45 p-2.5 backdrop-blur-xs transition hover:scale-110 hover:bg-[var(--accent-primary)]">
            <Send className="h-5 w-5" />
          </span>
          <span className="text-[11px] font-bold">{reel.stats.sharesCount}</span>
        </button>
      </div>

      {/* Bottom author, caption & audio track */}
      <div className="absolute inset-x-4 bottom-4 pr-14 text-white">
        <div className="mb-2 flex items-center gap-2.5">
          <button onClick={onSelectProfile} className="flex items-center gap-2 text-left">
            <img
              src={reel.authorSnapshot.avatarUrl}
              alt={reel.authorSnapshot.username}
              className="h-9 w-9 rounded-full border-2 border-teal-400 object-cover"
            />
            <div>
              <div className="flex items-center gap-1">
                <span className="text-sm font-bold hover:underline">
                  @{reel.authorSnapshot.username}
                </span>
                {reel.authorSnapshot.isVerified && (
                  <CheckCircle2 className="h-3.5 w-3.5 text-teal-300" />
                )}
              </div>
              <p className="flex items-center gap-1 text-[10px] text-white/80">
                <MapPin className="h-2.5 w-2.5 text-teal-300" />
                {reel.location}
              </p>
            </div>
          </button>

          {!isOwn && (
            <button
              onClick={onFollow}
              className={`ml-1 rounded-lg border px-2.5 py-1 text-[11px] font-bold transition ${
                isFollowing
                  ? "border-white/40 bg-black/40 text-white"
                  : "border-teal-400 bg-teal-500/80 text-white"
              }`}
            >
              {isFollowing ? "Mengikuti" : "Ikuti"}
            </button>
          )}
        </div>

        <p className="line-clamp-2 text-xs leading-relaxed text-white/95">{reel.caption}</p>

        <div className="mt-2 inline-flex items-center gap-1.5 rounded-full bg-black/45 px-2.5 py-1 text-[10px] text-white/90 backdrop-blur-xs">
          <Music2 className="h-3 w-3 text-teal-300" />
          <span className="max-w-[220px] truncate">{reel.audioName}</span>
        </div>
      </div>
    </div>
  );
}

export function ReelsView({
  activeUser,
  users,
  followingIds,
  onToggleFollow,
  onSelectProfile,
  onNotify,
}: {
  activeUser: UserDoc | null;
  users: UserDoc[];
  followingIds: string[];
  onToggleFollow: (user: UserDoc) => void;
  onSelectProfile: (userId: string) => void;
  onNotify: (msg: string) => void;
}) {
  const [reels, setReels] = useState<ReelDoc[]>([]);
  const [loading, setLoading] = useState(true);
  const [muted, setMuted] = useState(true);
  const [uploadOpen, setUploadOpen] = useState(false);
  const [commentReel, setCommentReel] = useState<ReelDoc | null>(null);
  const [commentText, setCommentText] = useState("");

  // Upload state
  const [caption, setCaption] = useState("");
  const [location, setLocation] = useState(activeUser?.location || "Bandung");
  const [audioName, setAudioName] = useState("Suara Asli");
  const [videoUrl, setVideoUrl] = useState("");
  const [videoFile, setVideoFile] = useState<File | null>(null);
  const [uploading, setUploading] = useState(false);
  const [uploadError, setUploadError] = useState("");

  const loadReels = useCallback(async () => {
    try {
      const res = await fetch("/api/reels");
      const data = await res.json();
      setReels(data.reels || []);
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    loadReels();
  }, [loadReels]);

  const interact = async (reelId: string, action: "like" | "share" | "comment", text?: string) => {
    const res = await fetch("/api/reels", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ reelId, action, userId: activeUser?._id, text }),
    });
    if (res.ok) {
      const data = await res.json();
      setReels((prev) => prev.map((r) => (r._id === reelId ? data.reel : r)));
      if (commentReel && commentReel._id === reelId) {
        setCommentReel(data.reel);
      }
      if (action === "share") onNotify("Tautan Reel disalin & dibagikan!");
    }
  };

  const handleUploadReel = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!activeUser || !caption.trim()) return;
    setUploading(true);
    setUploadError("");
    try {
      const fd = new FormData();
      fd.append("authorId", activeUser._id);
      fd.append("caption", caption.trim());
      fd.append("location", location.trim());
      fd.append("audioName", audioName.trim());
      if (videoUrl.trim()) fd.append("videoUrl", videoUrl.trim());
      if (videoFile) fd.append("file", videoFile);

      const res = await fetch("/api/reels", { method: "POST", body: fd });
      const data = await res.json();
      if (!res.ok) throw new Error(data.error || "Gagal mengunggah Reel");

      setCaption("");
      setVideoUrl("");
      setVideoFile(null);
      setUploadOpen(false);
      onNotify("Reel video baru berhasil dipublikasikan!");
      await loadReels();
    } catch (err) {
      setUploadError(err instanceof Error ? err.message : "Terjadi kesalahan");
    } finally {
      setUploading(false);
    }
  };

  return (
    <div className="space-y-4">
      <div className="flex items-center justify-between gap-3">
        <div>
          <p className="text-[11px] font-bold tracking-widest text-[var(--accent-primary)] uppercase">
            Video Singkat · Auto-Play
          </p>
          <h1 className="text-2xl font-extrabold text-[var(--text-primary)]">Reels</h1>
        </div>
        <button
          onClick={() => setUploadOpen(true)}
          className="inline-flex items-center gap-1.5 rounded-xl bg-[var(--accent-primary)] px-3.5 py-2 text-xs font-bold text-white shadow-xs hover:opacity-90"
        >
          <Plus className="h-4 w-4" />
          Buat Reel
        </button>
      </div>

      {loading ? (
        <div className="mx-auto h-[70vh] max-w-[420px] animate-pulse rounded-3xl bg-[var(--bg-surface)]" />
      ) : (
        <div className="mx-auto flex max-w-[430px] snap-y snap-mandatory flex-col gap-5 overflow-y-auto pb-8">
          {reels.map((reel) => {
            const targetUser = users.find((u) => u._id === reel.authorId);
            return (
              <ReelCard
                key={reel._id}
                reel={reel}
                muted={muted}
                onToggleMute={() => setMuted((m) => !m)}
                isFollowing={followingIds.includes(reel.authorId)}
                isOwn={String(activeUser?._id) === String(reel.authorId)}
                onFollow={() => {
                  if (targetUser) onToggleFollow(targetUser);
                }}
                onLike={() => interact(reel._id, "like")}
                onShare={() => interact(reel._id, "share")}
                onOpenComments={() => setCommentReel(reel)}
                onSelectProfile={() => onSelectProfile(reel.authorId)}
              />
            );
          })}
        </div>
      )}

      {/* Upload Reel Modal */}
      {uploadOpen && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/65 p-4 backdrop-blur-xs">
          <div className="w-full max-w-md rounded-2xl border border-[var(--border-subtle)] bg-[var(--bg-surface)] p-6 shadow-2xl">
            <div className="mb-4 flex items-center justify-between">
              <div>
                <p className="text-[11px] font-bold tracking-widest text-[var(--accent-primary)] uppercase">
                  Railway Bucket Video
                </p>
                <h2 className="text-lg font-extrabold text-[var(--text-primary)]">
                  Unggah Reel Video
                </h2>
              </div>
              <button onClick={() => setUploadOpen(false)}>
                <X className="h-5 w-5 text-[var(--text-muted)]" />
              </button>
            </div>
            <form onSubmit={handleUploadReel} className="space-y-3.5">
              <label className="flex cursor-pointer flex-col items-center justify-center rounded-xl border-2 border-dashed border-[var(--border-subtle)] bg-[var(--bg-elevated)] p-5 text-center hover:border-[var(--accent-primary)]">
                <UploadCloud className="mb-1.5 h-7 w-7 text-[var(--accent-primary)]" />
                <span className="text-xs font-semibold text-[var(--text-primary)]">
                  {videoFile ? videoFile.name : "Pilih file video (.mp4 / .webm, maks 25 MB)"}
                </span>
                <input
                  type="file"
                  accept="video/mp4,video/webm,video/quicktime"
                  onChange={(e) => setVideoFile(e.target.files?.[0] || null)}
                  className="hidden"
                />
              </label>

              <input
                type="url"
                value={videoUrl}
                onChange={(e) => setVideoUrl(e.target.value)}
                placeholder="Atau URL video .mp4 (opsional)"
                className="w-full rounded-xl border border-[var(--border-subtle)] bg-[var(--bg-elevated)] px-3.5 py-2 text-xs text-[var(--text-primary)] outline-none"
              />
              <textarea
                rows={2}
                required
                value={caption}
                onChange={(e) => setCaption(e.target.value)}
                placeholder="Tulis caption & #tagar untuk Reel ini..."
                className="w-full rounded-xl border border-[var(--border-subtle)] bg-[var(--bg-elevated)] px-3.5 py-2 text-sm text-[var(--text-primary)] outline-none"
              />
              <div className="grid grid-cols-2 gap-2.5">
                <input
                  type="text"
                  value={location}
                  onChange={(e) => setLocation(e.target.value)}
                  placeholder="Lokasi"
                  className="w-full rounded-xl border border-[var(--border-subtle)] bg-[var(--bg-elevated)] px-3 py-2 text-xs text-[var(--text-primary)] outline-none"
                />
                <input
                  type="text"
                  value={audioName}
                  onChange={(e) => setAudioName(e.target.value)}
                  placeholder="Nama audio"
                  className="w-full rounded-xl border border-[var(--border-subtle)] bg-[var(--bg-elevated)] px-3 py-2 text-xs text-[var(--text-primary)] outline-none"
                />
              </div>

              {uploadError && (
                <p className="rounded-lg bg-red-500/10 px-3 py-2 text-xs text-red-500">
                  {uploadError}
                </p>
              )}

              <button
                type="submit"
                disabled={uploading || !caption.trim()}
                className="w-full rounded-xl bg-[var(--accent-primary)] py-2.5 text-sm font-bold text-white disabled:opacity-60"
              >
                {uploading ? "Mengunggah video..." : "Publikasikan Reel"}
              </button>
            </form>
          </div>
        </div>
      )}

      {/* Reel Comments Modal */}
      {commentReel && (
        <div className="fixed inset-0 z-50 flex items-end justify-center bg-black/55 sm:items-center sm:p-4">
          <div className="flex max-h-[75vh] w-full max-w-md flex-col rounded-t-3xl border border-[var(--border-subtle)] bg-[var(--bg-surface)] shadow-2xl sm:rounded-2xl">
            <div className="flex items-center justify-between border-b border-[var(--border-subtle)] px-5 py-3.5">
              <h3 className="text-sm font-bold text-[var(--text-primary)]">
                Komentar Reel ({commentReel.stats.commentsCount})
              </h3>
              <button onClick={() => setCommentReel(null)}>
                <X className="h-5 w-5 text-[var(--text-muted)]" />
              </button>
            </div>
            <div className="flex-1 space-y-3 overflow-y-auto p-4">
              {commentReel.comments.length === 0 ? (
                <p className="py-6 text-center text-xs text-[var(--text-muted)]">
                  Jadilah yang pertama berkomentar!
                </p>
              ) : (
                commentReel.comments.map((cm) => (
                  <div key={cm.id} className="flex gap-2.5">
                    <img
                      src={cm.avatarUrl}
                      alt={cm.username}
                      className="h-8 w-8 shrink-0 rounded-full object-cover"
                    />
                    <div className="rounded-xl bg-[var(--bg-elevated)] px-3 py-2 text-xs">
                      <p className="font-bold text-[var(--text-primary)]">@{cm.username}</p>
                      <p className="mt-0.5 text-[var(--text-secondary)]">{cm.text}</p>
                    </div>
                  </div>
                ))
              )}
            </div>
            <form
              onSubmit={(e) => {
                e.preventDefault();
                if (!commentText.trim()) return;
                interact(commentReel._id, "comment", commentText);
                setCommentText("");
              }}
              className="flex gap-2 border-t border-[var(--border-subtle)] p-3.5"
            >
              <input
                type="text"
                value={commentText}
                onChange={(e) => setCommentText(e.target.value)}
                placeholder="Tambahkan komentar..."
                className="flex-1 rounded-xl bg-[var(--bg-elevated)] px-3 py-2 text-xs text-[var(--text-primary)] outline-none"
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
