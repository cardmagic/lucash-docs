import type { APIRoute } from "astro";
import { buildRelease } from "../lib/build-release";

export const GET: APIRoute = async () => {
  return new Response(JSON.stringify((await buildRelease()) ?? null), {
    headers: { "Content-Type": "application/json; charset=utf-8" },
  });
};
