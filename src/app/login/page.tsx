"use client";

import { useState } from "react";
import { useRouter } from "next/navigation";
import Link from "next/link";
import {
  GraduationCap,
  Lock,
  Mail,
  ArrowRight,
  AlertCircle,
} from "lucide-react";

export default function LoginPage() {
  const router = useRouter();
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [error, setError] = useState<string | null>(null);
  const [loading, setLoading] = useState(false);

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setError(null);
    setLoading(true);

    try {
      const res = await fetch("/api/auth/login", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ email, password }),
      });

      const data = await res.json();

      if (!res.ok) {
        setError(data.error || "Authentication failed. Check your credentials.");
        setLoading(false);
        return;
      }

      const role = data.user.role;
      if (role === "ADMIN") router.push("/admin");
      else if (role === "FACULTY") router.push("/faculty");
      else router.push("/student");

      router.refresh();
    } catch {
      setError("An unexpected network error occurred.");
      setLoading(false);
    }
  };

  return (
    <div className="min-h-screen flex flex-col justify-center items-center px-4 bg-[#FBF9F5] py-12">
      <div className="w-full max-w-lg">
        {/* Institutional Crest / Logo */}
        <div className="text-center mb-8">
          <Link href="/" className="inline-flex items-center space-x-3 group mb-4">
            <div className="w-12 h-12 rounded-lg bg-[#163828] flex items-center justify-center text-[#FBF9F5] shadow-sm">
              <GraduationCap className="w-7 h-7" />
            </div>
            <span className="font-serif text-2xl font-medium text-[#18221D] tracking-tight">
              MERIDIAN
            </span>
          </Link>
          <h1 className="font-serif text-2xl font-semibold text-[#18221D]">
            Institutional Authentication
          </h1>
          <p className="text-xs text-[#75837B] mt-1">
            Access secure examination portals and governance services
          </p>
        </div>

        {/* Card */}
        <div className="bg-[#FFFFFF] border border-[#E8E3DA] rounded-xl p-8 shadow-[0_4px_24px_-4px_rgba(24,34,29,0.06)]">
          {error && (
            <div
              className="mb-6 p-3.5 rounded-md bg-[#8C1D2F]/10 border border-[#8C1D2F]/30 text-[#8C1D2F] text-xs flex items-start"
              role="alert"
            >
              <AlertCircle className="w-4 h-4 mr-2 flex-shrink-0 mt-0.5" />
              <span>{error}</span>
            </div>
          )}

          <form onSubmit={handleSubmit} className="space-y-4">
            <div>
              <label
                htmlFor="email"
                className="block text-xs font-semibold uppercase tracking-wider text-[#48544E] mb-1.5"
              >
                Institutional Email Address
              </label>
              <div className="relative">
                <Mail className="w-4 h-4 absolute left-3 top-1/2 -translate-y-1/2 text-[#75837B]" />
                <input
                  id="email"
                  type="email"
                  required
                  value={email}
                  onChange={(e) => {
                    setEmail(e.target.value);
                  }}
                  placeholder="name@meridian.edu"
                  className="w-full pl-9 pr-3 py-2 text-sm bg-[#FBF9F5] border border-[#E8E3DA] rounded-md focus:bg-[#FFFFFF] focus:border-[#163828] text-[#18221D] transition-colors"
                />
              </div>
            </div>

            <div>
              <label
                htmlFor="password"
                className="block text-xs font-semibold uppercase tracking-wider text-[#48544E] mb-1.5"
              >
                Institutional Password
              </label>
              <div className="relative">
                <Lock className="w-4 h-4 absolute left-3 top-1/2 -translate-y-1/2 text-[#75837B]" />
                <input
                  id="password"
                  type="password"
                  required
                  value={password}
                  onChange={(e) => setPassword(e.target.value)}
                  placeholder="••••••••••••"
                  className="w-full pl-9 pr-3 py-2 text-sm bg-[#FBF9F5] border border-[#E8E3DA] rounded-md focus:bg-[#FFFFFF] focus:border-[#163828] text-[#18221D] transition-colors font-mono"
                />
              </div>
            </div>

            <button
              type="submit"
              disabled={loading}
              className="w-full mt-2 py-2.5 px-4 rounded-md bg-[#163828] hover:bg-[#1E4D38] text-[#FFFFFF] text-sm font-medium flex items-center justify-center transition-colors shadow-sm disabled:opacity-70 cursor-pointer"
            >
              <span>{loading ? "Authenticating Session…" : "Sign In to Meridian"}</span>
              <ArrowRight className="w-4 h-4 ml-2" />
            </button>
          </form>

          <p className="mt-6 pt-5 border-t border-[#E8E3DA] text-[11px] text-[#75837B] text-center">
            Sign in with your institutional account. For local setup, configure your own demo password and run{" "}
            <code className="font-mono text-[#18221D]">npm run db:seed</code>.
          </p>
        </div>

        <div className="text-center mt-6">
          <Link
            href="/"
            className="text-xs text-[#75837B] hover:text-[#18221D] underline underline-offset-4"
          >
            ← Return to Meridian University Home
          </Link>
        </div>
      </div>
    </div>
  );
}
