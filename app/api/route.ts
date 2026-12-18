import { connect, list, writeStudy } from "../../db.mjs";
import { seed, today, Study } from "../../engine";
let lastRequest = 0;
export const dynamic = "force-dynamic";
export async function GET() {
  const db = connect();
  try {
    return Response.json({
      studies: list(db),
      settings: JSON.parse(
        String(
          db.prepare("select payload from preferences").get()?.payload || "{}",
        ),
      ),
      google: !!process.env.GOOGLE_PLACES_API_KEY,
      ai: !!process.env.OPENAI_API_KEY,
    });
  } finally {
    db.close();
  }
}
export async function POST(req: Request) {
  if (
    !req.headers.get("content-type")?.startsWith("application/json") ||
    (req.headers.get("origin") &&
      new URL(req.headers.get("origin")!).host !== req.headers.get("host"))
  )
    return new Response(null, { status: 403 });
  const {
    action,
    s,
    settings,
    q,
  }: { action: string; s: Study; settings: Record<string, string>; q: string } =
    await req.json();
  if (action === "places" && process.env.GOOGLE_PLACES_API_KEY) {
    if (
      Date.now() - lastRequest <
      60000 / Math.max(1, Number(process.env.PLACES_PER_MINUTE) || 10)
    )
      return new Response(null, { status: 429 });
    lastRequest = Date.now();
    const res = await fetch(
      "https://places.googleapis.com/v1/places:searchText",
      {
        method: "POST",
        headers: {
          "Content-Type": "application/json",
          "X-Goog-Api-Key": process.env.GOOGLE_PLACES_API_KEY,
          "X-Goog-FieldMask":
            "places.displayName,places.googleMapsUri,places.businessStatus",
        },
        body: JSON.stringify({ textQuery: q, languageCode: "fr" }),
      },
    );
    return Response.json(await res.json(), { status: res.status });
  }
  if (action === "intent" && process.env.OPENAI_API_KEY) {
    const res = await fetch("https://api.openai.com/v1/chat/completions", {
      method: "POST",
      headers: {
        Authorization: "Bearer " + process.env.OPENAI_API_KEY,
        "Content-Type": "application/json",
      },
      body: JSON.stringify({
        model: process.env.OPENAI_MODEL || "gpt-4o-mini",
        messages: [
          {
            role: "system",
            content: "Classify French retail research question.",
          },
          { role: "user", content: q },
        ],
        response_format: {
          type: "json_schema",
          json_schema: {
            name: "query",
            strict: true,
            schema: {
              type: "object",
              properties: {
                intent: {
                  type: "string",
                  enum: [
                    "enseignes",
                    "quartiers",
                    "compare",
                    "verification",
                    "independantes",
                    "centres commerciaux",
                    "contradiction",
                    "manquantes",
                    "inconnu",
                  ],
                },
              },
              required: ["intent"],
              additionalProperties: false,
            },
          },
        },
      }),
    });
    if (!res.ok) return new Response(null, { status: 502 });
    return Response.json(
      JSON.parse((await res.json()).choices[0].message.content),
    );
  }
  const db = connect();
  try {
    if (action === "settings")
      db.prepare("insert or replace into preferences values(1,?)").run(
        JSON.stringify(settings),
      );
    else if (action === "reset") writeStudy(db, seed());
    else if (action === "delete" && !["demo", "real"].includes(s.id))
      db.prepare("delete from studies where id=?").run(s.id);
    else if (
      action === "save" &&
      s.name.trim() &&
      s.city.trim() &&
      s.stores.every((r) => r.brand.trim() && r.name.trim()) &&
      (s.demo || !s.stores.some((r) => /^[CD]\d+$/.test(r.id)))
    ) {
      const old = db
        .prepare("select payload from studies where id=?")
        .get(s.id);
      if (old && JSON.parse(String(old.payload)).updated !== s.updated)
        return new Response(null, { status: 409 });
      s.updated = new Date().toISOString();
      writeStudy(db, s);
    } else return new Response(today(), { status: 400 });
  } finally {
    db.close();
  }
  return GET();
}
