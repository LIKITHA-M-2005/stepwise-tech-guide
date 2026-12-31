import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { createFileRoute, Link } from "@tanstack/react-router";
import { toast } from "sonner";
import { LoadError, Page, StatusBadge } from "@/components/campus/ui-bits";
import { Button } from "@/components/ui/button";
import { Skeleton } from "@/components/ui/skeleton";
import { api, myBookingsQuery } from "@/lib/api";
import { formatDate, type Booking } from "@/lib/campus";
import { pageHead } from "@/lib/head";

export const Route = createFileRoute("/_authenticated/my-bookings")({
  head: () => pageHead("My bookings | Smart Campus", "Follow the status of your booking requests."),
  component: MyBookings,
});

function MyBookings() {
  const queryClient = useQueryClient();
  const { data, error, refetch } = useQuery(myBookingsQuery);
  const cancel = useMutation({
    mutationFn: (id: number) => api<Booking>(`/bookings/${id}/cancel`, "PATCH"),
    onSuccess: () => toast.success("Request cancelled."),
    onError: (failure) => toast.error(failure.message),
    onSettled: () => {
      void queryClient.invalidateQueries({ queryKey: ["admin"] });
      return queryClient.invalidateQueries({ queryKey: ["bookings"] });
    },
  });

  return (
    <Page title="My bookings" intro="You can cancel a request while it is still pending.">
      {error ? (
        <LoadError error={error} retry={() => refetch()} />
      ) : !data ? (
        <Skeleton className="h-60" />
      ) : data.length === 0 ? (
        <div className="border-y py-10">
          <p className="mb-4">You have not requested anything yet.</p>
          <Button asChild>
            <Link to="/resources">Find a resource</Link>
          </Button>
        </div>
      ) : (
        <ul className="divide-y border-y">
          {data.map((booking) => (
            <li key={booking.id} className="flex flex-wrap items-center gap-x-6 gap-y-3 py-5">
              <div className="min-w-0 flex-1 basis-64">
                <h2 className="text-lg">{booking.resource?.name}</h2>
                <p className="text-sm">
                  {formatDate(booking.booking_date)}, {booking.start_time.slice(0, 5)} to{" "}
                  {booking.end_time.slice(0, 5)}
                </p>
                <p className="text-sm break-words text-muted-foreground">{booking.purpose}</p>
              </div>
              <StatusBadge status={booking.status} />
              {booking.status === "Pending" && (
                <Button
                  variant="outline"
                  size="sm"
                  disabled={cancel.isPending}
                  onClick={() => cancel.mutate(booking.id)}
                >
                  Cancel request
                </Button>
              )}
            </li>
          ))}
        </ul>
      )}
    </Page>
  );
}
