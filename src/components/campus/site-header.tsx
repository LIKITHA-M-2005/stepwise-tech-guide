import { useQuery, useQueryClient } from "@tanstack/react-query";
import { Link, useNavigate } from "@tanstack/react-router";
import { Button } from "@/components/ui/button";
import { supabase } from "@/integrations/supabase/client";
import { userQuery } from "@/lib/api";

const links = [
  { to: "/resources", label: "Resources" },
  { to: "/my-bookings", label: "My bookings" },
] as const;
const linkClass = "border-b-2 border-transparent py-2 text-board-muted hover:text-board-foreground";
const activeProps = { className: "border-busy! text-board-foreground!" };

export function SiteHeader() {
  const { data: user } = useQuery(userQuery);
  const queryClient = useQueryClient();
  const navigate = useNavigate();

  async function signOut() {
    await queryClient.cancelQueries();
    queryClient.clear();
    await supabase.auth.signOut();
    await navigate({ to: "/", replace: true });
  }

  return (
    <header className="bg-board text-board-foreground">
      <div className="mx-auto flex max-w-6xl flex-wrap items-center gap-x-6 gap-y-1 px-4 py-3 sm:px-6">
        <Link to="/" className="mr-auto flex items-center gap-2.5 text-lg font-bold">
          <img src="/favicon.svg" alt="" className="size-7" />
          Smart Campus
        </Link>
        <nav
          aria-label="Main"
          className="order-last flex w-full gap-5 text-sm font-medium sm:order-none sm:w-auto"
        >
          {links.map((link) => (
            <Link key={link.to} to={link.to} className={linkClass} activeProps={activeProps}>
              {link.label}
            </Link>
          ))}
          <Link
            to={user ? "/admin" : "/admin-login"}
            className={linkClass}
            activeProps={activeProps}
          >
            Admin
          </Link>
        </nav>
        <div className="flex flex-wrap gap-2">
          <Button variant="secondary" size="sm" asChild>
            <Link to="/auth" search={user ? { switch: true } : {}}>
              User login
            </Link>
          </Button>
          <Button size="sm" asChild className="bg-busy text-busy-foreground hover:bg-busy/90">
            <Link to="/admin-login">Admin login</Link>
          </Button>
          {user && (
            <Button
              variant="ghost"
              size="sm"
              onClick={signOut}
              title={user.email}
              className="hover:bg-board-foreground/10 hover:text-board-foreground"
            >
              Sign out
            </Button>
          )}
        </div>
      </div>
    </header>
  );
}
