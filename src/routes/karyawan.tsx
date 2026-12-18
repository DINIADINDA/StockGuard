import { createFileRoute } from "@tanstack/react-router";
import { useState } from "react";
import { Boxes, FilePlus2, History, PenLine } from "lucide-react";
import { Button } from "@/components/ui/button";
import { AppShell, Section } from "@/components/AppShell";
import { WalletButton } from "@/components/WalletButton";
import { StatusBadge, StockBadge } from "@/components/Badges";
import { EMPLOYEE_NAME, fmtDate, useStore } from "@/lib/store";

export const Route = createFileRoute("/karyawan")({
  head: () => ({
    meta: [
      { title: "Dashboard Karyawan · StokGuard" },
      { name: "description", content: "Lihat stok gudang dan ajukan barang masuk/keluar bertanda tangan wallet." },
      { property: "og:title", content: "Dashboard Karyawan · StokGuard" },
      { property: "og:description", content: "Pengajuan stok bertanda tangan wallet." },
      { property: "og:type", content: "website" },
      { name: "twitter:card", content: "summary_large_image" },
    ],
  }),
  component: Karyawan,
});

function Karyawan() {
  const { items, requests, submitRequest } = useStore();
  const [itemId, setItemId] = useState("");
  const [type, setType] = useState<"Masuk" | "Keluar">("Masuk");
  const [qty, setQty] = useState(1);
  const [note, setNote] = useState("");
  const [busy, setBusy] = useState(false);
  const sel = items.find((i) => i.id === (itemId || items[0]?.id));
  const over = type === "Keluar" && sel ? qty > sel.stock : false;
  const mine = requests.filter((r) => r.requester === EMPLOYEE_NAME);

  const submit = async () => {
    if (!sel || qty < 1 || over) return;
    setBusy(true);
    const ok = await submitRequest({ itemId: sel.id, type, qty, note });
    setBusy(false);
    if (ok) { setQty(1); setNote(""); }
  };

  return (
    <AppShell role="karyawan" nav={[{ id: "stok", label: "Stok Barang", icon: <Boxes className="size-4" /> }, { id: "form", label: "Ajukan Perubahan", icon: <FilePlus2 className="size-4" /> }, { id: "riwayat", label: "Riwayat Pengajuan", icon: <History className="size-4" /> }]}>
      <Section id="stok" title="Stok Gudang Saat Ini">
        <div className="grid gap-3 sm:grid-cols-2 lg:grid-cols-3">
          {items.map((i) => (
            <div key={i.id} className="rounded-lg border border-border p-4">
              <div className="flex items-start justify-between gap-2"><div className="min-w-0"><div className="truncate font-medium">{i.name}</div><div className="font-mono text-xs text-muted-foreground">{i.sku} · {i.category}</div></div><StockBadge item={i} /></div>
              <div className="mt-3 font-display text-2xl font-bold">{i.stock.toLocaleString("id-ID")} <span className="text-sm font-normal text-muted-foreground">{i.unit}</span></div>
              <div className="text-xs text-muted-foreground">Minimum {i.minStock}</div>
            </div>
          ))}
        </div>
      </Section>
      <Section id="form" title="Form Pengajuan Barang" desc="Pengajuan ditandatangani dengan wallet lalu dikirim ke antrean Admin." action={<WalletButton role="karyawan" />}>
        <form onSubmit={(e) => { e.preventDefault(); void submit(); }} className="grid gap-4 md:grid-cols-2">
          <label className="text-sm">Barang
            <select value={sel?.id ?? ""} onChange={(e) => setItemId(e.target.value)} className="mt-1 w-full rounded-md border border-input bg-background px-3 py-2">
              {items.map((i) => <option key={i.id} value={i.id}>{i.name} (stok {i.stock})</option>)}
            </select>
          </label>
          <div className="text-sm">Tipe
            <div className="mt-1 grid grid-cols-2 gap-2">
              {(["Masuk", "Keluar"] as const).map((t) => (
                <button type="button" key={t} onClick={() => setType(t)} className={`rounded-md border px-3 py-2 ${type === t ? "border-primary bg-primary/10 text-primary" : "border-input"}`}>{t}</button>
              ))}
            </div>
          </div>
          <label className="text-sm">Jumlah
            <input type="number" min={1} value={qty} onChange={(e) => setQty(Math.max(0, Number(e.target.value)))} className="mt-1 w-full rounded-md border border-input bg-background px-3 py-2" />
            {over && <span className="mt-1 block text-xs text-destructive">Jumlah keluar melebihi stok tersedia ({sel?.stock}).</span>}
          </label>
          <label className="text-sm">Catatan
            <input value={note} onChange={(e) => setNote(e.target.value)} placeholder="cth. kiriman supplier" className="mt-1 w-full rounded-md border border-input bg-background px-3 py-2" />
          </label>
          <div className="flex flex-wrap items-center gap-3 md:col-span-2">
            <Button type="submit" disabled={busy || over || qty < 1}><PenLine /> Sign & Submit</Button>
          </div>
        </form>
      </Section>
      <Section id="riwayat" title="Riwayat Pengajuan Saya">
        <div className="overflow-x-auto">
          <table className="w-full text-sm">
            <thead className="text-left text-xs text-muted-foreground"><tr><th className="py-2 pr-3">Waktu</th><th className="pr-3">Barang</th><th className="pr-3">Tipe</th><th className="pr-3">Qty</th><th className="pr-3">Status</th><th>Hash / Keterangan</th></tr></thead>
            <tbody>
              {mine.map((r) => (
                <tr key={r.id} className="border-t border-border">
                  <td className="py-2 pr-3 whitespace-nowrap">{fmtDate(r.createdAt)}</td>
                  <td className="pr-3">{items.find((i) => i.id === r.itemId)?.name}</td>
                  <td className="pr-3">{r.type}</td><td className="pr-3">{r.qty}</td>
                  <td className="pr-3"><StatusBadge status={r.status} /></td>
                  <td className="max-w-[260px] break-all font-mono text-xs">{r.blockHash ?? (r.rejectReason ? <span className="font-sans">Alasan: {r.rejectReason}</span> : "—")}</td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </Section>
    </AppShell>
  );
}
