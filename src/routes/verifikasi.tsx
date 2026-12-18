import { createFileRoute, Link } from "@tanstack/react-router";
import { useState } from "react";
import { Search, CheckCircle2, XCircle, Fingerprint, ShieldCheck } from "lucide-react";
import { Button } from "@/components/ui/button";
import { AppShell, Section } from "@/components/AppShell";
import { WalletButton } from "@/components/WalletButton";
import { fmtDate, short, useStore, type Block } from "@/lib/store";
import { SOLANA_NETWORK, SOLANA_RPC_URL } from "@/lib/phantom";

export const Route = createFileRoute("/verifikasi")({
  head: () => ({
    meta: [
      { title: "Verifikasi Publik · StokGuard" },
      { name: "description", content: "Verifikasi keaslian transaksi stok StokGuard menggunakan kode hash." },
      { property: "og:title", content: "Verifikasi Publik · StokGuard" },
      { property: "og:description", content: "Cek keaslian transaksi stok lewat hash ledger." },
      { property: "og:type", content: "website" },
      { name: "twitter:card", content: "summary_large_image" },
    ],
  }),
  component: Verify,
});

function Verify() {
  const { blocks, requests, wallet } = useStore();
  const [q, setQ] = useState("");
  const [result, setResult] = useState<{ block: Block | null; chainOk: boolean } | null>(null);
  const check = (h: string) => {
    const hash = h.trim().toLowerCase();
    setQ(hash);
    const idx = blocks.findIndex((b) => b.hash === hash);
    const block = idx >= 0 ? blocks[idx]! : null;
    const chainOk = idx <= 0 || blocks[idx]!.previousHash === blocks[idx - 1]!.hash;
    setResult({ block, chainOk });
  };
  const latest = blocks[blocks.length - 1];
  const req = result?.block ? requests.find((r) => r.id === result.block!.requestId) : undefined;
  const prev = result?.block ? blocks.find((b) => b.hash === result.block!.previousHash) : undefined;

  return (
    <AppShell role="publik" nav={[{ id: "cari", label: "Verifikasi Hash", icon: <Search className="size-4" /> }, { id: "wallet", label: "Wallet Simulasi", icon: <Fingerprint className="size-4" /> }]}>
      <Section id="cari" title="Verifikasi Transaksi" desc="Masukkan hash transaksi 64 karakter untuk memeriksa keasliannya di ledger.">
        <form onSubmit={(e) => { e.preventDefault(); check(q); }} className="flex flex-col gap-2 sm:flex-row">
          <input value={q} onChange={(e) => setQ(e.target.value)} placeholder="cth. 3fa9…(64 hex)" aria-label="Kode hash" className="min-w-0 flex-1 rounded-md border border-input bg-background px-3 py-2 font-mono text-sm outline-hidden focus:ring-2 focus:ring-ring" />
          <Button type="submit"><Search /> Verifikasi</Button>
        </form>
        <div className="mt-3 flex flex-wrap gap-2 text-xs">
          {latest && <Button size="sm" variant="outline" onClick={() => check(latest.hash)}>Contoh hash valid (blok #{latest.index})</Button>}
          <Button size="sm" variant="outline" onClick={() => check("deadbeef".repeat(8))}>Coba hash palsu</Button>
        </div>
        {result && (result.block ? (
          <div className="mt-6 rounded-lg border border-success/40 bg-success/10 p-5">
            <div className="flex items-center gap-2 font-semibold text-success"><CheckCircle2 /> Valid — tercatat di blok #{result.block.index}{result.chainOk ? " · rantai utuh" : " · PERINGATAN rantai putus"}</div>
            <dl className="mt-4 grid gap-3 text-sm sm:grid-cols-2">
              <Field k="Barang" v={result.block.itemName} />
              <Field k="Perubahan" v={result.block.type === "Genesis" ? "—" : `${result.block.type === "Masuk" ? "+" : "−"}${result.block.qty} (stok jadi ${result.block.stockAfter})`} />
              <Field k="Pengaju" v={result.block.requester} />
              <Field k="Role pengaju" v={result.block.requesterRole} />
              <Field k="Penyetuju / Signer" v={result.block.signer} />
              <Field k="Role signer" v={result.block.role} />
              <Field k="Waktu pengajuan" v={fmtDate(result.block.requestedAt)} />
              <Field k="Waktu persetujuan" v={fmtDate(result.block.timestamp)} />
              <Field k="Wallet pengaju" v={result.block.requesterWalletAddress || req?.requesterWallet || "Data demo lama — tidak tersedia"} mono />
              <Field k="Wallet signer" v={result.block.walletAddress || "Data demo lama — tidak tersedia"} mono />
              <Field k="Signature pengaju" v={result.block.requesterSignature || req?.requesterSig || "Data demo lama — tidak tersedia"} mono />
              <Field k="Signature signer" v={result.block.signature || "Data demo lama — tidak tersedia"} mono />
              <Field k="Hash" v={result.block.hash} mono />
              <div className="sm:col-span-2">
                <dt className="text-xs text-muted-foreground">Previous hash</dt>
                <dd className="break-all font-mono text-xs">{result.block.previousHash}</dd>
                {prev ? <button className="mt-1 text-xs text-primary underline" onClick={() => check(prev.hash)}>Telusuri blok sebelumnya (#{prev.index}) →</button> : <span className="text-xs text-muted-foreground">Blok genesis — tidak ada blok sebelumnya.</span>}
              </div>
            </dl>
          </div>
        ) : (
          <div className="mt-6 flex items-center gap-2 rounded-lg border border-destructive/40 bg-destructive/10 p-5 font-semibold text-destructive"><XCircle /> Tidak Valid / Tidak Ditemukan — hash tidak cocok dengan blok mana pun.</div>
        ))}
      </Section>
      <Section id="wallet" title="Phantom Wallet · Solana Devnet" action={<WalletButton role="publik" />}>
        {wallet ? (
          <div className="space-y-1 text-sm">
            <div className="flex items-center gap-2"><ShieldCheck className="size-4 text-success" /> Terhubung: <span className="font-mono">{short(wallet.address)}</span> · {SOLANA_NETWORK}</div>
            <div className="break-all text-muted-foreground">RPC: {SOLANA_RPC_URL}</div>
          </div>
        ) : <p className="text-sm text-muted-foreground">Belum terhubung. Gunakan tombol Connect Phantom Wallet di atas.</p>}
        <p className="mt-4 text-xs text-muted-foreground">Ingin mencoba alur lain? <Link to="/" className="text-primary underline">Kembali ke halaman utama</Link>.</p>
      </Section>
    </AppShell>
  );
}
function Field({ k, v, mono }: { k: string; v: string; mono?: boolean }) {
  return <div><dt className="text-xs text-muted-foreground">{k}</dt><dd className={mono ? "break-all font-mono text-xs" : ""}>{v}</dd></div>;
}
