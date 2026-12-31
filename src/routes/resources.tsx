import { createFileRoute } from "@tanstack/react-router";
import { Legend, ResourceBoard } from "@/components/campus/resource-board";
import { Page } from "@/components/campus/ui-bits";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { CATEGORIES, isDate, today } from "@/lib/campus";
import { pageHead } from "@/lib/head";

export const Route = createFileRoute("/resources")({
  validateSearch: (search: Record<string, unknown>): { type?: string; date?: string } => {
    const type = CATEGORIES.find((item) => item === search["type"]);
    const date = search["date"];
    return { ...(type ? { type } : {}), ...(isDate(date) ? { date } : {}) };
  },
  head: () =>
    pageHead(
      "Resources | Smart Campus",
      "Browse seminar halls, classrooms, labs and equipment, and check free times for any date.",
    ),
  component: Resources,
});

function Resources() {
  const search = Route.useSearch();
  const navigate = Route.useNavigate();
  const date = search.date ?? today();
  return (
    <Page title="Resources" intro="Choose a date to see what is free, then book the time you need.">
      <div className="mb-6 flex flex-wrap items-end gap-x-8 gap-y-4">
        <div>
          <Label htmlFor="date">Date</Label>
          <Input
            id="date"
            type="date"
            className="mt-1.5 w-44 bg-card"
            value={date}
            min={today()}
            onChange={(event) => {
              const next = event.target.value;
              if (isDate(next)) void navigate({ search: { ...search, date: next }, replace: true });
            }}
          />
        </div>
        <div role="group" aria-label="Filter by type" className="flex flex-wrap gap-2">
          {[undefined, ...CATEGORIES].map((type) => (
            <Button
              key={type ?? "all"}
              variant={search.type === type ? "default" : "outline"}
              aria-pressed={search.type === type}
              onClick={() =>
                navigate({
                  search: { ...(type ? { type } : {}), ...(search.date ? { date } : {}) },
                  replace: true,
                })
              }
            >
              {type ?? "All"}
            </Button>
          ))}
        </div>
        <div className="md:ml-auto">
          <Legend />
        </div>
      </div>
      <ResourceBoard date={date} type={search.type} />
    </Page>
  );
}
