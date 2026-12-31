import type { ReactNode } from "react";
import { Button } from "@/components/ui/button";
import type { Status } from "@/lib/campus";
import { cn } from "@/lib/utils";

const statusStyle: Record<Status, string> = {
  Pending: "bg-busy-soft text-busy-foreground",
  Approved: "bg-free text-foreground",
  Rejected: "bg-destructive/10 text-destructive",
  Cancelled: "bg-muted text-muted-foreground",
};

export function StatusBadge({ status }: { status: Status }) {
  return (
    <span className={cn("rounded-sm px-2 py-1 text-xs font-semibold", statusStyle[status])}>
      {status}
    </span>
  );
}

export function LoadError({ error, retry }: { error: Error; retry: () => void }) {
  return (
    <div role="alert" className="flex flex-wrap items-center gap-4 border-y py-6">
      <p>{error.message}</p>
      <Button variant="outline" onClick={retry}>
        Try again
      </Button>
    </div>
  );
}

export function Page({
  title,
  intro,
  children,
}: {
  title: string;
  intro?: ReactNode;
  children: ReactNode;
}) {
  return (
    <div className="mx-auto max-w-6xl px-4 py-10 sm:px-6">
      <h1 className="text-3xl sm:text-4xl">{title}</h1>
      {intro && <p className="mt-2 max-w-prose text-muted-foreground">{intro}</p>}
      <div className="mt-8">{children}</div>
    </div>
  );
}
