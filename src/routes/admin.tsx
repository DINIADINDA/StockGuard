import { createFileRoute } from "@tanstack/react-router";
import { useEffect, useState, type FormEvent } from "react";
import { useServerFn } from "@tanstack/react-start";
import { Bar, BarChart, CartesianGrid, Legend, ResponsiveContainer, Tooltip, XAxis, YAxis } from "recharts";
import { LayoutDashboard, BarChart3, Inbox, Sparkles, Link2, Package, Boxes, Clock, Blocks, Check, X, Loader2, AlertTriangle, Info, Settings } from "lucide-react";
import { Button } from "@/components/ui/button";
import { AppShell, Section } from "@/components/AppShell";
import { WalletButton } from "@/components/WalletButton";
import { BlockchainLedger } from "@/components/BlockchainLedger";
import { analyzeAnomalies } from "@/lib/ai.functions";
import { isValidWalletAddress } from "@/lib/phantom";
import { buildDocs, detectAnomalies, fmtDate, short, useStore } from "@/lib/store";

export const Route = createFileRoute("/admin")({
  head: () => ({
    meta: [
      { title: "Dashboard Admin · StokGuard" },
      { name: "description", content: "Persetujuan stok, deteksi anomali AI, dan blockchain ledger gudang." },
      { property: "og:title", content: "Dashboard Admin · StokGuard" },
      { property: "og:description", content: "Persetujuan stok dan ledger hash berantai." },
      { property: "og:type", content: "website" },
      { name: "twitter:card", content: "summary_large_image" },
    ],
  }),
  component: Admin,
});

