import { useQueryClient } from "@tanstack/react-query";
import { createFileRoute, Link, useNavigate } from "@tanstack/react-router";
import { useState, type FormEvent } from "react";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { signInWithUsername } from "@/lib/api";
import { pageHead } from "@/lib/head";

export const Route = createFileRoute("/admin-login")({
  head: () =>
    pageHead("Admin login | Smart Campus", "Administrator sign-in for approving bookings."),
  component: AdminLogin,
});

function AdminLogin() {
  const navigate = useNavigate();
  const queryClient = useQueryClient();
  const [username, setUsername] = useState("");
  const [password, setPassword] = useState("");
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState("");

  async function submit(event: FormEvent) {
    event.preventDefault();
    setBusy(true);
    setError("");
    try {
      if (username.trim().toLowerCase() !== "admin") throw new Error("Wrong username or password.");
      await signInWithUsername(username, password);
      queryClient.removeQueries({ queryKey: ["admin"] });
      queryClient.removeQueries({ queryKey: ["bookings"] });
      await navigate({ to: "/admin", replace: true });
    } catch (failure) {
      setError(failure instanceof Error ? failure.message : "Sign-in failed. Please try again.");
      setBusy(false);
    }
  }

  return (
    <div className="mx-auto max-w-sm px-4 py-14">
      <h1 className="text-3xl">Admin login</h1>
      <p className="mt-2 text-muted-foreground">Approve or reject requests and manage resources.</p>
      <form onSubmit={submit} className="mt-7 space-y-4">
        <div className="space-y-1.5">
          <Label htmlFor="username">Username</Label>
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
