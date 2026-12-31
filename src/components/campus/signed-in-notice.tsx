import { Button } from "@/components/ui/button";

/** Shown on a login page to someone already signed in: keep this account or switch below. */
export function SignedInNotice({
  email,
  action,
  onContinue,
}: {
  email: string;
  action: string;
  onContinue: () => void;
}) {
  return (
    <div className="mt-6 border-y py-5">
      <p className="text-sm break-words">
        You are signed in as <strong>{email}</strong>.
      </p>
      <Button type="button" className="mt-3 h-10 w-full" onClick={onContinue}>
        {action}
      </Button>
      <p className="mt-4 text-sm text-muted-foreground">
        To use a different account, sign in with it below.
      </p>
    </div>
  );
}