function Admin() {
  const store = useStore();
  const { items, requests, blocks, approve, reject } = store;
  const pending = requests.filter((r) => r.status === "Pending");
  const [rejecting, setRejecting] = useState<string | null>(null);
  const [reason, setReason] = useState("");
  const [busyId, setBusyId] = useState<string | null>(null);
  const analyze = useServerFn(analyzeAnomalies);
  const [ai, setAi] = useState<{ text: string; at: string } | null>(null);
  const [aiBusy, setAiBusy] = useState(false);
  const findings = detectAnomalies(store);

  const runAi = async () => {
    setAiBusy(true);
    try {
      const r = await analyze({ data: { findings: findings.map((f) => f.text), docs: buildDocs(store) } });
      setAi({ text: r.error ?? r.text, at: new Date().toISOString() });
    } catch { setAi({ text: "Analisis gagal. Coba lagi.", at: new Date().toISOString() }); }
    setAiBusy(false);
  };
  useEffect(() => { void runAi(); }, []); // eslint-disable-line react-hooks/exhaustive-deps

  const cats = [...new Set(items.map((i) => i.category))].map((c) => {
    const bs = blocks.filter((b) => items.find((i) => i.id === b.itemId)?.category === c);
    return { kategori: c, Stok: items.filter((i) => i.category === c).reduce((a, i) => a + i.stock, 0), Masuk: bs.filter((b) => b.type === "Masuk").reduce((a, b) => a + b.qty, 0), Keluar: bs.filter((b) => b.type === "Keluar").reduce((a, b) => a + b.qty, 0) };
  });
  const stats = [
    { l: "Total SKU", v: items.length, i: Package },
    { l: "Total Unit Stok", v: items.reduce((a, i) => a + i.stock, 0).toLocaleString("id-ID"), i: Boxes },
    { l: "Pengajuan Pending", v: pending.length, i: Clock },
    { l: "Blok Terverifikasi", v: blocks.length, i: Blocks },
  ];

  return (
    <AppShell role="admin" nav={[
      { id: "ringkasan", label: "Ringkasan", icon: <LayoutDashboard className="size-4" /> },
      { id: "grafik", label: "Grafik Stok", icon: <BarChart3 className="size-4" /> },
      { id: "antrean", label: "Antrean Persetujuan", icon: <Inbox className="size-4" /> },
      { id: "ai", label: "AI Anomaly Detection", icon: <Sparkles className="size-4" /> },
      { id: "ledger", label: "Blockchain Ledger", icon: <Link2 className="size-4" /> },
      { id: "wallet-settings", label: "Pengaturan Wallet", icon: <Settings className="size-4" /> },
    ]}>
      <div id="ringkasan" className="grid scroll-mt-20 grid-cols-2 gap-4 lg:grid-cols-4">
        {stats.map((s) => (
          <div key={s.l} className="rounded-xl border border-border bg-card p-5">
            <s.i className="size-5 text-primary" /><div className="mt-3 font-display text-3xl font-bold">{s.v}</div><div className="text-sm text-muted-foreground">{s.l}</div>
          </div>
        ))}
      </div>
      <Section id="grafik" title="Pergerakan Stok per Kategori" desc="Stok saat ini serta total masuk/keluar yang tercatat di ledger.">
        <div className="h-72">
          <ResponsiveContainer width="100%" height="100%">
            <BarChart data={cats}>
              <CartesianGrid strokeDasharray="3 3" stroke="var(--border)" />
              <XAxis dataKey="kategori" stroke="var(--muted-foreground)" fontSize={12} />
              <YAxis stroke="var(--muted-foreground)" fontSize={12} />
              <Tooltip contentStyle={{ background: "var(--popover)", border: "1px solid var(--border)", borderRadius: 8, color: "var(--popover-foreground)" }} />
              <Legend />
              <Bar dataKey="Stok" fill="var(--chart-1)" radius={[4, 4, 0, 0]} />
              <Bar dataKey="Masuk" fill="var(--chart-2)" radius={[4, 4, 0, 0]} />
              <Bar dataKey="Keluar" fill="var(--chart-3)" radius={[4, 4, 0, 0]} />
            </BarChart>
          </ResponsiveContainer>
        </div>
      </Section>
      <Section id="antrean" title="Antrean Persetujuan" desc="Approve membutuhkan tanda tangan wallet Admin." action={<WalletButton role="admin" />}>
        {pending.length === 0 ? <p className="text-sm text-muted-foreground">Tidak ada pengajuan pending.</p> : (
          <div className="space-y-3">
            {pending.map((r) => {
              const it = items.find((i) => i.id === r.itemId);
              return (
                <div key={r.id} className="rounded-lg border border-border p-4">
                  <div className="flex flex-wrap items-start justify-between gap-3">
                    <div className="min-w-0">
                      <div className="font-medium">{it?.name} <span className={`ml-2 rounded px-1.5 py-0.5 text-xs ${r.type === "Masuk" ? "bg-success/15 text-success" : "bg-warning/15 text-warning"}`}>{r.type} {r.qty}</span></div>
                      <div className="text-xs text-muted-foreground">{r.requester} · {fmtDate(r.createdAt)} · wallet {short(r.requesterWallet)} · stok kini {it?.stock}</div>
                      {r.note && <div className="mt-1 text-sm">“{r.note}”</div>}
                      {!r.requesterSig && <p role="alert" className="mt-2 text-xs text-destructive">Pengajuan demo lama tidak memiliki tanda tangan pengaju asli; minta Karyawan ajukan ulang sebelum persetujuan.</p>}
                      {store.wallet?.address === r.requesterWallet && <p role="alert" className="mt-2 text-xs text-destructive">Wallet Admin tidak boleh sama dengan wallet pengaju. Buka Phantom → Switch Account dan pilih akun Admin.</p>}
                    </div>
                    <div className="flex gap-2">
                      <Button size="sm" disabled={busyId !== null || !r.requesterSig} onClick={async () => {
                        setBusyId(r.id);
                        try { await approve(r.id); } finally { setBusyId(null); }
                      }}>{busyId === r.id ? <Loader2 className="animate-spin" /> : <Check />} Approve</Button>
                      <Button size="sm" variant="outline" disabled={busyId !== null} onClick={() => { setRejecting(r.id); setReason(""); }}><X /> Reject</Button>
                    </div>
                  </div>
                  {rejecting === r.id && (
                    <div className="mt-3 flex flex-col gap-2 sm:flex-row">
                      <input value={reason} onChange={(e) => setReason(e.target.value)} placeholder="Alasan penolakan (opsional)" className="min-w-0 flex-1 rounded-md border border-input bg-background px-3 py-1.5 text-sm" />
                      <WalletButton role="admin" />
                      <Button size="sm" variant="destructive" disabled={busyId !== null} onClick={async () => {
                        setBusyId(r.id);
                        let ok = false;
                        try { ok = await reject(r.id, reason.trim()); } finally { setBusyId(null); }
                        if (ok) setRejecting(null);
                      }}>{busyId === r.id ? <Loader2 className="animate-spin" /> : <X />} Konfirmasi Tolak</Button>
                    </div>
                  )}
                </div>
              );
            })}
          </div>
        )}
      </Section>
      <Section id="ai" title="AI Anomaly Detection (Groq AI)" desc="Deteksi pola janggal dan ringkasan inventaris mingguan." action={<Button size="sm" variant="outline" disabled={aiBusy} onClick={runAi}>{aiBusy ? <Loader2 className="animate-spin" /> : <Sparkles />} Analisis Ulang dengan Groq AI</Button>}>
        <ul className="space-y-2">
          {findings.map((f, i) => (
            <li key={i} className={`flex gap-2 rounded-md p-3 text-sm ${f.level === "tinggi" ? "bg-destructive/10 text-destructive" : f.level === "sedang" ? "bg-warning/10 text-warning" : "bg-muted"}`}>
              {f.level === "info" ? <Info className="size-4 shrink-0" /> : <AlertTriangle className="size-4 shrink-0" />}<span>{f.text}</span>
            </li>
          ))}
        </ul>
        <div className="mt-4 rounded-lg border border-border bg-muted/40 p-4">
          <div className="mb-2 flex items-center gap-2 text-xs font-semibold uppercase tracking-wide text-muted-foreground"><Sparkles className="size-3.5 text-primary" /> Laporan mingguan Groq {ai && `· ${fmtDate(ai.at)}`}</div>
          {aiBusy && !ai ? <div className="text-sm text-muted-foreground">Menganalisis…</div> : <p className="whitespace-pre-wrap text-sm">{ai?.text.replace(/\*\*/g, "")}</p>}
        </div>
      </Section>
      <BlockchainLedger blocks={blocks} />
      <WalletRoleSettings />
    </AppShell>
  );
}

