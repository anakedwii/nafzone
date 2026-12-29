"use client";

import { useState } from "react";
import { ImagePlus, MapPin, UploadCloud, X } from "lucide-react";
import type { UserDoc } from "@/types/nafzone";

const LOCATION_PRESETS = [
  { name: "Danau Beratan, Bali", city: "Bali", lng: 115.1668, lat: -8.2752 },
  { name: "Jalan Braga, Bandung", city: "Bandung", lng: 107.6098, lat: -6.9175 },
  { name: "Malioboro, Yogyakarta", city: "Yogyakarta", lng: 110.3658, lat: -7.7926 },
  { name: "Kota Tua, Jakarta", city: "Jakarta", lng: 106.8133, lat: -6.1352 },
  { name: "Gunung Bromo, Malang", city: "Malang", lng: 112.953, lat: -7.9425 },
  { name: "Pantai Losari, Makassar", city: "Makassar", lng: 119.4083, lat: -5.1436 },
  { name: "Mandalika, Lombok", city: "Lombok", lng: 116.295, lat: -8.8955 },
];

export function CreatePostModal({
  open,
  onClose,
  activeUser,
  onCreated,
}: {
  open: boolean;
  onClose: () => void;
  activeUser: UserDoc | null;
  onCreated: () => void;
}) {
  const [caption, setCaption] = useState("");
  const [locIndex, setLocIndex] = useState(0);
  const [file, setFile] = useState<File | null>(null);
  const [preview, setPreview] = useState<string>("");
  const [mediaUrl, setMediaUrl] = useState("");
  const [submitting, setSubmitting] = useState(false);
  const [error, setError] = useState("");

  if (!open || !activeUser) return null;

  const handleFileChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    const f = e.target.files?.[0] || null;
    setFile(f);
    if (f) {
      setPreview(URL.createObjectURL(f));
    } else {
      setPreview("");
    }
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!caption.trim()) {
      setError("Tulis caption terlebih dahulu.");
      return;
    }
    setSubmitting(true);
    setError("");

    try {
      const preset = LOCATION_PRESETS[locIndex];
      const formData = new FormData();
      formData.append("authorId", activeUser._id);
      formData.append("caption", caption.trim());
      formData.append("locationName", preset.name);
      formData.append("city", preset.city);
      formData.append("lng", String(preset.lng));
      formData.append("lat", String(preset.lat));
      if (mediaUrl.trim()) formData.append("mediaUrl", mediaUrl.trim());
      if (file) formData.append("file", file);

      const res = await fetch("/api/posts", { method: "POST", body: formData });
      const data = await res.json();
      if (!res.ok) throw new Error(data.error || "Gagal membuat unggahan");

      setCaption("");
      setFile(null);
      setPreview("");
      setMediaUrl("");
      onCreated();
      onClose();
    } catch (err) {
      setError(err instanceof Error ? err.message : "Terjadi kesalahan");
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/50 p-4 backdrop-blur-xs">
      <div className="w-full max-w-lg rounded-2xl border border-[var(--border-subtle)] bg-[var(--bg-surface)] p-6 shadow-2xl">
        <div className="mb-4 flex items-center justify-between">
          <div>
            <p className="text-[11px] font-semibold tracking-widest text-[var(--accent-primary)] uppercase">
              Buat Konten Baru
            </p>
            <h2 className="text-lg font-bold text-[var(--text-primary)]">
              Buat unggahan
            </h2>
          </div>
          <button
            onClick={onClose}
            className="rounded-full p-2 text-[var(--text-muted)] hover:bg-[var(--bg-elevated)]"
            aria-label="Tutup"
          >
            <X className="h-5 w-5" />
          </button>
        </div>

        <form onSubmit={handleSubmit} className="space-y-4">
          <div className="flex items-center gap-3">
            <img
              src={activeUser.avatarUrl}
              alt={activeUser.username}
              className="h-10 w-10 rounded-full border border-[var(--border-subtle)]"
            />
            <div>
              <p className="text-sm font-semibold text-[var(--text-primary)]">
                {activeUser.displayName}
              </p>
              <p className="text-xs text-[var(--text-muted)]">@{activeUser.username}</p>
            </div>
          </div>

          <div>
            <label className="mb-1.5 block text-xs font-semibold text-[var(--text-secondary)]">
              Unggah Foto ke Railway Bucket (S3)
            </label>
            <label className="flex cursor-pointer flex-col items-center justify-center rounded-xl border-2 border-dashed border-[var(--border-subtle)] bg-[var(--bg-elevated)] p-5 text-center transition hover:border-[var(--accent-primary)]">
              {preview ? (
                <img
                  src={preview}
                  alt="Preview"
                  className="max-h-48 rounded-lg object-cover"
                />
              ) : (
                <>
                  <UploadCloud className="mb-2 h-7 w-7 text-[var(--accent-primary)]" />
                  <p className="text-sm font-medium text-[var(--text-primary)]">
                    Pilih gambar dari perangkat
                  </p>
                  <p className="mt-0.5 text-xs text-[var(--text-muted)]">
                    Otomatis tersimpan ke Railway Bucket (nafzone-media)
                  </p>
                </>
              )}
              <input
                type="file"
                accept="image/*"
                onChange={handleFileChange}
                className="hidden"
              />
            </label>
          </div>

          <div>
            <label className="mb-1 block text-xs font-semibold text-[var(--text-secondary)]">
              Atau URL Gambar (opsional)
            </label>
            <div className="flex items-center gap-2 rounded-xl border border-[var(--border-subtle)] bg-[var(--bg-elevated)] px-3 py-2">
              <ImagePlus className="h-4 w-4 text-[var(--text-muted)]" />
              <input
                type="url"
                value={mediaUrl}
                onChange={(e) => setMediaUrl(e.target.value)}
                placeholder="https://images.unsplash.com/..."
                className="w-full bg-transparent text-sm text-[var(--text-primary)] outline-none placeholder:text-[var(--text-muted)]"
              />
            </div>
          </div>

          <div>
            <label className="mb-1 block text-xs font-semibold text-[var(--text-secondary)]">
              Caption &amp; Tagar (contoh: #nusantara #bali #kopinusantara)
            </label>
            <textarea
              rows={3}
              value={caption}
              onChange={(e) => setCaption(e.target.value)}
              placeholder="Ceritakan momenmu hari ini... tambahkan #tagar agar masuk tren!"
              className="w-full rounded-xl border border-[var(--border-subtle)] bg-[var(--bg-elevated)] p-3 text-sm text-[var(--text-primary)] outline-none focus:border-[var(--accent-primary)]"
            />
          </div>

          <div>
            <label className="mb-1 block text-xs font-semibold text-[var(--text-secondary)]">
              Lokasi Koordinat (GeoJSON 2dsphere)
            </label>
            <div className="flex items-center gap-2 rounded-xl border border-[var(--border-subtle)] bg-[var(--bg-elevated)] px-3 py-2">
              <MapPin className="h-4 w-4 text-[var(--accent-primary)]" />
              <select
                value={locIndex}
                onChange={(e) => setLocIndex(Number(e.target.value))}
                className="w-full bg-transparent text-sm text-[var(--text-primary)] outline-none"
              >
                {LOCATION_PRESETS.map((loc, i) => (
                  <option key={loc.name} value={i} className="text-black">
                    {loc.name} ({loc.lat}, {loc.lng})
                  </option>
                ))}
              </select>
            </div>
          </div>

          {error && (
            <p className="rounded-lg bg-red-500/10 px-3 py-2 text-xs font-medium text-red-500">
              {error}
            </p>
          )}

          <div className="flex justify-end gap-2 pt-2">
            <button
              type="button"
              onClick={onClose}
              className="rounded-xl border border-[var(--border-subtle)] px-4 py-2.5 text-sm font-semibold text-[var(--text-secondary)] hover:bg-[var(--bg-elevated)]"
            >
              Batal
            </button>
            <button
              type="submit"
              disabled={submitting}
              className="rounded-xl bg-[var(--accent-primary)] px-5 py-2.5 text-sm font-semibold text-white transition hover:opacity-90 disabled:opacity-60"
            >
              {submitting ? "Mempublikasikan..." : "Publikasikan"}
            </button>
          </div>
        </form>
      </div>
    </div>
  );
}
