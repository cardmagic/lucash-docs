import type { APIRoute } from "astro";
import { AGENT_RULES } from "../lib/agent-prompt";

export const GET: APIRoute = () =>
  new Response(`${AGENT_RULES}\n`, { headers: { "Content-Type": "text/markdown; charset=utf-8" } });