function WalletRoleSettings() {
  const { ready, walletAddresses, localWalletAddresses, walletEnvOverrides, setWalletAddresses } = useStore();
  const [draft, setDraft] = useState(localWalletAddresses);
  const [feedback, setFeedback] = useState<{ error: boolean; text: string } | null>(null);

  useEffect(() => { setDraft(localWalletAddresses); }, [localWalletAddresses]);

  const save = (event: FormEvent<HTMLFormElement>) => {
    event.preventDefault();
    const effective = {
      admin: walletEnvOverrides.admin ? walletAddresses.admin : draft.admin.trim(),
      karyawan: walletEnvOverrides.karyawan ? walletAddresses.karyawan : draft.karyawan.trim(),
    };
    if (!isValidWalletAddress(effective.admin) || !isValidWalletAddress(effective.karyawan)) {
      setFeedback({ error: true, text: "Masukkan alamat Solana base58 yang valid untuk kedua role." });
      return;
    }
    if (effective.admin === effective.karyawan) {
      setFeedback({ error: true, text: "Wallet Admin dan Karyawan harus berbeda." });
      return;
    }
    if (!setWalletAddresses({ admin: draft.admin.trim(), karyawan: draft.karyawan.trim() })) {
      setFeedback({ error: true, text: "Konfigurasi gagal disimpan. Periksa penyimpanan browser dan alamat wallet." });
      return;
    }
    setFeedback({ error: false, text: "Alamat wallet tersimpan di localStorage untuk browser ini." });
  };

  const input = (role: "admin" | "karyawan", label: string) => (
    <label className="block text-sm">
      {label}
      <input
        value={walletEnvOverrides[role] ? walletAddresses[role] : draft[role]}
        onChange={(event) => {
          setDraft((current) => ({ ...current, [role]: event.target.value }));
          setFeedback(null);
        }}
        readOnly={walletEnvOverrides[role]}
        aria-label={`Wallet ${label}`}
        className="mt-1 w-full rounded-md border border-input bg-background px-3 py-2 font-mono text-xs read-only:opacity-70"
      />
      <span className="mt-1 block text-xs text-muted-foreground">
        {walletEnvOverrides[role] ? `Dikunci oleh VITE_${role === "admin" ? "ADMIN" : "KARYAWAN"}_WALLET.` : "Fallback tersimpan lokal di browser ini."}
      </span>
    </label>
  );

  return (
    <Section id="wallet-settings" title="Pengaturan Wallet Demo" desc="Tetapkan alamat Phantom yang diizinkan untuk tiap role. Environment variable mengungguli fallback localStorage.">
      <form onSubmit={save} className="grid gap-4 md:grid-cols-2">
        {input("admin", "Admin")}
        {input("karyawan", "Karyawan")}
        <div className="flex flex-col items-start gap-2 md:col-span-2">
          <Button type="submit" disabled={!ready}>Simpan alamat wallet</Button>
          {feedback && <p role={feedback.error ? "alert" : "status"} className={`text-sm ${feedback.error ? "text-destructive" : "text-success"}`}>{feedback.text}</p>}
          <p className="text-xs text-muted-foreground">Alamat harus berbeda. Jika akun aktif tidak cocok, buka Phantom → Switch Account dan pilih akun sesuai role.</p>
        </div>
      </form>
    </Section>
  );
}
