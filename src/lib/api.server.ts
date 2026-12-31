import { createClient } from "@supabase/supabase-js";
import { z } from "zod";
import type { Database } from "@/integrations/supabase/types";

export class HttpError extends Error {
  constructor(
    public status: number,
    message: string,
  ) {
    super(message);
  }
}

/** Runs a handler and turns every failure into a JSON body with a clear HTTP status. */
export async function respond(work: () => Promise<unknown>, status = 200) {
  const headers = { "Cache-Control": "private, no-store" };
  try {
    return Response.json(await work(), { status, headers });
  } catch (error) {
    if (error instanceof HttpError) {
      return Response.json({ error: error.message }, { status: error.status, headers });
    }
    console.error(error);
    return Response.json(
      { error: "Something went wrong. Please try again." },
      { status: 500, headers },
    );
  }
}

/** Maps database errors raised by the booking rules to HTTP errors. */
export function unwrap<T>(result: { data: T; error: { code: string; message: string } | null }): T {
  const { data, error } = result;
  if (!error) return data;
  switch (error.code) {
    case "23P01":
      throw new HttpError(409, "This resource is already booked for part of that time.");
    case "P0002":
    case "23503":
      throw new HttpError(404, "This resource is not available for booking.");
    case "PGRST116":
      throw new HttpError(404, "Not found.");
    case "22023":
      throw new HttpError(400, error.message);
    case "42501":
      throw new HttpError(403, "You are not allowed to do that.");
    default:
      throw error;
  }
}

export async function readBody<T>(request: Request, schema: z.ZodType<T>): Promise<T> {
  const parsed = schema.safeParse(await request.json().catch(() => null));
  if (!parsed.success) {
    throw new HttpError(400, parsed.error.issues[0]?.message ?? "Invalid request");
  }
  return parsed.data;
}

export function readId(value: string) {
  const id = Number(value);
  if (!Number.isInteger(id) || id < 1 || id > 2147483647) throw new HttpError(404, "Not found.");
  return id;
}

export function readDate(request: Request) {
  const parsed = z.iso.date().safeParse(new URL(request.url).searchParams.get("date"));
  if (!parsed.success) throw new HttpError(400, "Use a date like 2026-12-28.");
  return parsed.data;
}

/** Verifies the caller's token and returns a database client limited to that person's access. */
export async function requireUser(request: Request) {
  const token = request.headers.get("authorization")?.replace(/^Bearer /, "") ?? "";
  if (token.split(".").length !== 3) throw new HttpError(401, "Please sign in first.");
  const db = createClient<Database>(
    process.env["SUPABASE_URL"]!,
    process.env["SUPABASE_PUBLISHABLE_KEY"]!,
    {
      global: { headers: { Authorization: `Bearer ${token}` } },
      auth: { persistSession: false, autoRefreshToken: false },
    },
  );
  const { data, error } = await db.auth.getClaims(token);
  if (error || !data?.claims.sub) throw new HttpError(401, "Please sign in again.");
  const email = data.claims["email"];
  return { db, userId: data.claims.sub, email: typeof email === "string" ? email : "" };
}

export async function requireAdmin(request: Request) {
  const user = await requireUser(request);
  if (!unwrap(await user.db.rpc("claim_admin"))) {
    throw new HttpError(403, "Only administrators can do this.");
  }
  return user;
}

export const BOOKING_FIELDS =
  "id, resource_id, requester_name, requester_email, booking_date, start_time, end_time, purpose, status, created_at, resource:resources(name, location)";
