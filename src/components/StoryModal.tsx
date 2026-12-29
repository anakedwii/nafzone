"use client";

import { useEffect, useState } from "react";
import {
  ChevronLeft,
  ChevronRight,
  MapPin,
  Pause,
  Play,
  Plus,
  Trash2,
  UploadCloud,
  X,
} from "lucide-react";
import type { StoryDoc, UserDoc } from "@/types/nafzone";

export function StoryModal({
  viewingStories,
  isOwnStory,
  createMode,
  activeUser,
  onClose,
  onOpenCreate,
  onChanged,
}: {
  viewingStories: StoryDoc[];
  isOwnStory: boolean;
  createMode: boolean;
  activeUser: UserDoc | null;
  onClose: () => void;
  onOpenCreate: () => void;
  onChanged: () => void;
}) {
  const [idx, setIdx] = useState(0);
  const [paused, setPaused] = useState(false);
  const [caption, setCaption] = useState("");
  const [location, setLocation] = useState(activeUser?.location || "Bandung");
  const [file, setFile] = useState<File | null>(null);
  const [preview, setPreview] = useState("");
  const [submitting, setSubmitting] = useState(false);

  // Reset slide index whenever viewingStories changes
  useEffect(() => {
    setIdx(0);
    setPaused(false);
  }, [viewingStories]);

  // Auto-advance slides every 5s like Instagram Stories
  useEffect(() => {
    if (createMode || viewingStories.length === 0 || paused) return;
    const timer = setTimeout(() => {
      if (idx < viewingStories.length - 1) {
        setIdx((i) => i + 1);
      } else {
        onClose();
      }
    }, 5500);
    return () => clearTimeout(timer);
  }, [idx, paused, createMode, viewingStories.length, onClose]);

  if (!createMode && viewingStories.length === 0) return null;

  if (createMode) {
    const handleCreate = async (e: React.FormEvent) => {
      e.preventDefault();
      if (!activeUser || !caption.trim()) return;
      setSubmitting(true);
      try {
        const fd = new FormData();
        fd.append("authorId", activeUser._id);
        fd.append("caption", caption.trim());
        fd.append("location", location);
        if (file) fd.append("file", file);
        const res = await fetch("/api/stories", { method: "POST", body: fd });
        if (res.ok) {
          setCaption("");
          setFile(null);
          setPreview("");
          onChanged();
          onClose();
        }
      } finally {
        setSubmitting(false);
      }
    };

    return (
      <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/70 p-4 backdrop-blur-xs">
        <div className="w-full max-w-md rounded-2xl border border-[var(--border-subtle)] bg-[var(--bg-surface)] p-6 shadow-2xl">
          <div className="mb-4 flex items-center justify-between">
            <div>
              <p className="text-[11px] font-bold tracking-widest text-[var(--accent-primary)] uppercase">
                Story Kamu · TTL 24 Jam
              </p>
              <h2 className="text-lg font-extrabold text-[var(--text-primary)]">
                Buat Story Baru
              </h2>
            </div>
            <button onClick={onClose} aria-label="Tutup">
              <X className="h-5 w-5 text-[var(--text-muted)]" />
            </button>
          </div>
          <form onSubmit={handleCreate} className="space-y-4">
            <label className="flex cursor-pointer flex-col items-center justify-center rounded-xl border-2 border-dashed border-[var(--border-subtle)] bg-[var(--bg-elevated)] p-5 text-center transition hover:border-[var(--accent-primary)]">
              {preview ? (
                <img
                  src={preview}
                  alt="Preview story"
                  className="max-h-56 rounded-xl object-cover"
                />
              ) : (
                <>
                  <UploadCloud className="mb-1.5 h-7 w-7 text-[var(--accent-primary)]" />
                  <span className="text-xs font-semibold text-[var(--text-primary)]">
                    Pilih foto story (upload ke Railway Bucket)
                  </span>
                </>
              )}
              <input
                type="file"
                accept="image/*"
                onChange={(e) => {
                  const f = e.target.files?.[0] || null;
                  setFile(f);
                  setPreview(f ? URL.createObjectURL(f) : "");
                }}
                className="hidden"
              />
            </label>
            <input
              type="text"
              required
              value={caption}
              onChange={(e) => setCaption(e.target.value)}
              placeholder="Tulis cerita singkatmu hari ini..."
              className="w-full rounded-xl border border-[var(--border-subtle)] bg-[var(--bg-elevated)] px-3.5 py-2.5 text-sm text-[var(--text-primary)] outline-none focus:border-[var(--accent-primary)]"
            />
            <input
              type="text"
              value={location}
              onChange={(e) => setLocation(e.target.value)}
              placeholder="Lokasi (contoh: Bandung)"
              className="w-full rounded-xl border border-[var(--border-subtle)] bg-[var(--bg-elevated)] px-3.5 py-2.5 text-sm text-[var(--text-primary)] outline-none focus:border-[var(--accent-primary)]"
            />
            <button
              type="submit"
              disabled={submitting || !caption.trim()}
              className="flex w-full items-center justify-center gap-2 rounded-xl bg-[var(--accent-primary)] py-2.5 text-sm font-bold text-white disabled:opacity-50"
            >
              <Plus className="h-4 w-4" />
              {submitting ? "Membagikan..." : "Bagikan Story"}
            </button>
          </form>
        </div>
      </div>
    );
  }

  const current = viewingStories[idx] || viewingStories[0];
  if (!current) return null;

  const handleDeleteCurrent = async () => {
    const res = await fetch(`/api/stories?id=${current._id}`, { method: "DELETE" });
    if (res.ok) {
      onChanged();
      if (viewingStories.length <= 1) {
        onClose();
      } else {
        setIdx((i) => Math.max(0, i - 1));
      }
    }
  };

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/90 sm:p-4 sm:backdrop-blur-sm">
      <div className="relative h-[100dvh] w-full overflow-hidden bg-black shadow-2xl sm:h-[86vh] sm:max-h-[760px] sm:w-auto sm:aspect-[9/16] sm:rounded-3xl">
        <img
          src={current.mediaUrl}
          alt={current.caption}
          className="h-full w-full object-cover"
        />
        <div className="pointer-events-none absolute inset-0 bg-gradient-to-t from-black/80 via-transparent to-black/60" />

        {/* Progress bars ONLY for this user's stories */}
        <div className="absolute inset-x-3 top-3 z-20 flex gap-1.5">
          {viewingStories.map((s, i) => (
            <div key={s._id} className="h-1 flex-1 overflow-hidden rounded-full bg-white/30">
              <div
                className={`h-full bg-teal-400 transition-all duration-300 ${
                  i <= idx ? "w-full" : "w-0"
                }`}
              />
            </div>
          ))}
        </div>

        {/* Header */}
        <div className="absolute inset-x-4 top-7 z-20 flex items-center justify-between text-white">
          <div className="flex items-center gap-2.5">
            <img
              src={current.authorSnapshot.avatarUrl}
              alt={current.authorSnapshot.username}
              className="h-9 w-9 rounded-full border-2 border-teal-400 object-cover"
            />
            <div>
              <div className="flex items-center gap-1.5">
                <p className="text-xs font-bold">
                  {isOwnStory ? "Story kamu" : `@${current.authorSnapshot.username}`}
                </p>
                <span className="text-[10px] text-white/70">
                  ({idx + 1}/{viewingStories.length})
                </span>
              </div>
              <p className="flex items-center gap-1 text-[10px] text-white/80">
                <MapPin className="h-2.5 w-2.5" /> {current.location}
              </p>
            </div>
          </div>

          <div className="flex items-center gap-1.5">
            <button
              onClick={() => setPaused((p) => !p)}
              className="rounded-full bg-black/45 p-1.5 hover:bg-black/75"
              aria-label={paused ? "Lanjutkan" : "Jeda"}
            >
              {paused ? <Play className="h-4 w-4" /> : <Pause className="h-4 w-4" />}
            </button>
            {isOwnStory && (
              <>
                <button
                  onClick={onOpenCreate}
                  className="rounded-full bg-teal-500/80 p-1.5 hover:bg-teal-500"
                  title="Tambah Story baru"
                >
                  <Plus className="h-4 w-4" />
                </button>
                <button
                  onClick={handleDeleteCurrent}
                  className="rounded-full bg-red-500/75 p-1.5 hover:bg-red-500"
                  title="Hapus Story ini"
                >
                  <Trash2 className="h-4 w-4" />
                </button>
              </>
            )}
            <button
              onClick={onClose}
              className="rounded-full bg-black/45 p-1.5 hover:bg-black/75"
              aria-label="Tutup"
            >
              <X className="h-4 w-4" />
            </button>
          </div>
        </div>

        {/* Tap zones for mobile Instagram-style slide navigation */}
        <button
          onClick={() => setIdx((i) => Math.max(0, i - 1))}
          className="absolute inset-y-20 left-0 z-10 w-1/3 cursor-pointer"
          aria-label="Sebelumnya"
        />
        <button
          onClick={() => {
            if (idx < viewingStories.length - 1) setIdx((i) => i + 1);
            else onClose();
          }}
          className="absolute inset-y-20 right-0 z-10 w-1/3 cursor-pointer"
          aria-label="Berikutnya"
        />

        {/* Desktop arrows */}
        {idx > 0 && (
          <button
            onClick={() => setIdx((i) => Math.max(0, i - 1))}
            className="absolute top-1/2 left-2.5 z-20 hidden -translate-y-1/2 rounded-full bg-black/45 p-2 text-white hover:bg-black/75 sm:block"
          >
            <ChevronLeft className="h-5 w-5" />
          </button>
        )}
        {idx < viewingStories.length - 1 && (
          <button
            onClick={() => setIdx((i) => Math.min(viewingStories.length - 1, i + 1))}
            className="absolute top-1/2 right-2.5 z-20 hidden -translate-y-1/2 rounded-full bg-black/45 p-2 text-white hover:bg-black/75 sm:block"
          >
            <ChevronRight className="h-5 w-5" />
          </button>
        )}

        {/* Caption */}
        <div className="absolute inset-x-4 bottom-6 z-20 rounded-2xl bg-black/50 p-3.5 text-white backdrop-blur-xs">
          <p className="text-xs leading-relaxed">{current.caption}</p>
        </div>
      </div>
    </div>
  );
}
