import { useQuery, useQueryClient } from "@tanstack/react-query";
import { createFileRoute, Link, useNavigate } from "@tanstack/react-router";
import { useState, type FormEvent } from "react";
import { SignedInNotice } from "@/components/campus/signed-in-notice";
import { SocialButtons, socialParams } from "@/components/campus/social-buttons";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { lovable } from "@/integrations/lovable";
import { supabase } from "@/integrations/supabase/client";
import { RETURN_KEY, signInWithUsername, userQuery } from "@/lib/api";
import { pageHead } from "@/lib/head";

export const Route = createFileRoute("/admin-login")({
  head: () =>
    pageHead("Admin login | Smart Campus", "Administrator sign-in for approving bookings."),
  component: AdminLogin,
});

function AdminLogin() {
  const navigate = useNavigate();
  const queryClient = useQueryClient();
  const { data: user } = useQuery(userQuery);
  const [username, setUsername] = useState("");
  const [password, setPassword] = useState("");
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState("");

  async function openAdmin() {
    queryClient.removeQueries({ queryKey: ["admin"] });
    queryClient.removeQueries({ queryKey: ["bookings"] });
    await navigate({ to: "/admin", replace: true });
  }

  async function social(provider: "google" | "lovable") {
    setBusy(true);
    setError("");
    // A full-page sign-in comes back through /auth, which reads this and opens the admin page.
    sessionStorage.setItem(RETURN_KEY, "/admin");
    const result = await lovable.auth.signInWithOAuth(provider, {
      redirect_uri: `${window.location.origin}/auth`,
      ...socialParams(provider),
    });
    if (result.redirected) return;
    sessionStorage.removeItem(RETURN_KEY);
    if (result.error) {
      setError("Sign-in did not finish. Please try again.");
      setBusy(false);
      return;
    }
    await openAdmin();
  }

  async function submit(event: FormEvent) {
    event.preventDefault();
    setBusy(true);
    setError("");
    try {
      if (username.includes("@")) {
        const { error: failure } = await supabase.auth.signInWithPassword({
          email: username.trim(),
          password,
        });
        if (failure) throw failure;
      } else {
        if (username.trim().toLowerCase() !== "admin") {
          throw new Error("Wrong username or password.");
        }
        await signInWithUsername(username, password);
      }
      await openAdmin();
    } catch (failure) {
      setError(failure instanceof Error ? failure.message : "Sign-in failed. Please try again.");
      setBusy(false);
    }
  }

  return (
    <div className="mx-auto max-w-sm px-4 py-14">
      <h1 className="text-3xl">Admin login</h1>
      <p className="mt-2 text-muted-foreground">Approve or reject requests and manage resources.</p>
      {user && !busy && (
        <SignedInNotice email={user.email} action="Open the admin page" onContinue={openAdmin} />
      )}
      <SocialButtons disabled={busy} onChoose={social} />
      <p className="my-6 text-center text-sm text-muted-foreground">or use your password</p>
      <form onSubmit={submit} className="space-y-4">
        <div className="space-y-1.5">
          <Label htmlFor="username">Email or username</Label>
          <Input
            id="username"
            required
            autoComplete="username"
            autoCapitalize="none"
            value={username}
            onChange={(event) => setUsername(event.target.value)}
          />
        </div>
        <div className="space-y-1.5">
          <Label htmlFor="password">Password</Label>
          <Input
            id="password"
            type="password"
            required
            autoComplete="current-password"
            value={password}
            onChange={(event) => setPassword(event.target.value)}
          />
        </div>
        {error && (
          <p role="alert" className="text-sm font-medium text-destructive">
            {error}
          </p>
        )}
        <Button type="submit" className="h-10 w-full" disabled={busy}>
          {busy ? "Signing in…" : "Sign in as admin"}
        </Button>
      </form>
      <Button asChild variant="link" className="mt-4 px-0">
        <Link to="/auth">Student or faculty? Go to user login</Link>
      </Button>
    </div>
  );
}
