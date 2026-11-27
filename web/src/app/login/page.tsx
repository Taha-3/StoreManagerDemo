"use client";
import { useRouter } from "next/navigation";
import { useState } from "react";
import { authClient } from "@/lib/auth-client";
export default function LoginPage() {
  const router = useRouter();
  const [mode, setMode] = useState<"signIn" | "signUp">("signIn");
  const [name, setName] = useState("");
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [error, setError] = useState("");
  async function handleSubmit(e: React.FormEvent) {
    e.preventDefault();
    setError("");
    // Better Auth's client calls /api/auth/sign-in/email or /api/auth/sign-up/email for us
    const result =
      mode === "signUp"
        ? await authClient.signUp.email({ name, email, password })
        : await authClient.signIn.email({ email, password });
    if (result.error) {
      setError(result.error.message ?? "Something went wrong");
      return;
    }
    router.push("/dashboard"); // logged in: the session cookie is now saved
  }
  return (
    <div className="card">
      <h1>{mode === "signUp" ? "Create an account" : "Log in"}</h1>
      <form onSubmit={handleSubmit} style={{ display: "grid", gap: 10, maxWidth: 320 }}>
        {mode === "signUp" && (
          <input placeholder="Name" value={name} onChange={(e) => setName(e.target.value)} required />
        )}
        <input placeholder="Email" type="email" value={email} onChange={(e) => setEmail(e.target.value)} required/>
        <input 
            placeholder="Password (8+ characters)"
          type="password"
          value={password}
          onChange={(e) => setPassword(e.target.value)}
          required
        />
        <button type="submit">{mode === "signUp" ? "Sign up" : "Log in"}</button>
      </form>
      {error && <p className="error">{error}</p>}
      <p>
        <button className="secondary" onClick={() => setMode(mode === "signUp" ? "signIn" : "signUp")}>
          {mode === "signUp" ? "I already have an account" : "I need an account"}
        </button>
      </p>
    </div>
  );
}