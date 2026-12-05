"use client";

import { useState } from "react";

export function AdminLoginForm() {
  const [error, setError] = useState("");
  const [isSubmitting, setIsSubmitting] = useState(false);

  async function submitLogin(event: React.FormEvent<HTMLFormElement>) {
    event.preventDefault();
    if (isSubmitting) return;

    setError("");
    setIsSubmitting(true);

    try {
      const formData = new FormData(event.currentTarget);
      const response = await fetch("/api/admin/login", {
        method: "POST",
        body: new URLSearchParams(formData as never),
        headers: { "Content-Type": "application/x-www-form-urlencoded" },
        redirect: "follow"
      });
      const responseText = await response.text();
      let body: { error?: unknown } = {};

      try {
        body = responseText ? (JSON.parse(responseText) as { error?: unknown }) : {};
      } catch {
        body = {};
      }

      if (!response.ok || !response.url.endsWith("/admin/projects")) {
        setError(
          typeof body.error === "string" && body.error.trim()
            ? body.error
            : "Unable to authenticate. Please try again."
        );
        return;
      }

      window.location.assign("/admin/projects");
    } catch {
      setError("Unable to reach the server. Check your connection and try again.");
    } finally {
      setIsSubmitting(false);
    }
  }

  return (
    <section className="content-rail pt-[150px] md:pt-[122px]">
      <div className="mx-auto max-w-md terminal-border p-8">
        <h1 className="font-mono text-2xl font-bold text-shell-text">
          ADMIN_ACCESS
        </h1>
        <p className="mt-3 text-sm leading-6 text-shell-muted">
          Enter the admin password to manage project records.
        </p>
        <form onSubmit={submitLogin} className="mt-8 space-y-5">
          <label className="block">
            <span className="font-mono text-xs uppercase tracking-[0.2em] text-shell-muted">
              Password
            </span>
            <input
              className="mt-2 h-11 w-full border border-white/[0.12] bg-shell-black px-3 font-mono text-sm text-shell-text outline-none focus:border-shell-green"
              name="password"
              type="password"
              required
            />
          </label>
            <button
            className="focus-ring inline-flex h-11 w-full items-center justify-center rounded bg-shell-green px-5 font-mono text-sm font-bold text-shell-black"
              type="submit"
              disabled={isSubmitting}
            >
            {isSubmitting ? "AUTHENTICATING..." : "AUTHENTICATE"}
            </button>
          {error ? (
            <p className="font-mono text-xs uppercase tracking-[0.12em] text-red-400" role="alert">
              {error}
            </p>
          ) : null}
        </form>
      </div>
    </section>
  );
}
