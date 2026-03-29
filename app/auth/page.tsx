"use client";

import { useState } from "react";
import { supabase } from "@/lib/supabase";
import { useRouter } from "next/navigation";

export default function AuthPage() {
  const router = useRouter();

  const [isLogin, setIsLogin] = useState(true);
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [loading, setLoading] = useState(false);

  const handleAuth = async () => {
    try {
      if (!email || !password) {
        alert("Заполни email и password");
        return;
      }

      setLoading(true);

      if (isLogin) {
        const { error } = await supabase.auth.signInWithPassword({
          email,
          password,
        });

        if (error) {
          alert(error.message);
          return;
        }

        router.push("/");
        router.refresh();
      } else {
        const { error } = await supabase.auth.signUp({
          email,
          password,
        });

        if (error) {
          alert(error.message);
          return;
        }

        alert("Аккаунт создан. Теперь войди.");
        setIsLogin(true);
      }
    } catch (error) {
      console.error("AUTH ERROR:", error);
      alert("Ошибка сети. Проверь .env.local или блокировку антивирусом/браузером.");
    } finally {
      setLoading(false);
    }
  };

  return (
    <main className="flex min-h-screen items-center justify-center bg-zinc-950 px-4 text-white">
      <div className="w-full max-w-md rounded-3xl border border-zinc-800 bg-zinc-900 p-8 shadow-2xl">
        <p className="mb-2 text-sm text-zinc-400">Bank App</p>
        <h1 className="mb-6 text-3xl font-semibold text-white">
          {isLogin ? "Login" : "Create account"}
        </h1>

        <div className="space-y-4">
          <input
            type="email"
            placeholder="Email"
            value={email}
            onChange={(e) => setEmail(e.target.value)}
            className="w-full rounded-xl border border-zinc-800 bg-zinc-950 px-3 py-3 text-sm text-white outline-none placeholder:text-zinc-500 focus:border-zinc-600"
          />

          <input
            type="password"
            placeholder="Password"
            value={password}
            onChange={(e) => setPassword(e.target.value)}
            className="w-full rounded-xl border border-zinc-800 bg-zinc-950 px-3 py-3 text-sm text-white outline-none placeholder:text-zinc-500 focus:border-zinc-600"
          />

          <button
            onClick={handleAuth}
            disabled={loading}
            className="w-full rounded-xl bg-white px-4 py-3 text-sm font-medium text-black transition hover:opacity-90 disabled:cursor-not-allowed disabled:opacity-60"
          >
            {loading ? "Loading..." : isLogin ? "Login" : "Sign up"}
          </button>

          <button
            onClick={() => setIsLogin(!isLogin)}
            className="w-full text-sm text-zinc-400 transition hover:text-white"
          >
            {isLogin
              ? "No account? Create one"
              : "Already have an account? Login"}
          </button>
        </div>
      </div>
    </main>
  );
}