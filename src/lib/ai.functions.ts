import { createServerFn } from "@tanstack/react-start";
import { z } from "zod";
import { groqChat, retrieve } from "./groq.server";

export const askChatbot = createServerFn({ method: "POST" })
  .inputValidator((d) => z.object({
    question: z.string().min(1).max(1000),
    history: z.array(z.object({ role: z.enum(["user", "assistant"]), content: z.string().max(4000) })).max(12),
    docs: z.array(z.string().max(2000)).max(300),
  }).parse(d))
  .handler(async ({ data }) => {
    const ctx = retrieve(data.question, data.docs);
    try {
      const answer = await groqChat([
        { role: "system", content: `Anda asisten StokGuard. Jawab dalam Bahasa Indonesia, ringkas, HANYA berdasarkan konteks berikut. Jika tidak ada di konteks, katakan tidak tahu.\n\nKONTEKS:\n${ctx.map((c, i) => `[${i + 1}] ${c}`).join("\n")}` },
        ...data.history,
        { role: "user", content: data.question },
      ]);
      return { answer, sources: ctx.slice(0, 3), error: null as string | null };
    } catch {
      return { answer: "", sources: [], error: "Layanan AI sedang tidak tersedia." };
    }
  });

export const analyzeAnomalies = createServerFn({ method: "POST" })
  .inputValidator((d) => z.object({ findings: z.array(z.string().max(500)).max(50), docs: z.array(z.string().max(2000)).max(300) }).parse(d))
  .handler(async ({ data }) => {
    try {
      const text = await groqChat([
        { role: "system", content: "Anda analis keamanan inventaris gudang. Tulis dalam Bahasa Indonesia: (1) ringkasan laporan inventaris mingguan 3-4 kalimat, (2) penilaian risiko singkat atas temuan anomali, (3) 2-3 rekomendasi tindakan. Gunakan poin-poin pendek, tanpa markdown heading." },
        { role: "user", content: `TEMUAN:\n${data.findings.join("\n")}\n\nDATA:\n${data.docs.join("\n")}` },
      ]);
      return { text, error: null as string | null };
    } catch {
      return { text: "", error: "Layanan AI sedang tidak tersedia." };
    }
  });
