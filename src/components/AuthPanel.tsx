"use client";

import { useState } from "react";
import { Eye, EyeOff, KeyRound, Sparkles, UserPlus } from "lucide-react";
import type { PublicUser } from "@/lib/auth";

interface AuthPanelProps {
  onAuthenticated: (user: PublicUser) => void;
  compact?: boolean;
}

export function AuthPanel({ onAuthenticated, compact = false }: AuthPanelProps) {
  const [mode, setMode] = useState<"login" | "register">("register");
  const [identifier, setIdentifier] = useState("");
  const [username, setUsername] = useState("");
  const [displayName, setDisplayName] = useState("");
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [guestName, setGuestName] = useState("");
  const [showPassword, setShowPassword] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [submitting, setSubmitting] = useState(false);

  async function handleSubmit(e: React.FormEvent) {
    e.preventDefault();
    setError(null);
    setSubmitting(true);
    try {
      const endpoint =
        mode === "register" ? "/api/auth/register" : "/api/auth/login";
      const payload =
        mode === "register"
          ? { username, displayName: displayName || username, email, password }
          : { identifier, password };

      const res = await fetch(endpoint, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(payload),
      });
      const data = (await res.json()) as { user?: PublicUser; error?: string };
      if (!res.ok || !data.user) {
        setError(data.error ?? "Authentication failed.");
        return;
      }
      onAuthenticated(data.user);
    } catch {
      setError("Network error. Please try again.");
    } finally {
      setSubmitting(false);
    }
  }

  async function handleGuest(e: React.FormEvent) {
    e.preventDefault();
    setError(null);
    setSubmitting(true);
    try {
      const res = await fetch("/api/auth/guest", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ displayName: guestName }),
      });
      const data = (await res.json()) as { user?: PublicUser; error?: string };
      if (!res.ok || !data.user) {
        setError(data.error ?? "Could not start guest session.");
        return;
      }
      onAuthenticated(data.user);
    } catch {
      setError("Network error. Please try again.");
    } finally {
      setSubmitting(false);
    }
  }

  return (
    <div
      className={`frontier-plaque rounded-xl ${
        compact ? "p-5" : "p-6 sm:p-8"
      }`}
    >
      <div className="mb-5 flex items-center justify-between gap-2 border-b border-[#8a6424]/50 pb-4">
        <div className="flex gap-2" role="tablist" aria-label="Account mode">
          <button
            type="button"
            role="tab"
            aria-selected={mode === "register"}
            onClick={() => {
              setMode("register");
              setError(null);
            }}
            className={`inline-flex min-h-10 items-center gap-1.5 rounded-lg px-3.5 py-2 text-sm font-semibold transition cursor-pointer ${
              mode === "register"
                ? "btn-oxblood"
                : "btn-parchment opacity-80 hover:opacity-100"
            }`}
          >
            <UserPlus className="h-4 w-4" aria-hidden="true" />
            <span>Create Account</span>
          </button>
          <button
            type="button"
            role="tab"
            aria-selected={mode === "login"}
            onClick={() => {
              setMode("login");
              setError(null);
            }}
            className={`inline-flex min-h-10 items-center gap-1.5 rounded-lg px-3.5 py-2 text-sm font-semibold transition cursor-pointer ${
              mode === "login"
                ? "btn-oxblood"
                : "btn-parchment opacity-80 hover:opacity-100"
            }`}
          >
            <KeyRound className="h-4 w-4" aria-hidden="true" />
            <span>Sign In</span>
          </button>
        </div>
      </div>

      {error && (
        <div
          role="alert"
          className="mb-4 rounded-lg border-2 border-[#7a2a1e] bg-[#7a2a1e]/12 px-3.5 py-2.5 text-sm font-medium text-[#6b1f15]"
        >
          {error}
        </div>
      )}

      <form onSubmit={handleSubmit} className="space-y-4">
        {mode === "register" ? (
          <>
            <div className="grid gap-4 sm:grid-cols-2">
              <div className="flex flex-col gap-1.5">
                <label
                  htmlFor="auth-username"
                  className="text-sm font-semibold text-[#2a1d10]"
                >
                  Username{" "}
                  <span aria-hidden="true" className="text-[#7a2a1e]">
                    *
                  </span>
                </label>
                <input
                  id="auth-username"
                  name="username"
                  type="text"
                  required
                  minLength={3}
                  maxLength={20}
                  pattern={"[a-zA-Z0-9_\\-]{3,20}"}
                  autoComplete="username"
                  autoCorrect="off"
                  autoCapitalize="none"
                  spellCheck={false}
                  aria-describedby="username-hint"
                  value={username}
                  onChange={(e) => setUsername(e.target.value)}
                  className="min-h-11 rounded-lg border-[1.5px] border-[#2a1d10] bg-[#f7eed6] px-3 py-2 text-base text-[#2a1d10] placeholder:text-[#7c6648]"
                  placeholder="railbaron_99"
                />
                <span id="username-hint" className="text-xs text-[#59442b]">
                  3–20 letters, numbers, _ or -
                </span>
              </div>

              <div className="flex flex-col gap-1.5">
                <label
                  htmlFor="auth-display-name"
                  className="text-sm font-semibold text-[#2a1d10]"
                >
                  Conductor Name
                </label>
                <input
                  id="auth-display-name"
                  name="displayName"
                  type="text"
                  maxLength={32}
                  autoComplete="name"
                  value={displayName}
                  onChange={(e) => setDisplayName(e.target.value)}
                  className="min-h-11 rounded-lg border-[1.5px] border-[#2a1d10] bg-[#f7eed6] px-3 py-2 text-base text-[#2a1d10] placeholder:text-[#7c6648]"
                  placeholder="Shown at the table"
                />
              </div>
            </div>

            <div className="flex flex-col gap-1.5">
              <label
                htmlFor="auth-email"
                className="text-sm font-semibold text-[#2a1d10]"
              >
                Email{" "}
                <span aria-hidden="true" className="text-[#7a2a1e]">
                  *
                </span>
              </label>
              <input
                id="auth-email"
                name="email"
                type="email"
                required
                autoComplete="email"
                autoCorrect="off"
                autoCapitalize="none"
                spellCheck={false}
                value={email}
                onChange={(e) => setEmail(e.target.value)}
                className="min-h-11 rounded-lg border-[1.5px] border-[#2a1d10] bg-[#f7eed6] px-3 py-2 text-base text-[#2a1d10] placeholder:text-[#7c6648]"
                placeholder="you@example.com"
              />
            </div>
          </>
        ) : (
          <div className="flex flex-col gap-1.5">
            <label
              htmlFor="auth-identifier"
              className="text-sm font-semibold text-[#2a1d10]"
            >
              Email or Username{" "}
              <span aria-hidden="true" className="text-[#7a2a1e]">
                *
              </span>
            </label>
            <input
              id="auth-identifier"
              name="identifier"
              type="text"
              required
              autoComplete="username"
              autoCorrect="off"
              autoCapitalize="none"
              spellCheck={false}
              value={identifier}
              onChange={(e) => setIdentifier(e.target.value)}
              className="min-h-11 rounded-lg border-[1.5px] border-[#2a1d10] bg-[#f7eed6] px-3 py-2 text-base text-[#2a1d10] placeholder:text-[#7c6648]"
              placeholder="you@example.com or username"
            />
          </div>
        )}

        <div className="flex flex-col gap-1.5">
          <div className="flex items-center justify-between">
            <label
              htmlFor="auth-password"
              className="text-sm font-semibold text-[#2a1d10]"
            >
              Password{" "}
              <span aria-hidden="true" className="text-[#7a2a1e]">
                *
              </span>
            </label>
            <button
              type="button"
              aria-pressed={showPassword}
              aria-label={showPassword ? "Hide password" : "Show password"}
              onClick={() => setShowPassword((v) => !v)}
              className="inline-flex items-center gap-1 rounded px-2 py-1 text-xs font-semibold text-[#59442b] hover:bg-[#2a1d10]/10 hover:text-[#2a1d10] cursor-pointer"
            >
              {showPassword ? (
                <>
                  <EyeOff className="h-3.5 w-3.5" aria-hidden="true" />
                  <span>Hide</span>
                </>
              ) : (
                <>
                  <Eye className="h-3.5 w-3.5" aria-hidden="true" />
                  <span>Show</span>
                </>
              )}
            </button>
          </div>
          <input
            id="auth-password"
            name="password"
            type={showPassword ? "text" : "password"}
            required
            minLength={8}
            autoComplete={
              mode === "register" ? "new-password" : "current-password"
            }
            aria-describedby="password-hint"
            value={password}
            onChange={(e) => setPassword(e.target.value)}
            className="min-h-11 rounded-lg border-[1.5px] border-[#2a1d10] bg-[#f7eed6] px-3 py-2 text-base text-[#2a1d10] placeholder:text-[#7c6648]"
            placeholder="At least 8 characters"
          />
          {mode === "register" && (
            <span id="password-hint" className="text-xs text-[#59442b]">
              Minimum 8 characters. Saved for your account &amp; upcoming
              dashboard.
            </span>
          )}
        </div>

        <button
          type="submit"
          disabled={submitting}
          className="btn-brass inline-flex min-h-12 w-full items-center justify-center rounded-lg px-4 py-2.5 font-display text-lg tracking-wide transition disabled:opacity-50 cursor-pointer"
        >
          {submitting
            ? "Punching Ticket..."
            : mode === "register"
            ? "Create Account & Enter Depot"
            : "Sign In to Depot"}
        </button>
      </form>

      <div className="my-5 flex items-center gap-3 font-display text-xs italic tracking-wider text-[#59442b]">
        <span className="h-px flex-1 bg-[#8a6424]/50" />
        <span>or board without registering</span>
        <span className="h-px flex-1 bg-[#8a6424]/50" />
      </div>

      <form onSubmit={handleGuest} className="flex flex-col gap-2 sm:flex-row">
        <label htmlFor="guest-name" className="visually-hidden">
          Guest display name
        </label>
        <input
          id="guest-name"
          name="guestName"
          type="text"
          maxLength={28}
          value={guestName}
          onChange={(e) => setGuestName(e.target.value)}
          placeholder="Optional conductor name..."
          className="min-h-11 flex-1 rounded-lg border-[1.5px] border-[#2a1d10] bg-[#f7eed6] px-3 py-2 text-base text-[#2a1d10] placeholder:text-[#7c6648]"
        />
        <button
          type="submit"
          disabled={submitting}
          className="btn-parchment inline-flex min-h-11 items-center justify-center gap-1.5 rounded-lg px-4 py-2 text-sm font-semibold transition disabled:opacity-50 cursor-pointer"
        >
          <Sparkles className="h-4 w-4 text-[#7a2a1e]" aria-hidden="true" />
          <span>Board as Guest</span>
        </button>
      </form>
    </div>
  );
}
