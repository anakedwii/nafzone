"use client";

import { useState } from "react";
import { ChevronLeft, Eye, EyeOff, CheckCircle2 } from "lucide-react";
import { NafzoneLogo } from "./NafzoneLogo";
import type { UserDoc } from "@/types/nafzone";

export function AuthScreen({
  onAuthenticated,
}: {
  onAuthenticated: (user: UserDoc) => void;
}) {
  const [mode, setMode] = useState<"login" | "register">("login");

  // Login fields
  const [identifier, setIdentifier] = useState("tari.studio");
  const [password, setPassword] = useState("nafzone123");
  const [rememberMe, setRememberMe] = useState(true);
  const [showPass, setShowPass] = useState(false);

  // Register fields
  const [displayName, setDisplayName] = useState("");
  const [email, setEmail] = useState("");
  const [username, setUsername] = useState("");
  const [regPassword, setRegPassword] = useState("");
  const [location, setLocation] = useState("Bandung");

  const [error, setError] = useState("");
  const [submitting, setSubmitting] = useState(false);

  const handleLogin = async (e: React.FormEvent) => {
    e.preventDefault();
    setError("");
    setSubmitting(true);
    try {
      const res = await fetch("/api/auth/login", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ identifier, password, rememberMe }),
      });
      const data = await res.json();
      if (!res.ok) throw new Error(data.error || "Gagal masuk");
      onAuthenticated(data.user);
    } catch (err) {
      setError(err instanceof Error ? err.message : "Terjadi kesalahan");
    } finally {
      setSubmitting(false);
    }
  };

  const handleRegister = async (e: React.FormEvent) => {
    e.preventDefault();
    setError("");
    setSubmitting(true);
    try {
      const res = await fetch("/api/auth/register", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          displayName,
          email,
          username,
          password: regPassword,
          location,
        }),
      });
      const data = await res.json();
      if (!res.ok) throw new Error(data.error || "Gagal mendaftar");
      onAuthenticated(data.user);
    } catch (err) {
      setError(err instanceof Error ? err.message : "Terjadi kesalahan");
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <div className="grid min-h-screen grid-cols-1 bg-[var(--bg-surface)] lg:grid-cols-2">
      {/* Left Hero Panel matching Figma A01 / A02 */}
      <div className="relative hidden min-h-screen flex-col justify-between overflow-hidden bg-[#1e293b] p-10 text-white lg:flex">
        <img
          src="https://images.unsplash.com/photo-1537996194471-e657df975ab4?w=1400&q=85"
          alt="Danau Beratan Bali"
          className="absolute inset-0 h-full w-full object-cover opacity-55"
        />
        <div className="absolute inset-0 bg-gradient-to-t from-[#0c1726]/90 via-[#0c1726]/35 to-[#0c1726]/45" />

        <div className="relative z-10 flex items-center gap-2.5">
          <NafzoneLogo className="h-8 w-8 text-white" />
          <span className="text-2xl font-extrabold tracking-tight text-white">nafzone</span>
        </div>

        <div className="relative z-10 max-w-md space-y-4">
          <p className="text-xs font-bold tracking-widest text-[#5eead4] uppercase">
            01 / RUANG UNTUK BERBAGI
          </p>
          <h1 className="text-5xl leading-[1.08] font-extrabold tracking-tight text-white">
            Hal kecil.
            <br />
            Cerita besar.
          </h1>
          <p className="text-sm leading-relaxed text-slate-200">
            Temukan sudut pandang baru dan bagikan momen yang berarti bagimu.
          </p>
          <p className="pt-8 text-[11px] font-semibold tracking-widest text-slate-300/80 uppercase">
            NAFZONE / KOMUNITAS KREATIF
          </p>
        </div>
      </div>

      {/* Right Auth Form Panel */}
      <div className="flex min-h-screen flex-col justify-between bg-[var(--bg-surface)] px-6 py-8 sm:px-14">
        {/* Top bar */}
        <div className="flex items-center justify-between">
          <div className="flex items-center gap-2">
            <span className="lg:hidden">
              <NafzoneLogo className="h-6 w-6 text-[var(--text-primary)]" />
            </span>
            <span className="text-[11px] font-bold tracking-widest text-[var(--accent-link)] uppercase">
              NAFZONE / AKUN
            </span>
          </div>
          <span className="text-xs font-medium text-[var(--text-muted)]">
            Bahasa Indonesia ▾
          </span>
        </div>

        {/* Center Form */}
        <div className="mx-auto my-8 w-full max-w-[400px]">
          {mode === "login" ? (
            <div>
              <p className="text-[11px] font-bold tracking-widest text-[var(--accent-primary)] uppercase">
                SELAMAT DATANG KEMBALI
              </p>
              <h2 className="mt-1.5 text-3xl font-extrabold tracking-tight text-[var(--text-primary)]">
                Masuk ke nafzone
              </h2>
              <p className="mt-1.5 text-sm text-[var(--text-muted)]">
                Terhubung lagi dengan teman dan kreator favoritmu.
              </p>

              <form onSubmit={handleLogin} className="mt-6 space-y-4">
                <div>
                  <label className="mb-1.5 block text-xs font-semibold text-[var(--text-primary)]">
                    Email atau nama pengguna
                  </label>
                  <input
                    type="text"
                    required
                    value={identifier}
                    onChange={(e) => setIdentifier(e.target.value)}
                    placeholder="tari.studio"
                    className="w-full rounded-xl border border-[var(--border-subtle)] bg-[var(--bg-surface)] px-3.5 py-2.5 text-sm text-[var(--text-primary)] outline-none transition focus:border-[var(--accent-primary)]"
                  />
                </div>

                <div>
                  <label className="mb-1.5 block text-xs font-semibold text-[var(--text-primary)]">
                    Kata sandi
                  </label>
                  <div className="relative">
                    <input
                      type={showPass ? "text" : "password"}
                      required
                      value={password}
                      onChange={(e) => setPassword(e.target.value)}
                      placeholder="••••••••••"
                      className="w-full rounded-xl border border-[var(--border-subtle)] bg-[var(--bg-surface)] px-3.5 py-2.5 pr-10 text-sm text-[var(--text-primary)] outline-none transition focus:border-[var(--accent-primary)]"
                    />
                    <button
                      type="button"
                      onClick={() => setShowPass((s) => !s)}
                      className="absolute top-1/2 right-3 -translate-y-1/2 text-[var(--text-muted)] hover:text-[var(--text-primary)]"
                      aria-label="Tampilkan kata sandi"
                    >
                      {showPass ? <EyeOff className="h-4 w-4" /> : <Eye className="h-4 w-4" />}
                    </button>
                  </div>
                </div>

                <div className="flex items-center justify-between text-xs">
                  <label className="flex cursor-pointer items-center gap-2 text-[var(--text-secondary)]">
                    <input
                      type="checkbox"
                      checked={rememberMe}
                      onChange={(e) => setRememberMe(e.target.checked)}
                      className="rounded border-[var(--border-subtle)] accent-[var(--accent-primary)]"
                    />
                    Ingat saya
                  </label>
                  <span className="font-semibold text-[var(--accent-link)]">
                    Akun demo: tari.studio / nafzone123
                  </span>
                </div>

                {error && (
                  <p className="rounded-xl bg-red-500/10 px-3.5 py-2.5 text-xs font-medium text-red-500">
                    {error}
                  </p>
                )}

                <button
                  type="submit"
                  disabled={submitting}
                  className="w-full rounded-xl bg-[var(--accent-primary)] py-3 text-sm font-bold text-white shadow-xs transition hover:opacity-90 disabled:opacity-60"
                >
                  {submitting ? "Memproses..." : "Masuk"}
                </button>
              </form>

              <div className="my-5 flex items-center gap-3">
                <div className="h-px flex-1 bg-[var(--border-subtle)]" />
                <span className="text-[10px] font-semibold tracking-wider text-[var(--text-muted)] uppercase">
                  ATAU MASUK CEPAT (DEMO)
                </span>
                <div className="h-px flex-1 bg-[var(--border-subtle)]" />
              </div>

              <div className="grid grid-cols-2 gap-3">
                <button
                  type="button"
                  onClick={() => {
                    setIdentifier("tari.studio");
                    setPassword("nafzone123");
                  }}
                  className="rounded-xl border border-[var(--border-subtle)] bg-[var(--bg-elevated)] py-2.5 text-xs font-bold text-[var(--text-primary)] transition hover:border-[var(--accent-primary)]"
                >
                  @tari.studio
                </button>
                <button
                  type="button"
                  onClick={() => {
                    setIdentifier("nadia.rupa");
                    setPassword("nafzone123");
                  }}
                  className="rounded-xl border border-[var(--border-subtle)] bg-[var(--bg-elevated)] py-2.5 text-xs font-bold text-[var(--text-primary)] transition hover:border-[var(--accent-primary)]"
                >
                  @nadia.rupa
                </button>
              </div>

              <p className="mt-6 text-center text-xs text-[var(--text-muted)]">
                Belum punya akun?{" "}
                <button
                  type="button"
                  onClick={() => {
                    setError("");
                    setMode("register");
                  }}
                  className="font-bold text-[var(--accent-link)] hover:underline"
                >
                  Daftar
                </button>
              </p>
            </div>
          ) : (
            <div>
              <button
                type="button"
                onClick={() => {
                  setError("");
                  setMode("login");
                }}
                className="mb-4 inline-flex h-8 w-8 items-center justify-center rounded-full bg-[var(--bg-elevated)] text-[var(--accent-link)] hover:bg-[var(--bg-selected)]"
                aria-label="Kembali ke Masuk"
              >
                <ChevronLeft className="h-4 w-4" />
              </button>

              <p className="text-[11px] font-bold tracking-widest text-[var(--accent-primary)] uppercase">
                LANGKAH 1 DARI 1
              </p>
              <h2 className="mt-1 text-3xl font-extrabold tracking-tight text-[var(--text-primary)]">
                Buat akun
              </h2>
              <p className="mt-1 text-sm text-[var(--text-muted)]">
                Mulai dengan informasi dasar akunmu.
              </p>

              <div className="mt-3 flex gap-1.5">
                <div className="h-1 flex-1 rounded-full bg-[var(--accent-primary)]" />
                <div className="h-1 flex-1 rounded-full bg-[var(--accent-primary)]/25" />
                <div className="h-1 flex-1 rounded-full bg-[var(--accent-primary)]/25" />
                <div className="h-1 flex-1 rounded-full bg-[var(--accent-primary)]/25" />
              </div>

              <form onSubmit={handleRegister} className="mt-5 space-y-3.5">
                <div>
                  <label className="mb-1 block text-xs font-semibold text-[var(--text-primary)]">
                    Nama lengkap
                  </label>
                  <input
                    type="text"
                    required
                    value={displayName}
                    onChange={(e) => setDisplayName(e.target.value)}
                    placeholder="Tari Utami"
                    className="w-full rounded-xl border border-[var(--border-subtle)] bg-[var(--bg-surface)] px-3.5 py-2.5 text-sm text-[var(--text-primary)] outline-none focus:border-[var(--accent-primary)]"
                  />
                </div>

                <div>
                  <label className="mb-1 block text-xs font-semibold text-[var(--text-primary)]">
                    Email
                  </label>
                  <input
                    type="email"
                    required
                    value={email}
                    onChange={(e) => setEmail(e.target.value)}
                    placeholder="nama@nafzone.id"
                    className="w-full rounded-xl border border-[var(--border-subtle)] bg-[var(--bg-surface)] px-3.5 py-2.5 text-sm text-[var(--text-primary)] outline-none focus:border-[var(--accent-primary)]"
                  />
                </div>

                <div className="grid grid-cols-2 gap-3">
                  <div>
                    <label className="mb-1 block text-xs font-semibold text-[var(--text-primary)]">
                      Nama pengguna
                    </label>
                    <input
                      type="text"
                      required
                      value={username}
                      onChange={(e) => setUsername(e.target.value)}
                      placeholder="dwi.studio"
                      className="w-full rounded-xl border border-[var(--border-subtle)] bg-[var(--bg-surface)] px-3.5 py-2.5 text-sm text-[var(--text-primary)] outline-none focus:border-[var(--accent-primary)]"
                    />
                  </div>
                  <div>
                    <label className="mb-1 block text-xs font-semibold text-[var(--text-primary)]">
                      Kota
                    </label>
                    <input
                      type="text"
                      value={location}
                      onChange={(e) => setLocation(e.target.value)}
                      placeholder="Bandung"
                      className="w-full rounded-xl border border-[var(--border-subtle)] bg-[var(--bg-surface)] px-3.5 py-2.5 text-sm text-[var(--text-primary)] outline-none focus:border-[var(--accent-primary)]"
                    />
                  </div>
                </div>

                {username.trim().length >= 3 && (
                  <p className="flex items-center gap-1.5 text-xs font-medium text-[var(--accent-link)]">
                    <CheckCircle2 className="h-3.5 w-3.5" />
                    Nama pengguna @{username.trim().toLowerCase()} siap dipakai
                  </p>
                )}

                <div>
                  <label className="mb-1 block text-xs font-semibold text-[var(--text-primary)]">
                    Kata sandi
                  </label>
                  <input
                    type="password"
                    required
                    minLength={6}
                    value={regPassword}
                    onChange={(e) => setRegPassword(e.target.value)}
                    placeholder="Minimal 6 karakter"
                    className="w-full rounded-xl border border-[var(--border-subtle)] bg-[var(--bg-surface)] px-3.5 py-2.5 text-sm text-[var(--text-primary)] outline-none focus:border-[var(--accent-primary)]"
                  />
                </div>

                {error && (
                  <p className="rounded-xl bg-red-500/10 px-3.5 py-2.5 text-xs font-medium text-red-500">
                    {error}
                  </p>
                )}

                <button
                  type="submit"
                  disabled={submitting}
                  className="w-full rounded-xl bg-[var(--accent-primary)] py-3 text-sm font-bold text-white shadow-xs transition hover:opacity-90 disabled:opacity-60"
                >
                  {submitting ? "Membuat akun..." : "Lanjut"}
                </button>

                <p className="text-center text-[11px] text-[var(--text-muted)]">
                  Dengan mendaftar, kamu menyetujui ketentuan nafzone.
                </p>
              </form>
            </div>
          )}
        </div>

        {/* Footer */}
        <footer className="text-center text-[11px] text-[var(--text-muted)]">
          Tentang · Bantuan · Privasi · Ketentuan
        </footer>
      </div>
    </div>
  );
}
