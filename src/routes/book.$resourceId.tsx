import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { createFileRoute, Link, useNavigate } from "@tanstack/react-router";
import { useState, type FormEvent } from "react";
import { toast } from "sonner";
import { DayStrip } from "@/components/campus/resource-board";
import { LoadError, Page } from "@/components/campus/ui-bits";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";
import { Skeleton } from "@/components/ui/skeleton";
import { Textarea } from "@/components/ui/textarea";
import { api, availabilityQuery, resourcesQuery, userQuery } from "@/lib/api";
import { bookingSchema, isDate, overlaps, TIMES, today, type Booking } from "@/lib/campus";
import { pageHead } from "@/lib/head";

export const Route = createFileRoute("/book/$resourceId")({
  validateSearch: (search: Record<string, unknown>): { date?: string } => {
    const date = search["date"];
    return isDate(date) ? { date } : {};
  },
  head: () =>
    pageHead("Request a booking | Smart Campus", "Choose a date and time and send your request."),
  component: Book,
});

function TimeSelect({
  id,
  label,
  value,
  onChange,
}: {
  id: string;
  label: string;
  value: string;
  onChange: (value: string) => void;
}) {
  return (
    <div>
      <Label htmlFor={id}>{label}</Label>
      <Select value={value} onValueChange={onChange}>
        <SelectTrigger id={id} className="mt-1.5 bg-card">
          <SelectValue />
        </SelectTrigger>
        <SelectContent className="max-h-72">
          {TIMES.map((time) => (
            <SelectItem key={time} value={time}>
              {time}
            </SelectItem>
          ))}
        </SelectContent>
      </Select>
    </div>
  );
}

function Book() {
  const { resourceId } = Route.useParams();
  const search = Route.useSearch();
  const navigate = useNavigate();
  const queryClient = useQueryClient();
  const [date, setDate] = useState(search.date ?? today());
  const [start, setStart] = useState("10:00");
  const [end, setEnd] = useState("11:00");
  const [name, setName] = useState<string | null>(null);
  const [purpose, setPurpose] = useState("");
  const [problem, setProblem] = useState("");

  const { data: user, isPending: checkingUser } = useQuery(userQuery);
  const resources = useQuery(resourcesQuery);
  const availability = useQuery({ ...availabilityQuery(date), enabled: isDate(date) });
  const book = useMutation({
    mutationFn: (body: unknown) => api<Booking>("/bookings", "POST", body),
    onSuccess: async () => {
      void queryClient.invalidateQueries({ queryKey: ["bookings"] });
      void queryClient.invalidateQueries({ queryKey: ["admin"] });
      toast.success("Request sent. An administrator will review it.");
      await navigate({ to: "/my-bookings" });
    },
    onError: (error) => {
      setProblem(error.message);
      void availability.refetch();
    },
  });

  if (resources.error) {
    return (
      <Page title="Request a booking">
        <LoadError error={resources.error} retry={() => resources.refetch()} />
      </Page>
    );
  }
  if (!resources.data) {
    return (
      <Page title="Request a booking">
        <Skeleton className="h-96 max-w-2xl" />
      </Page>
    );
  }
  const resource = resources.data.find((item) => String(item.id) === resourceId);
  if (!resource) {
    return (
      <Page title="Not available" intro="This resource cannot be booked right now.">
        <Button asChild>
          <Link to="/resources">See all resources</Link>
        </Button>
      </Page>
    );
  }

  const slots = availability.data?.filter((slot) => slot.resource_id === resource.id) ?? [];
  const clash = slots.some((slot) => overlaps(slot, { start_time: start, end_time: end }));
  const message =
    problem || (clash ? "This resource is already booked for part of that time." : "");

  function submit(event: FormEvent) {
    event.preventDefault();
    const parsed = bookingSchema.safeParse({
      resource_id: resource?.id,
      requester_name: name ?? user?.name ?? "",
      booking_date: date,
      start_time: start,
      end_time: end,
      purpose,
    });
    if (!parsed.success) {
      setProblem(parsed.error.issues[0]?.message ?? "Check the form");
      return;
    }
    setProblem("");
    book.mutate(parsed.data);
  }
  const change = (set: (value: string) => void) => (value: string) => {
    setProblem("");
    set(value);
  };

  return (
    <Page
      title={`Book ${resource.name}`}
      intro={`${resource.location}${resource.capacity > 0 ? `, ${resource.capacity} seats` : ""}`}
    >
      <form onSubmit={submit} className="max-w-2xl space-y-6">
        <div className="grid gap-4 sm:grid-cols-3">
          <div>
            <Label htmlFor="date">Date</Label>
            <Input
              id="date"
              type="date"
              required
              min={today()}
              value={date}
              onChange={(event) => change(setDate)(event.target.value)}
              className="mt-1.5 bg-card"
            />
          </div>
          <TimeSelect id="start" label="Start time" value={start} onChange={change(setStart)} />
          <TimeSelect id="end" label="End time" value={end} onChange={change(setEnd)} />
        </div>
        {availability.isLoading ? (
          <Skeleton className="h-9" />
        ) : availability.error ? (
          <LoadError error={availability.error} retry={() => availability.refetch()} />
        ) : (
          <DayStrip slots={slots} />
        )}
        <div>
          <Label htmlFor="name">Your name</Label>
          <Input
            id="name"
            required
            maxLength={100}
            value={name ?? user?.name ?? ""}
            onChange={(event) => change(setName)(event.target.value)}
            className="mt-1.5 bg-card"
          />
          {user && (
            <p className="mt-1.5 text-sm text-muted-foreground">Requesting as {user.email}</p>
          )}
        </div>
        <div>
          <Label htmlFor="purpose">Purpose</Label>
          <Textarea
            id="purpose"
            required
            maxLength={500}
            value={purpose}
            onChange={(event) => change(setPurpose)(event.target.value)}
            className="mt-1.5 bg-card"
          />
        </div>
        {message && (
          <p role="alert" className="font-medium text-destructive">
            {message}
          </p>
        )}
        {user ? (
          <Button type="submit" size="lg" disabled={book.isPending}>
            {book.isPending ? "Sending…" : "Send request"}
          </Button>
        ) : (
          !checkingUser && (
            <Button asChild size="lg">
              <Link to="/auth" search={{ redirect: `/book/${resource.id}?date=${date}` }}>
                Sign in to book
              </Link>
            </Button>
          )
        )}
      </form>
    </Page>
  );
}
