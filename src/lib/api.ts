import { queryOptions } from "@tanstack/react-query";
import { supabase } from "@/integrations/supabase/client";
import type { Booking, BusySlot, Resource, Summary } from "./campus";

export class ApiError extends Error {
  constructor(
    public status: number,
    message: string,
  ) {
    super(message);
  }
}

export async function api<T>(path: string, method = "GET", body?: unknown): Promise<T> {
  const { data } = await supabase.auth.getSession();
  const headers = new Headers({ "Content-Type": "application/json" });
  if (data.session) headers.set("Authorization", `Bearer ${data.session.access_token}`);
  const response = await fetch(`/api${path}`, {
    method,
    headers,
    ...(body === undefined ? {} : { body: JSON.stringify(body) }),
  });
  const result = await response.json().catch(() => null);
  if (!response.ok) {
    throw new ApiError(response.status, result?.error ?? "Something went wrong. Please try again.");
  }
  return result as T;
}

const retry = (count: number, error: Error) =>
  !(error instanceof ApiError && error.status < 500) && count < 2;

export const resourcesQuery = queryOptions({
  queryKey: ["resources"],
  queryFn: () => api<Resource[]>("/resources"),
  retry,
});
export const availabilityQuery = (date: string) =>
  queryOptions({
    queryKey: ["availability", date],
    queryFn: () => api<BusySlot[]>(`/availability?date=${date}`),
    retry,
  });
export const myBookingsQuery = queryOptions({
  queryKey: ["bookings", "mine"],
  queryFn: () => api<Booking[]>("/bookings/mine"),
  retry,
  refetchInterval: 15_000,
});
export const summaryQuery = queryOptions({
  queryKey: ["admin", "summary"],
  queryFn: () => api<Summary>("/admin/summary"),
  retry,
});
export const adminBookingsQuery = (status: string) =>
  queryOptions({
    queryKey: ["admin", "bookings", status],
    queryFn: () => api<Booking[]>(`/admin/bookings?status=${status}`),
    retry,
  });
export const adminResourcesQuery = queryOptions({
  queryKey: ["admin", "resources"],
  queryFn: () => api<Resource[]>("/admin/resources"),
  retry,
});
/** Filled by the session listener in the root route. */
export const userQuery = queryOptions({
  queryKey: ["user"],
  queryFn: async () => {
    const { data } = await supabase.auth.getSession();
    const user = data.session?.user;
    if (!user) return null;
    const name = user.user_metadata["full_name"] ?? user.user_metadata["name"];
    return { email: user.email ?? "", name: typeof name === "string" ? name : "" };
  },
  staleTime: Infinity,
});
