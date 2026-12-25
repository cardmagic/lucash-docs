import type { APIRoute } from "astro";
import { getCollection } from "astro:content";
import { SITE_URL } from "../lib/site";

export const GET: APIRoute = async () => {
  const docs = (await getCollection("docs")).sort((left, right) => left.data.order - right.data.order);
  const paths = ["/", "/lanoda/", "/docs/", ...docs.map((entry) => `/docs/${entry.id}/`)];
  const urls = paths.map((path) => `  <url><loc>${new URL(path, SITE_URL).href}</loc></url>`).join("\n");
  const body = `<?xml version="1.0" encoding="UTF-8"?>\n<urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9">\n${urls}\n</urlset>\n`;
  return new Response(body, { headers: { "Content-Type": "application/xml" } });
};
