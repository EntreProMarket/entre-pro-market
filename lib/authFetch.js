// lib/authFetch.js
// Headers for calling admin-only server routes: sends the logged-in person's login token.
import { supabase } from "./supabaseClient";

export async function authHeaders() {
  const { data } = await supabase.auth.getSession();
  return { "Content-Type": "application/json", Authorization: `Bearer ${data?.session?.access_token || ""}` };
}
