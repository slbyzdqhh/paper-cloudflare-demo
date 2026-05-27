function dbMissing() {
  return Response.json(
    {
      papers: [],
      warning: "D1 binding DB is not configured yet. The UI still works, but saved papers will not persist.",
    },
    { status: 200 },
  );
}

export async function onRequestGet(context) {
  if (!context.env.DB) return dbMissing();
  const result = await context.env.DB.prepare(
    "SELECT id, paper_id AS paperId, title, authors, year, venue, url, abstract, created_at AS createdAt FROM papers ORDER BY id DESC LIMIT 50",
  ).all();
  return Response.json({ papers: result.results || [] });
}

export async function onRequestPost(context) {
  if (!context.env.DB) {
    return Response.json({ ok: false, error: "D1 binding DB is not configured yet." }, { status: 501 });
  }

  const body = await context.request.json();
  const authors = Array.isArray(body.authors)
    ? body.authors.map((author) => author.name || author).join("; ")
    : String(body.authors || "");

  await context.env.DB.prepare(
    `INSERT INTO papers (paper_id, title, authors, year, venue, url, abstract)
     VALUES (?, ?, ?, ?, ?, ?, ?)`,
  )
    .bind(
      body.paperId || "",
      body.title || "Untitled",
      authors,
      body.year || null,
      body.venue || "",
      body.url || "",
      body.abstract || "",
    )
    .run();

  return Response.json({ ok: true });
}
