import type { APIRoute } from "astro";
import { buildCompat } from "../lib/build-compat";

export const GET: APIRoute = async () => {
  return new Response(JSON.stringify((await buildCompat()) ?? null), {
    headers: { "Content-Type": "application/json; charset=utf-8" },
  });
};
