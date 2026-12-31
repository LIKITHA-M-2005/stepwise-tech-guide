import { createFileRoute, Link } from "@tanstack/react-router";
import { Legend, ResourceBoard } from "@/components/campus/resource-board";
import { Button } from "@/components/ui/button";
import { formatDate, today } from "@/lib/campus";
import { pageHead } from "@/lib/head";

export const Route = createFileRoute("/")({
  head: () =>
    pageHead(
      "Smart Campus Resource Management System",
      "See which college halls, classrooms, labs and equipment are free today, and request a booking.",
    ),
  component: Home,
});

const steps = [
  ["Find a free slot", "Pick a date and look for green on the day's timeline."],
  ["Send your request", "Say when you need it and what it is for."],
  ["Get a decision", "An administrator approves or rejects it. Follow it in My bookings."],
] as const;

function Home() {
  const date = today();
  return (
    <>
      <section className="bg-board text-board-foreground">
        <div className="mx-auto max-w-6xl px-4 pt-14 pb-16 sm:px-6 sm:pt-20 sm:pb-20">
          <h1 className="max-w-4xl text-4xl leading-[1.05] sm:text-6xl">
            Smart Campus Resource Management System
          </h1>
          <p className="mt-5 max-w-xl text-lg text-board-muted">
            Check halls, classrooms, labs and projectors in one place, then request the time you
            need. No calls, no paper forms.
          </p>
          <Button asChild size="lg" className="mt-8 bg-busy text-busy-foreground hover:bg-busy/90">
            <Link to="/resources">Find a resource</Link>
          </Button>
        </div>
      </section>
      <section className="mx-auto max-w-6xl px-4 py-12 sm:px-6">
        <div className="mb-6 flex flex-wrap items-end justify-between gap-3">
          <div>
            <h2 className="text-2xl">Today on campus</h2>
            <p className="text-muted-foreground">{formatDate(date)}</p>
          </div>
          <Legend />
        </div>
        <ResourceBoard date={date} limit={5} />
        <Button asChild variant="link" className="mt-3 px-0">
          <Link to="/resources">See all resources and other dates</Link>
        </Button>
      </section>
      <section className="bg-secondary">
        <div className="mx-auto max-w-6xl px-4 py-12 sm:px-6">
          <h2 className="text-2xl">How booking works</h2>
          <ol className="mt-6 grid gap-8 md:grid-cols-3">
            {steps.map(([title, text], i) => (
              <li key={title}>
                <h3 className="font-semibold">
                  {i + 1}. {title}
                </h3>
                <p className="mt-1 text-muted-foreground">{text}</p>
              </li>
            ))}
          </ol>
        </div>
      </section>
    </>
  );
}
