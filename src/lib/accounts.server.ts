import { createHash } from "node:crypto";
import { supabaseAdmin } from "@/integrations/supabase/client.server";
import { HttpError, unwrap } from "./api.server";
import type { Username } from "./campus";

const ACCOUNTS = {
  admin: { secret: "ADMIN_PASSWORD", minLength: 12, name: "Demo Admin" },
  student: { secret: "STUDENT_PASSWORD", minLength: 8, name: "Demo Student" },
} as const;

function explain(error: Error & { code?: string | undefined }, username: Username) {
  return error.code === "weak_password"
    ? new HttpError(503, `The ${username} password is too easy to guess. Save a stronger one.`)
    : error;
}

async function createAccount(username: Username, password: string, name: string) {
  const create = (email: string) =>
    supabaseAdmin.auth.admin.createUser({
      email,
      password,
      email_confirm: true,
      user_metadata: { full_name: name },
    });
  let result = await create(`demo.${username}@example.com`);
  // Someone else may have signed up with that address: never take over their account.
  if (result.error?.code === "email_exists") {
    result = await create(`demo.${username}.${crypto.randomUUID().slice(0, 8)}@example.com`);
  }
  if (result.error) throw explain(result.error, username);
  return result.data.user;
}

/**
 * Makes the demo account match its password secret and returns the email behind the username.
 * The password itself is checked by the auth system when the browser signs in.
 */
export async function prepareAccount(username: Username) {
  const { secret, minLength, name } = ACCOUNTS[username];
  const password = process.env[secret] ?? "";
  if (password.length < minLength) {
    throw new HttpError(503, `The ${username} login is not set up yet.`);
  }
  const version = createHash("sha256")
    .update(`${process.env["SUPABASE_SERVICE_ROLE_KEY"]}:${password}`)
    .digest("hex");

  const saved = unwrap(
    await supabaseAdmin.from("login_accounts").select("*").eq("username", username).maybeSingle(),
  );
  if (saved?.password_version === version) return { email: saved.email };

  if (saved) {
    const { error } = await supabaseAdmin.auth.admin.updateUserById(saved.user_id, { password });
    if (error) throw explain(error, username);
    unwrap(
      await supabaseAdmin
        .from("login_accounts")
        .update({ password_version: version })
        .eq("username", username),
    );
    return { email: saved.email };
  }

  const user = await createAccount(username, password, name);
  const email = user.email ?? "";
  try {
    if (username === "admin") {
      unwrap(await supabaseAdmin.from("user_roles").insert({ user_id: user.id, role: "admin" }));
    }
    unwrap(
      await supabaseAdmin
        .from("login_accounts")
        .insert({ username, user_id: user.id, email, password_version: version }),
    );
  } catch (error) {
    // Two first sign-ins at once: keep only the account that was saved.
    await supabaseAdmin.auth.admin.deleteUser(user.id);
    throw error;
  }
  return { email };
}
