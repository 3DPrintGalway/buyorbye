// GET /go/<product-id> — looks up the product and redirects to its (affiliate) link.
// Every outbound click goes through here, so emails, PDFs and copied stacks only ever
// contain buyorbye links, and you fix a link in one place (the sheet).
import type { Config, Context } from "@netlify/functions"
import { parseCSV, resolveLink, loadSettings, loadCatalogText } from "../../lib/catalog.mjs"

export default async (req: Request, context: Context) => {
  const id = String(context.params.id || "").toLowerCase()
  const [{ text }, settings] = await Promise.all([loadCatalogText(req), loadSettings(req)])
  const item = parseCSV(text).find(
    (r: Record<string, string>) => r.id.toLowerCase() === id && (r.active || "").toUpperCase() !== "FALSE",
  )
  const target = item ? resolveLink(item.link, settings, id) : ""

  // Visible under Logs > Functions in Netlify: a free click log, no cookies needed.
  console.log(JSON.stringify({ event: "go", id, found: Boolean(target), ref: req.headers.get("referer") || "" }))

  return new Response(null, {
    status: 302,
    headers: {
      location: target || "/",
      "cache-control": "no-store",
      "x-robots-tag": "noindex, nofollow",
    },
  })
}

export const config: Config = { path: "/go/:id" }
