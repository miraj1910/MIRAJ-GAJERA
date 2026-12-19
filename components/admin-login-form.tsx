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
    <section className="content-rail page-shell">
      <div className="mx-auto max-w-md rounded border border-line bg-surface p-6 shadow-panel sm:p-9">
        <span className="label-mono text-accent">Admin</span>
        <h1 className="mt-3 text-2xl font-semibold tracking-[-0.03em] text-ink">
          Sign in
        </h1>
        <p className="mt-3 text-sm leading-6 text-ink-muted">
          Enter the admin password to manage project records.
        </p>

        <form onSubmit={submitLogin} className="mt-8 space-y-5">
          <label className="block">
            <span className="label-mono text-ink-muted">Password</span>
            <input
              className="field mt-2 h-11"
              name="password"
              type="password"
              autoComplete="current-password"
              required
            />
          </label>

          <button
            className="btn-primary h-11 w-full disabled:cursor-not-allowed disabled:opacity-60"
            type="submit"
            disabled={isSubmitting}
          >
            {isSubmitting ? "Signing in..." : "Sign in"}
          </button>

          {error ? (
            <p
              className="rounded-[3px] border border-danger/25 bg-danger-soft px-3 py-2.5 font-mono text-xs leading-5 text-danger"
              role="alert"
            >
              {error}
            </p>
          ) : null}
        </form>
      </div>
    </section>
  );
}
