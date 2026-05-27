#!/usr/bin/env python3
"""Tiny local preview server for the Paper Lab demo.

This is only for local testing. Cloudflare Pages uses the files in public/
and functions/api/ when deployed.
"""

from __future__ import annotations

import json
import mimetypes
import urllib.parse
import urllib.request
from http.server import BaseHTTPRequestHandler, ThreadingHTTPServer
from pathlib import Path


ROOT = Path(__file__).resolve().parent
PUBLIC = ROOT / "public"
SAVED: list[dict] = []


DEMO_PAPERS = [
    {
        "paperId": "demo-crystal-plasticity",
        "title": "Crystal plasticity modeling for microstructure-sensitive mechanical response",
        "authors": [{"name": "Demo Author"}],
        "year": 2025,
        "venue": "Demo Journal",
        "abstract": "This local demo record appears if Semantic Scholar cannot be reached.",
        "url": "https://www.semanticscholar.org/",
    }
]


def send_json(handler: BaseHTTPRequestHandler, payload: dict, status: int = 200) -> None:
    data = json.dumps(payload, ensure_ascii=False).encode("utf-8")
    handler.send_response(status)
    handler.send_header("content-type", "application/json; charset=utf-8")
    handler.send_header("content-length", str(len(data)))
    handler.end_headers()
    handler.wfile.write(data)


class Handler(BaseHTTPRequestHandler):
    def do_GET(self) -> None:
        parsed = urllib.parse.urlparse(self.path)
        if parsed.path == "/api/search":
            query = urllib.parse.parse_qs(parsed.query).get("q", ["crystal plasticity"])[0]
            self.search_papers(query)
            return
        if parsed.path == "/api/papers":
            send_json(self, {"papers": SAVED})
            return
        self.serve_static(parsed.path)

    def do_POST(self) -> None:
        parsed = urllib.parse.urlparse(self.path)
        length = int(self.headers.get("content-length", "0") or "0")
        body = json.loads(self.rfile.read(length).decode("utf-8") or "{}")
        if parsed.path == "/api/papers":
            SAVED.insert(0, body)
            send_json(self, {"ok": True})
            return
        if parsed.path == "/api/summarize":
            title = body.get("title") or "Untitled"
            abstract = body.get("abstract") or "暂无摘要。"
            send_json(
                self,
                {
                    "summary": (
                        "本地演示总结：\n"
                        f"题名：{title}\n"
                        f"摘要片段：{abstract[:260]}\n\n"
                        "部署到 Cloudflare 后，可以在环境变量里配置 DEEPSEEK_API_KEY，"
                        "由后端安全调用 DeepSeek。"
                    )
                },
            )
            return
        send_json(self, {"error": "not found"}, 404)

    def search_papers(self, query: str) -> None:
        api = (
            "https://api.semanticscholar.org/graph/v1/paper/search?"
            + urllib.parse.urlencode(
                {
                    "query": query,
                    "limit": "8",
                    "fields": "paperId,title,authors,year,venue,abstract,url,citationCount,isOpenAccess,openAccessPdf,externalIds",
                }
            )
        )
        try:
            request = urllib.request.Request(api, headers={"user-agent": "paper-lab-local-demo/0.1"})
            with urllib.request.urlopen(request, timeout=12) as response:
                payload = json.loads(response.read().decode("utf-8"))
            send_json(self, {"source": "semantic-scholar", "data": payload.get("data", [])})
        except Exception as exc:  # noqa: BLE001
            send_json(self, {"source": "mock", "data": DEMO_PAPERS, "warning": type(exc).__name__})

    def serve_static(self, path: str) -> None:
        if path in {"", "/"}:
            path = "/index.html"
        target = (PUBLIC / path.lstrip("/")).resolve()
        if not str(target).startswith(str(PUBLIC.resolve())) or not target.exists() or not target.is_file():
            self.send_error(404)
            return
        data = target.read_bytes()
        ctype = mimetypes.guess_type(target.name)[0] or "application/octet-stream"
        if ctype.startswith("text/") or target.suffix in {".js", ".css"}:
            ctype += "; charset=utf-8"
        self.send_response(200)
        self.send_header("content-type", ctype)
        self.send_header("content-length", str(len(data)))
        self.end_headers()
        self.wfile.write(data)

    def log_message(self, format: str, *args) -> None:  # noqa: A002
        print(f"{self.address_string()} - {format % args}")


if __name__ == "__main__":
    server = ThreadingHTTPServer(("127.0.0.1", 8787), Handler)
    print("Paper Lab local preview: http://127.0.0.1:8787")
    server.serve_forever()
