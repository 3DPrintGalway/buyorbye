// GET /api/catalog — the live product catalog as CSV (Google Sheet, or the site's own copy).
import type { Config } from "@netlify/functions"
import { loadCatalogText } from "../../lib/catalog.mjs"

export default async (req: Request) => {
  const { text, source } = await loadCatalogText(req)
  return new Response(text, {
    headers: {
      "content-type": "text/csv; charset=utf-8",
      "cache-control": "public, max-age=300",
      "x-catalog-source": source,
    },
  })
}

export const config: Config = { path: "/api/catalog" }
