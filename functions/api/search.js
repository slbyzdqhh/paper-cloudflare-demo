const demoPapers = [
  {
    paperId: "demo-1",
    title: "Crystal plasticity modeling for microstructure-sensitive mechanical response",
    authors: [{ name: "Demo Author" }],
    year: 2025,
    venue: "Demo Journal",
    abstract: "This demo record appears when Semantic Scholar is unavailable. Configure an API key later for live search.",
    url: "https://www.semanticscholar.org/",
  },
];

export async function onRequestGet(context) {
  const url = new URL(context.request.url);
  const query = url.searchParams.get("q") || "crystal plasticity";
  const apiUrl = new URL("https://api.semanticscholar.org/graph/v1/paper/search");
  apiUrl.searchParams.set("query", query);
  apiUrl.searchParams.set("limit", "8");
  apiUrl.searchParams.set("fields", "paperId,title,authors,year,venue,abstract,url,citationCount,isOpenAccess,openAccessPdf,externalIds");

  const headers = {};
  if (context.env.SEMANTIC_SCHOLAR_API_KEY) {
    headers["x-api-key"] = context.env.SEMANTIC_SCHOLAR_API_KEY;
  }

  try {
    const response = await fetch(apiUrl, { headers });
    if (!response.ok) {
      return Response.json({ source: "mock", data: demoPapers, warning: `Semantic Scholar HTTP ${response.status}` });
    }
    const data = await response.json();
    return Response.json({ source: "semantic-scholar", data: data.data || [] });
  } catch (error) {
    return Response.json({ source: "mock", data: demoPapers, warning: String(error) });
  }
}
