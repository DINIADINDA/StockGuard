export async function groqChat(messages: { role: "system" | "user" | "assistant"; content: string }[]): Promise<string> {
  const key = process.env["GROQ_API_KEY"];
  if (!key) throw new Error("GROQ_API_KEY missing");
  const res = await fetch("https://api.groq.com/openai/v1/chat/completions", {
    method: "POST",
    headers: { Authorization: `Bearer ${key}`, "Content-Type": "application/json" },
    body: JSON.stringify({ model: "openai/gpt-oss-120b", temperature: 0.3, max_tokens: 2000, messages }),
  });
  if (!res.ok) { console.error("Groq error", res.status, await res.text()); throw new Error("groq failed"); }
  const j = (await res.json()) as { choices?: { message?: { content?: string } }[] };
  return j.choices?.[0]?.message?.content?.trim() ?? "";
}

/** Simple keyword-overlap retrieval. */
export function retrieve(query: string, docs: string[], k = 8): string[] {
  const terms = query.toLowerCase().split(/[^a-z0-9]+/).filter((t) => t.length > 2);
  return docs
    .map((d, i) => ({ d, i, s: terms.reduce((a, t) => a + (d.toLowerCase().includes(t) ? 1 : 0), 0) }))
    .sort((a, b) => b.s - a.s || a.i - b.i)
    .slice(0, k)
    .map((x) => x.d);
}
