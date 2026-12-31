import { useQuery, useQueryClient } from "@tanstack/react-query";
import { createFileRoute, Link, useRouter } from "@tanstack/react-router";
import { useEffect, useState, type FormEvent } from "react";
import { SignedInNotice } from "@/components/campus/signed-in-notice";
import { SocialButtons, socialParams } from "@/components/campus/social-buttons";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { lovable } from "@/integrations/lovable";
import { supabase } from "@/integrations/supabase/client";
import { RETURN_KEY, signInWithUsername, userQuery } from "@/lib/api";
import { pageHead } from "@/lib/head";

const safePath = (value: unknown) =>
  typeof value === "string" && /^\/(?![/\\])/.test(value) ? value : undefined;

export const Route = createFileRoute("/auth")({
  validateSearch: (search: Record<string, unknown>): { redirect?: string; switch?: boolean } => {
    const redirect = safePath(search["redirect"]);
    // Set when someone already signed in opens this page to act as a user.
    return { ...(redirect && { redirect }), ...(search["switch"] === true && { switch: true }) };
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
  const queryClient = useQueryClient();
  const { redirect, switch: switching } = Route.useSearch();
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
    if (!user || switching) return;
    const target = redirect ?? safePath(sessionStorage.getItem(RETURN_KEY)) ?? "/my-bookings";
    sessionStorage.removeItem(RETURN_KEY);
    router.history.replace(target);
  }, [user, redirect, switching, router]);

  // While switching, the effect above stays off, so a finished sign-in moves on from here.
  function openBookings() {
    queryClient.removeQueries({ queryKey: ["admin"] });
    queryClient.removeQueries({ queryKey: ["bookings"] });
    router.history.replace("/my-bookings");
  }
  /** An unfinished admin sign-in must not send this user to the admin page. */
  function forgetReturn() {
    if (!redirect) sessionStorage.removeItem(RETURN_KEY);
  }

  function switchTo(next: Mode) {
    setMode(next);
    setError("");
    setNotice("");
  }

  async function social(provider: "google" | "lovable") {
    setError("");
    setBusy(true);
    forgetReturn();
    const result = await lovable.auth.signInWithOAuth(provider, {
      redirect_uri: `${window.location.origin}/auth`,
      ...socialParams(provider),
    });
    if (result.error) setError("Sign-in did not finish. Please try again.");
    if (result.redirected) return;
    setBusy(false);
    if (switching && !result.error) openBookings();
  }

  async function submit(event: FormEvent) {
    event.preventDefault();
    setBusy(true);
    setError("");
    setNotice("");
    forgetReturn();
    let signedIn = false;
    if (mode === "in") {
      if (email.includes("@")) {
        const { error: failure } = await supabase.auth.signInWithPassword({ email, password });
        if (failure) setError(failure.message);
        else signedIn = true;
      } else {
        await signInWithUsername(email, password).then(
          () => (signedIn = true),
          (failure: Error) => setError(failure.message),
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
      else signedIn = true;
    } else {
      const { error: failure } = await supabase.auth.resetPasswordForEmail(email, {
        redirectTo: `${window.location.origin}/reset-password`,
      });
      if (failure) setError(failure.message);
      else setNotice("If that email has an account, a reset link is on its way.");
    }
    setBusy(false);
    if (switching && signedIn) openBookings();
  }

  return (
    <div className="mx-auto max-w-sm px-4 py-14">
      <h1 className="text-3xl">{titles[mode]}</h1>
      {mode === "in" && (
        <p className="mt-2 text-muted-foreground">
          For students and faculty: request a resource and follow your bookings.
        </p>
      )}
      {user && switching && mode === "in" && !busy && (
        <SignedInNotice email={user.email} action="Continue as a user" onContinue={openBookings} />
      )}
      {mode !== "forgot" && (
        <>
          <SocialButtons disabled={busy} onChoose={social} />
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
