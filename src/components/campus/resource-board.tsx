import { useQuery } from "@tanstack/react-query";
import { Link } from "@tanstack/react-router";
import { Button } from "@/components/ui/button";
import { Skeleton } from "@/components/ui/skeleton";
import { availabilityQuery, resourcesQuery } from "@/lib/api";
import { DAY_END, DAY_START, toMinutes, type BusySlot, type Resource } from "@/lib/campus";
import { LoadError } from "./ui-bits";

const position = (time: string) => {
  const percent = ((toMinutes(time) - DAY_START * 60) / ((DAY_END - DAY_START) * 60)) * 100;
  return Math.min(100, Math.max(0, percent));
};

export function DayStrip({ slots }: { slots: BusySlot[] }) {
  const label = slots.length
    ? `Booked ${slots.map((s) => `${s.start_time.slice(0, 5)} to ${s.end_time.slice(0, 5)}`).join(", ")}`
    : "Free all day";
  return (
    <div>
      <div
        role="img"
        aria-label={label}
        className="relative h-9 overflow-hidden rounded-sm bg-free"
      >
        {Array.from({ length: DAY_END - DAY_START - 1 }, (_, i) => (
          <span
            key={i}
            className="absolute inset-y-0 w-px bg-background/70"
            style={{ left: `${((i + 1) / (DAY_END - DAY_START)) * 100}%` }}
          />
        ))}
        {slots.map((slot) => (
          <span
            key={slot.start_time}
            title={`${slot.start_time.slice(0, 5)}–${slot.end_time.slice(0, 5)}`}
            className="absolute inset-y-0 rounded-sm bg-busy"
            style={{
              left: `${position(slot.start_time)}%`,
              width: `${position(slot.end_time) - position(slot.start_time)}%`,
            }}
          />
        ))}
      </div>
      <p className="mt-1.5 text-xs text-muted-foreground">{label}</p>
    </div>
  );
}

const columns = "md:grid md:grid-cols-[15rem_minmax(0,1fr)_auto] md:items-center md:gap-8";

export function ResourceBoard({
  date,
  type,
  limit,
}: {
  date: string;
  type?: string | undefined;
  limit?: number;
}) {
  const resources = useQuery(resourcesQuery);
  const availability = useQuery(availabilityQuery(date));
  const error = resources.error ?? availability.error;

  if (error) {
    return (
      <LoadError
        error={error}
        retry={() => {
          void resources.refetch();
          void availability.refetch();
        }}
      />
    );
  }
  if (!resources.data || !availability.data) {
    return (
      <div className="space-y-4" aria-label="Loading resources">
        {Array.from({ length: limit ?? 6 }, (_, i) => (
          <Skeleton key={i} className="h-20 w-full" />
        ))}
      </div>
    );
  }

  const shown = resources.data.filter((r) => !type || r.category === type).slice(0, limit);
  if (!shown.length) return <p className="border-y py-10">No resources of this type yet.</p>;

  return (
    <div>
      <div className={`hidden pb-2 text-xs text-muted-foreground ${columns}`} aria-hidden="true">
        <div className="col-start-2 flex justify-between">
          {["07:00", "10:30", "14:00", "17:30", "21:00"].map((time) => (
            <span key={time}>{time}</span>
          ))}
        </div>
        <span className="invisible w-20" />
      </div>
      <ul className="divide-y border-y">
        {shown.map((resource) => (
          <BoardRow
            key={resource.id}
            resource={resource}
            date={date}
            slots={availability.data.filter((slot) => slot.resource_id === resource.id)}
          />
        ))}
      </ul>
    </div>
  );
}

function BoardRow({
  resource,
  slots,
  date,
}: {
  resource: Resource;
  slots: BusySlot[];
  date: string;
}) {
  return (
    <li className={`space-y-3 py-5 md:space-y-0 ${columns}`}>
      <div>
        <h3 className="font-semibold">{resource.name}</h3>
        <p className="text-sm text-muted-foreground">{resource.location}</p>
        <p className="text-sm text-muted-foreground">
          {resource.category}
          {resource.capacity > 0 && `, ${resource.capacity} seats`}
        </p>
      </div>
      <DayStrip slots={slots} />
      <Button asChild className="w-20">
        <Link
          to="/book/$resourceId"
          params={{ resourceId: String(resource.id) }}
          search={{ date }}
          aria-label={`Book ${resource.name}`}
        >
          Book
        </Link>
      </Button>
    </li>
  );
}

export function Legend() {
  return (
    <div className="flex gap-5 text-sm text-muted-foreground">
      <span className="flex items-center gap-2">
        <span className="size-3.5 rounded-sm bg-free" /> Free
      </span>
      <span className="flex items-center gap-2">
        <span className="size-3.5 rounded-sm bg-busy" /> Booked
      </span>
    </div>
  );
}
