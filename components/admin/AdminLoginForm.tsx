"use client";
import { useState } from "react";
import { useRouter } from "next/navigation";
import Link from "next/link";
import { ArrowLeft, Eye, EyeOff, Loader2, Lock, Sparkles } from "lucide-react";

export default function AdminLoginForm({ configured }: { configured: boolean }) {
  const router = useRouter();
  const [username, setUsername] = useState("");
  const [password, setPassword] = useState("");
  const [showPass, setShowPass] = useState(false);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setError(null);
    setLoading(true);
    try {
      const res = await fetch("/api/admin/login", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ username, password }),
      });
      const data = (await res.json()) as { ok?: boolean; error?: string };
      if (!res.ok) {
        setError(data.error || "Sign in failed. Please check your credentials.");
        return;
      }
      router.push("/admin");
      router.refresh();
    } catch {
      setError("Network error while signing in. Please try again.");
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="flex min-h-screen items-center justify-center bg-[#f4f6f4] px-4 py-12 text-ink">
      <div className="w-full max-w-md space-y-6 rounded-3xl border border-ink/10 bg-white p-8 shadow-xl">
        <div className="space-y-2 text-center">
          <div className="mx-auto grid h-12 w-12 place-items-center rounded-2xl bg-ink text-butter shadow-md">
            <Lock size={22} />
          </div>
          <h1 className="font-hand text-4xl font-bold text-ink">Scrapbook Admin</h1>
          <p className="text-sm text-ink/65">Sign in to customise your friendship scrapbook.</p>
        </div>

        {!configured && (
          <div
            role="alert"
            className="rounded-xl border border-tomato/40 bg-tomato/10 px-4 py-3 text-xs leading-relaxed text-ink"
          >
            Admin credentials are not configured on the server yet. Set{" "}
            <code className="rounded bg-white px-1 py-0.5 font-mono">ADMIN_USERNAME</code>,{" "}
            <code className="rounded bg-white px-1 py-0.5 font-mono">ADMIN_PASSWORD_HASH</code>, and{" "}
            <code className="rounded bg-white px-1 py-0.5 font-mono">ADMIN_SESSION_SECRET</code> in{" "}
            <code className="rounded bg-white px-1 py-0.5 font-mono">.env.local</code>.
          </div>
        )}

        <form onSubmit={handleSubmit} className="space-y-4">
          <div className="space-y-1.5">
            <label htmlFor="admin-username" className="block text-sm font-semibold text-ink/85">
              Username
            </label>
            <input
              id="admin-username"
              type="text"
              autoComplete="username"
              required
              value={username}
              onChange={(e) => setUsername(e.target.value)}
              placeholder="Enter admin username"
              className="w-full rounded-xl border border-ink/20 bg-[#fafbfa] px-4 py-2.5 text-sm text-ink focus:border-cobalt focus:outline-none focus:ring-2 focus:ring-cobalt/15"
            />
          </div>

          <div className="space-y-1.5">
            <label htmlFor="admin-password" className="block text-sm font-semibold text-ink/85">
              Password
            </label>
            <div className="relative">
              <input
                id="admin-password"
                type={showPass ? "text" : "password"}
                autoComplete="current-password"
                required
                value={password}
                onChange={(e) => setPassword(e.target.value)}
                placeholder="Enter password"
                className="w-full rounded-xl border border-ink/20 bg-[#fafbfa] px-4 py-2.5 pr-11 text-sm text-ink focus:border-cobalt focus:outline-none focus:ring-2 focus:ring-cobalt/15"
              />
              <button
                type="button"
                aria-label={showPass ? "Hide password" : "Show password"}
                onClick={() => setShowPass((s) => !s)}
                className="absolute right-3 top-1/2 -translate-y-1/2 text-ink/50 hover:text-ink"
              >
                {showPass ? <EyeOff size={18} /> : <Eye size={18} />}
              </button>
            </div>
          </div>

          {error && (
            <p role="alert" className="rounded-xl border border-tomato/40 bg-tomato/10 px-3.5 py-2.5 text-sm text-ink">
              {error}
            </p>
          )}

          <button
            type="submit"
            disabled={loading || !configured}
            className="flex w-full items-center justify-center gap-2 rounded-xl bg-ink px-5 py-3 text-sm font-semibold text-white transition hover:bg-ink/90 disabled:cursor-not-allowed disabled:opacity-60"
          >
            {loading ? <Loader2 size={16} className="animate-spin" /> : <Sparkles size={16} />}
            {loading ? "Signing in..." : "Sign in to Dashboard"}
          </button>
        </form>

        <div className="border-t border-ink/10 pt-4 text-center">
          <Link
            href="/"
            className="inline-flex items-center gap-1.5 text-xs font-medium text-ink/60 transition hover:text-ink"
          >
            <ArrowLeft size={14} />
            Back to public scrapbook
          </Link>
        </div>
      </div>
    </div>
  );
}
