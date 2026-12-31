import { useQuery } from "@tanstack/react-query";
import { createFileRoute, Link, useRouter } from "@tanstack/react-router";
import { LovableMark } from "@lovable.dev/cloud-auth-js/react";
import { useEffect, useState, type FormEvent } from "react";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { lovable } from "@/integrations/lovable";
import { supabase } from "@/integrations/supabase/client";
import { signInWithUsername, userQuery } from "@/lib/api";
import { pageHead } from "@/lib/head";

const RETURN_KEY = "campus-return-to";
const safePath = (value: unknown) =>
  typeof value === "string" && /^\/(?![/\\])/.test(value) ? value : undefined;

export const Route = createFileRoute("/auth")({
  validateSearch: (search: Record<string, unknown>): { redirect?: string } => {
    const redirect = safePath(search["redirect"]);
    return redirect ? { redirect } : {};
  },
  head: () => pageHead("User login | Smart Campus", "Sign in to request and follow bookings."),
  component: Auth,
});

type Mode = "in" | "up" | "forgot";
const titles: Record<Mode, string> = {
  in: "User login",
  up: "Create an account",
  forgot: "Reset your password",
};

function Auth() {
  const router = useRouter();
  const { redirect } = Route.useSearch();
  const { data: user } = useQuery(userQuery);
  const [mode, setMode] = useState<Mode>("in");
  const [name, setName] = useState("");
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState("");
  const [notice, setNotice] = useState("");

  useEffect(() => {
    if (redirect) sessionStorage.setItem(RETURN_KEY, redirect);
  }, [redirect]);
  useEffect(() => {
    if (!user) return;
    const target = redirect ?? safePath(sessionStorage.getItem(RETURN_KEY)) ?? "/my-bookings";
    sessionStorage.removeItem(RETURN_KEY);
    router.history.replace(target);
  }, [user, redirect, router]);

  function switchTo(next: Mode) {
    setMode(next);
    setError("");
    setNotice("");
  }

  async function social(provider: "google" | "lovable") {
    setError("");
    setBusy(true);
    const result = await lovable.auth.signInWithOAuth(provider, {
      redirect_uri: `${window.location.origin}/auth`,
    });
    if (result.error) setError("Sign-in did not finish. Please try again.");
    if (!result.redirected) setBusy(false);
  }

  async function submit(event: FormEvent) {
    event.preventDefault();
    setBusy(true);
    setError("");
    setNotice("");
    if (mode === "in") {
      if (email.includes("@")) {
        const { error: failure } = await supabase.auth.signInWithPassword({ email, password });
        if (failure) setError(failure.message);
      } else {
        await signInWithUsername(email, password).catch((failure: Error) =>
          setError(failure.message),
        );
      }
    } else if (mode === "up") {
      const { data, error: failure } = await supabase.auth.signUp({
        email,
        password,
        options: {
          data: { full_name: name.trim() },
          emailRedirectTo: `${window.location.origin}/auth`,
        },
      });
      if (failure) setError(failure.message);
      else if (!data.session) setNotice("Check your email and open the link to finish signing up.");
    } else {
      const { error: failure } = await supabase.auth.resetPasswordForEmail(email, {
        redirectTo: `${window.location.origin}/reset-password`,
      });
      if (failure) setError(failure.message);
      else setNotice("If that email has an account, a reset link is on its way.");
    }
    setBusy(false);
  }

  return (
    <div className="mx-auto max-w-sm px-4 py-14">
      <h1 className="text-3xl">{titles[mode]}</h1>
      {mode === "in" && (
        <p className="mt-2 text-muted-foreground">
          For students and faculty: request a resource and follow your bookings.
        </p>
      )}
      {mode !== "forgot" && (
        <>
          <div className="mt-7 grid gap-3">
            <Button
              type="button"
              variant="outline"
              disabled={busy}
              onClick={() => social("google")}
              className="h-10 gap-2.5 border-[#747775] bg-[#FFFFFF] px-3 font-google text-[#1F1F1F] hover:bg-[#F2F2F2] hover:text-[#1F1F1F]"
            >
              <svg aria-hidden="true" viewBox="0 0 24 24" className="size-[18px]!">
                <path
                  fill="#4285F4"
                  d="M23.49 12.27c0-.79-.07-1.54-.19-2.27H12v4.51h6.47c-.29 1.48-1.14 2.73-2.4 3.58v3h3.86c2.26-2.09 3.56-5.17 3.56-8.82z"
                />
                <path
                  fill="#34A853"
                  d="M12 24c3.24 0 5.95-1.08 7.93-2.91l-3.86-3c-1.08.72-2.45 1.16-4.07 1.16-3.13 0-5.78-2.11-6.73-4.96H1.29v3.09C3.26 21.3 7.31 24 12 24z"
                />
                <path
                  fill="#FBBC05"
                  d="M5.27 14.29c-.25-.72-.38-1.49-.38-2.29s.14-1.57.38-2.29V6.62H1.29C.47 8.24 0 10.06 0 12s.47 3.76 1.29 5.38l3.98-3.09z"
                />
                <path
                  fill="#EA4335"
                  d="M12 4.75c1.77 0 3.35.61 4.6 1.8l3.42-3.42C17.95 1.19 15.24 0 12 0 7.31 0 3.26 2.7 1.29 6.62l3.98 3.09c.95-2.85 3.6-4.96 6.73-4.96z"
                />
              </svg>
              Continue with Google
            </Button>
            <Button
              type="button"
              variant="outline"
              className="h-10"
              disabled={busy}
              onClick={() => social("lovable")}
            >
              <LovableMark className="size-[18px]!" />
              Continue with Lovable
            </Button>
          </div>
          <p className="my-6 text-center text-sm text-muted-foreground">or use your email</p>
        </>
      )}
      <form onSubmit={submit} className="mt-6 space-y-4">
        {mode === "up" && (
          <div className="space-y-1.5">
            <Label htmlFor="name">Name</Label>
            <Input
              id="name"
              required
              maxLength={100}
              autoComplete="name"
              value={name}
              onChange={(event) => setName(event.target.value)}
            />
          </div>
        )}
        <div className="space-y-1.5">
          <Label htmlFor="email">{mode === "in" ? "Email or username" : "Email"}</Label>
          <Input
            id="email"
            type={mode === "in" ? "text" : "email"}
            required
            autoCapitalize="none"
            autoComplete={mode === "in" ? "username" : "email"}
            value={email}
            onChange={(event) => setEmail(event.target.value)}
          />
        </div>
        {mode !== "forgot" && (
          <div className="space-y-1.5">
            <Label htmlFor="password">Password</Label>
            <Input
              id="password"
              type="password"
              required
              minLength={mode === "up" ? 8 : undefined}
              autoComplete={mode === "up" ? "new-password" : "current-password"}
              value={password}
              onChange={(event) => setPassword(event.target.value)}
            />
          </div>
        )}
        {error && (
          <p role="alert" className="text-sm font-medium text-destructive">
            {error}
          </p>
        )}
        {notice && (
          <p role="status" className="text-sm font-medium">
            {notice}
          </p>
        )}
        <Button type="submit" className="h-10 w-full" disabled={busy}>
          {mode === "in" ? "Sign in" : mode === "up" ? "Create account" : "Send reset link"}
        </Button>
      </form>
      <div className="mt-4 flex justify-between">
        <Button
          variant="link"
          className="px-0"
          onClick={() => switchTo(mode === "in" ? "up" : "in")}
        >
          {mode === "in" ? "Create an account" : "Back to sign in"}
        </Button>
        {mode === "in" && (
          <Button variant="link" className="px-0" onClick={() => switchTo("forgot")}>
            Forgot password?
          </Button>
        )}
      </div>
      {mode === "in" && (
        <Button asChild variant="link" className="px-0">
          <Link to="/admin-login">Administrator? Go to admin login</Link>
        </Button>
      )}
    </div>
  );
}
