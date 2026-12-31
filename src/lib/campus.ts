import { z } from "zod";

export const CATEGORIES = ["Seminar hall", "Classroom", "Laboratory", "Equipment"] as const;
export const STATUSES = ["Pending", "Approved", "Rejected", "Cancelled"] as const;
export type Status = (typeof STATUSES)[number];

export type Resource = {
  id: number;
  name: string;
  category: string;
  location: string;
  capacity: number;
  is_active: boolean;
};
export type BusySlot = { resource_id: number; start_time: string; end_time: string };
export type Booking = {
  id: number;
  resource_id: number;
  requester_name: string;
  requester_email: string;
  booking_date: string;
  start_time: string;
  end_time: string;
  purpose: string;
  status: Status;
  created_at: string;
  resource: { name: string; location: string } | null;
};
export type Summary = {
  total_resources: number;
  pending_requests: number;
  approved_bookings: number;
  upcoming_bookings: number;
};

export const DAY_START = 7;
export const DAY_END = 21;
/** Half-hour choices from 07:00 to 21:00. */
export const TIMES = Array.from({ length: (DAY_END - DAY_START) * 2 + 1 }, (_, i) => {
  const hour = String(DAY_START + Math.floor(i / 2)).padStart(2, "0");
  return `${hour}:${i % 2 ? "30" : "00"}`;
});

const time = z.string().regex(/^([01]\d|2[0-3]):[0-5]\d$/, "Choose a time");

export const bookingSchema = z
  .object({
    resource_id: z.number().int().positive(),
    requester_name: z.string().trim().min(1, "Enter your name").max(100),
    booking_date: z.iso.date("Choose a date"),
    start_time: time,
    end_time: time,
    purpose: z.string().trim().min(1, "Say what the booking is for").max(500),
  })
  .refine((b) => b.end_time > b.start_time, {
    message: "End time must be later than start time",
    path: ["end_time"],
  });
export type BookingInput = z.infer<typeof bookingSchema>;

export const resourceSchema = z.object({
  name: z.string().trim().min(1, "Enter a name").max(100),
  category: z.enum(CATEGORIES),
  location: z.string().trim().min(1, "Enter a location").max(100),
  capacity: z.number().int().min(0, "Capacity cannot be negative").max(100000),
  is_active: z.boolean(),
});
export type ResourceInput = z.infer<typeof resourceSchema>;

/** The two demo logins from the workshop guide. */
export const usernameSchema = z.object({
  username: z
    .string()
    .trim()
    .toLowerCase()
    .pipe(z.enum(["admin", "student"], "Wrong username or password.")),
});
export type Username = z.infer<typeof usernameSchema>["username"];

export const decisionSchema = z.object({ status: z.enum(["Approved", "Rejected"]) });

export function toMinutes(value: string) {
  const [hours = 0, minutes = 0] = value.split(":").map(Number);
  return hours * 60 + minutes;
}

/** Touching times (10:00-11:00 and 11:00-12:00) do not overlap. */
export function overlaps(
  a: { start_time: string; end_time: string },
  b: { start_time: string; end_time: string },
) {
  return (
    toMinutes(a.start_time) < toMinutes(b.end_time) &&
    toMinutes(a.end_time) > toMinutes(b.start_time)
  );
}

/** Today's date in India, the same on the server and in every browser. */
export function today() {
  return new Intl.DateTimeFormat("en-CA", { timeZone: "Asia/Kolkata" }).format(new Date());
}

export function isDate(value: unknown): value is string {
  return z.iso.date().safeParse(value).success;
}

export function formatDate(value: string) {
  return new Intl.DateTimeFormat("en-IN", {
    weekday: "short",
    day: "numeric",
    month: "short",
    year: "numeric",
    timeZone: "UTC",
  }).format(new Date(`${value}T00:00:00Z`));
}
