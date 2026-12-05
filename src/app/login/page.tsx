"use client";

import { useState } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { Sprout } from "lucide-react";

export default function LoginPage() {
  const router = useRouter();
  const [email, setEmail] = useState("rahima@greencity.demo");
  const [password, setPassword] = useState("demo1234");
  const [error, setError] = useState("");
  const [busy, setBusy] = useState(false);

  const submit = async (e: React.FormEvent) => {
    e.preventDefault();
    setError("");
    setBusy(true);
    try {
      const res = await fetch("/api/auth/login", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ email, password }),
      });
      const json = (await res.json()) as { success: boolean; message: string };
      if (!json.success) throw new Error(json.message);
      router.push("/game");
      router.refresh();
    } catch (err) {
      setError(err instanceof Error ? err.message : "Sign-in failed.");
    } finally {
      setBusy(false);
    }
  };

  return (
    <main className="flex min-h-screen items-center justify-center bg-forest-deep px-4 text-cream">
      <form onSubmit={submit} className="w-full max-w-sm rounded-3xl bg-white p-6 text-ink shadow-2xl">
        <div className="flex items-center gap-2">
          <Sprout className="h-6 w-6 text-forest-fresh" />
          <h1 className="text-xl font-bold text-forest-deep">Sign in to Green City</h1>
        </div>
        <p className="mt-1 text-sm text-muted">Demo account: rahima@greencity.demo / demo1234</p>
        <label className="mt-4 block text-sm font-semibold">
          Email
          <input
            type="email"
            value={email}
            onChange={(e) => setEmail(e.target.value)}
            required
            className="mt-1 w-full rounded-xl border px-3 py-2"
          />
        </label>
        <label className="mt-3 block text-sm font-semibold">
          Password
          <input
            type="password"
            value={password}
            onChange={(e) => setPassword(e.target.value)}
            required
            className="mt-1 w-full rounded-xl border px-3 py-2"
          />
        </label>
        {error && <p className="mt-3 rounded-xl bg-red-50 px-3 py-2 text-sm text-red-700">{error}</p>}
        <button
          type="submit"
          disabled={busy}
          className="mt-4 w-full rounded-full bg-forest py-2.5 font-semibold text-cream disabled:opacity-50"
        >
          {busy ? "Signing in…" : "Sign in & play"}
        </button>
        <p className="mt-3 text-center text-sm text-muted">
          New here?{" "}
          <Link href="/register" className="font-semibold text-forest">
            Create an account
          </Link>
        </p>
      </form>
    </main>
  );
}
