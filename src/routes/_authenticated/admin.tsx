import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { createFileRoute, Link } from "@tanstack/react-router";
import { useState } from "react";
import { toast } from "sonner";
import { ResourceManager } from "@/components/campus/resource-manager";
import { LoadError, Page, StatusBadge } from "@/components/campus/ui-bits";
import { Button } from "@/components/ui/button";
import { Skeleton } from "@/components/ui/skeleton";
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs";
import { adminBookingsQuery, api, ApiError, summaryQuery } from "@/lib/api";
import { formatDate, STATUSES, type Booking } from "@/lib/campus";
import { pageHead } from "@/lib/head";

export const Route = createFileRoute("/_authenticated/admin")({
  head: () => pageHead("Admin | Smart Campus", "Review booking requests and manage resources."),
  component: Admin,
});

function Admin() {
  const { user } = Route.useRouteContext();
  const { data, error, refetch } = useQuery(summaryQuery);

  if (error instanceof ApiError && error.status === 403) {
    return (
      <Page
        title="Administrators only"
        intro={`You are signed in as ${user.email ?? "a student or faculty member"}, which cannot approve bookings. Use the admin login instead.`}
      >
        <Button asChild>
          <Link to="/admin-login">Admin login</Link>
        </Button>
      </Page>
    );
  }
  if (error) {
    return (
      <Page title="Admin">
        <LoadError error={error} retry={() => refetch()} />
      </Page>
    );
  }

  const counts = data && [
    ["Active resources", data.total_resources],
    ["Pending requests", data.pending_requests],
    ["Approved bookings", data.approved_bookings],
    ["Upcoming bookings", data.upcoming_bookings],
  ];
  return (
    <Page title="Admin">
      {counts ? (
        <dl className="grid grid-cols-2 gap-6 border-y py-6 md:grid-cols-4">
          {counts.map(([label, value]) => (
            <div key={label} className="flex flex-col-reverse">
              <dt className="text-sm text-muted-foreground">{label}</dt>
              <dd className="text-4xl font-bold tabular-nums">{value}</dd>
            </div>
          ))}
        </dl>
      ) : (
        <Skeleton className="h-28" />
      )}
      <Tabs defaultValue="requests" className="mt-8">
        <TabsList>
          <TabsTrigger value="requests">Booking requests</TabsTrigger>
          <TabsTrigger value="resources">Resources</TabsTrigger>
        </TabsList>
        <TabsContent value="requests">
          <Requests />
        </TabsContent>
        <TabsContent value="resources">
          <ResourceManager />
        </TabsContent>
      </Tabs>
    </Page>
  );
}

function Requests() {
  const queryClient = useQueryClient();
  const [status, setStatus] = useState("Pending");
  const { data, error, refetch } = useQuery(adminBookingsQuery(status));
  const decide = useMutation({
    mutationFn: (input: { id: number; status: "Approved" | "Rejected" }) =>
      api<Booking>(`/admin/bookings/${input.id}/decision`, "PATCH", { status: input.status }),
    onSuccess: (booking) => toast.success(`Request ${booking.status.toLowerCase()}.`),
    onError: (failure) => toast.error(failure.message),
    onSettled: () => {
      void queryClient.invalidateQueries({ queryKey: ["availability"] });
      void queryClient.invalidateQueries({ queryKey: ["bookings"] });
      return queryClient.invalidateQueries({ queryKey: ["admin"] });
    },
  });

  return (
    <div className="pt-4">
      <div role="group" aria-label="Filter by status" className="mb-4 flex flex-wrap gap-2">
        {[...STATUSES, "All"].map((item) => (
          <Button
            key={item}
            size="sm"
            variant={status === item ? "default" : "outline"}
            aria-pressed={status === item}
            onClick={() => setStatus(item)}
          >
            {item}
          </Button>
        ))}
      </div>
      {error ? (
        <LoadError error={error} retry={() => refetch()} />
      ) : !data ? (
        <Skeleton className="h-48" />
      ) : data.length === 0 ? (
        <p className="border-y py-10">Nothing here right now.</p>
      ) : (
        <>
          <ul className="divide-y border-y">
            {data.map((booking) => (
              <li key={booking.id} className="flex flex-wrap items-center gap-x-6 gap-y-3 py-5">
                <div className="min-w-0 flex-1 basis-72">
                  <h2 className="text-lg">{booking.resource?.name}</h2>
                  <p className="text-sm">
                    {formatDate(booking.booking_date)}, {booking.start_time.slice(0, 5)} to{" "}
                    {booking.end_time.slice(0, 5)}
                  </p>
                  <p className="text-sm break-words text-muted-foreground">
                    {booking.requester_name} ({booking.requester_email}): {booking.purpose}
                  </p>
                </div>
                {booking.status === "Pending" ? (
                  <div className="flex gap-2">
                    <Button
                      disabled={decide.isPending}
                      onClick={() => decide.mutate({ id: booking.id, status: "Approved" })}
                    >
                      Approve
                    </Button>
                    <Button
                      variant="outline"
                      disabled={decide.isPending}
                      onClick={() => decide.mutate({ id: booking.id, status: "Rejected" })}
                    >
                      Reject
                    </Button>
                  </div>
                ) : (
                  <StatusBadge status={booking.status} />
                )}
              </li>
            ))}
          </ul>
          {data.length === 200 && (
            <p className="mt-3 text-sm text-muted-foreground">Showing the first 200 requests.</p>
          )}
        </>
      )}
    </div>
  );
}
