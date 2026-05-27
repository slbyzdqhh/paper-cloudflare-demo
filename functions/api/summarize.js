export async function onRequestPost(context) {
  const body = await context.request.json();
  const title = body.title || "Untitled";
  const abstract = body.abstract || "";

  if (!context.env.DEEPSEEK_API_KEY) {
    return Response.json({
      summary:
        `未配置 DEEPSEEK_API_KEY，所以这里返回演示总结。\n\n题名：${title}\n\n可部署后在 Cloudflare Pages 的环境变量/Secrets 中加入 DEEPSEEK_API_KEY，再由后端安全调用 DeepSeek。`,
    });
  }

  const response = await fetch("https://api.deepseek.com/chat/completions", {
    method: "POST",
    headers: {
      "content-type": "application/json",
      authorization: `Bearer ${context.env.DEEPSEEK_API_KEY}`,
    },
    body: JSON.stringify({
      model: "deepseek-chat",
      messages: [
        {
          role: "system",
          content: "你是科研论文助手。请用中文简洁总结论文研究目的、方法、结论和适合收藏的理由。",
        },
        {
          role: "user",
          content: `题名：${title}\n\n摘要：${abstract || "暂无摘要"}`,
        },
      ],
      temperature: 0.2,
    }),
  });

  if (!response.ok) {
    return Response.json({ error: `DeepSeek HTTP ${response.status}` }, { status: 502 });
  }

  const data = await response.json();
  return Response.json({ summary: data.choices?.[0]?.message?.content || "DeepSeek 没有返回内容。" });
}
