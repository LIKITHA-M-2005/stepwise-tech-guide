import { describe, expect, it } from "vitest";
import { bookingSchema, overlaps, usernameSchema } from "./campus";

const approved = { start_time: "10:00", end_time: "11:00" };

describe("booking rules", () => {
  it("finds a clash only when the times really overlap", () => {
    expect(overlaps(approved, { start_time: "10:30", end_time: "11:30" })).toBe(true);
    expect(overlaps(approved, { start_time: "11:00", end_time: "12:00" })).toBe(false);
  });

  it("rejects an end time that is not later than the start time", () => {
    const booking = {
      resource_id: 1,
      requester_name: "Demo Student",
      booking_date: "2026-12-28",
      purpose: "Project presentation",
    };
    expect(bookingSchema.safeParse({ ...booking, ...approved }).success).toBe(true);
    expect(
      bookingSchema.safeParse({ ...booking, start_time: "11:00", end_time: "11:00" }).success,
    ).toBe(false);
  });
});

describe("demo logins", () => {
  it("accepts only the admin and student usernames", () => {
    expect(usernameSchema.safeParse({ username: " Admin " }).data?.username).toBe("admin");
    expect(usernameSchema.safeParse({ username: "teacher" }).success).toBe(false);
  });
});
