const statusEl = document.querySelector("#status");
const resultsEl = document.querySelector("#results");
const savedEl = document.querySelector("#saved");
const resultCountEl = document.querySelector("#resultCount");
const queryEl = document.querySelector("#query");
const template = document.querySelector("#paperTemplate");

function setStatus(text) {
  statusEl.textContent = text;
}

function paperMeta(paper) {
  const authors = (paper.authors || []).map((author) => author.name).filter(Boolean).slice(0, 4).join(", ");
  const more = (paper.authors || []).length > 4 ? " 等" : "";
  return [paper.year, paper.venue, authors ? `${authors}${more}` : ""].filter(Boolean).join(" | ");
}

function renderPaper(paper) {
  const node = template.content.firstElementChild.cloneNode(true);
  node.querySelector("h3").textContent = paper.title || "Untitled";
  node.querySelector(".meta").textContent = paperMeta(paper);
  node.querySelector(".abstract").textContent = paper.abstract || "暂无摘要。";
  const link = node.querySelector(".link");
  link.href = paper.url || paper.openAccessPdf?.url || "#";
  link.hidden = !paper.url && !paper.openAccessPdf?.url;

  node.querySelector(".save").addEventListener("click", async () => {
    setStatus("保存中...");
    const res = await fetch("/api/papers", {
      method: "POST",
      headers: { "content-type": "application/json" },
      body: JSON.stringify({
        paperId: paper.paperId,
        title: paper.title,
        authors: paper.authors || [],
        year: paper.year,
        venue: paper.venue,
        url: paper.url,
        abstract: paper.abstract,
      }),
    });
    setStatus(res.ok ? "已保存" : "保存失败");
    await loadSaved();
  });

  node.querySelector(".summarize").addEventListener("click", async () => {
    const summaryEl = node.querySelector(".summary");
    summaryEl.hidden = false;
    summaryEl.textContent = "总结中...";
    const res = await fetch("/api/summarize", {
      method: "POST",
      headers: { "content-type": "application/json" },
      body: JSON.stringify({
        title: paper.title,
        abstract: paper.abstract,
      }),
    });
    const data = await res.json();
    summaryEl.textContent = data.summary || data.error || "没有返回总结。";
  });

  return node;
}

async function search() {
  const query = queryEl.value.trim();
  if (!query) return;
  setStatus("搜索中...");
  resultsEl.innerHTML = "";
  const res = await fetch(`/api/search?q=${encodeURIComponent(query)}`);
  const data = await res.json();
  const papers = data.data || [];
  resultCountEl.textContent = `${papers.length} 篇`;
  for (const paper of papers) {
    resultsEl.appendChild(renderPaper(paper));
  }
  setStatus(data.source === "mock" ? "示例数据" : "搜索完成");
}

async function loadSaved() {
  const res = await fetch("/api/papers");
  const data = await res.json();
  savedEl.innerHTML = "";
  const papers = data.papers || [];
  if (!papers.length) {
    savedEl.innerHTML = '<p class="meta">还没有收藏论文。</p>';
    return;
  }
  for (const paper of papers) {
    const item = document.createElement("div");
    item.className = "saved-item";
    item.innerHTML = `<strong>${paper.title}</strong><small>${[paper.year, paper.venue].filter(Boolean).join(" | ")}</small>`;
    savedEl.appendChild(item);
  }
}

document.querySelector("#searchBtn").addEventListener("click", search);
document.querySelector("#refreshBtn").addEventListener("click", loadSaved);
queryEl.addEventListener("keydown", (event) => {
  if (event.key === "Enter") search();
});

await loadSaved();
await search();
