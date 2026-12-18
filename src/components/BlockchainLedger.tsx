import { useState, type ReactNode } from "react";
import { Copy, ChevronRight, Blocks } from "lucide-react";
import { toast } from "sonner";
import { Button } from "@/components/ui/button";
import { Dialog, DialogContent, DialogDescription, DialogHeader, DialogTitle } from "@/components/ui/dialog";
import { fmtDate, short, type Block } from "@/lib/store";

function HashValue({ label, value, full = false }: { label: string; value: string; full?: boolean }) {
  const copy = async () => {
    try {
      await navigator.clipboard.writeText(value);
      toast.success("Tersalin", { description: label });
    } catch {
      toast.error("Tidak dapat menyalin. Pilih kode dan salin secara manual.");
    }
  };
  return (
    <div className="grid min-w-0 grid-cols-[minmax(0,1fr)_auto] items-start gap-2">
      <code title={value} className={`min-w-0 select-text font-mono text-xs leading-6 ${full ? "break-all whitespace-normal" : "whitespace-nowrap"}`}>
        {full ? value : `${value.slice(0, 10)}…${value.slice(-8)}`}
      </code>
      <Button type="button" variant="ghost" size="icon" className="size-7 shrink-0 text-muted-foreground" aria-label={`Salin ${label}`} title={`Salin ${label}`} onClick={(event) => { event.stopPropagation(); void copy(); }}>
        <Copy />
      </Button>
    </div>
  );
}

function DetailField({ label, children }: { label: string; children: ReactNode }) {
  return <div className="min-w-0"><dt className="mb-1 text-xs text-muted-foreground">{label}</dt><dd className="break-words text-sm leading-relaxed">{children}</dd></div>;
}

function StockChange({ block }: { block: Block }) {
  if (block.type === "Genesis") return <span className="text-xs text-muted-foreground">Genesis · stok awal</span>;
  return <div className="mt-1 flex items-center gap-2 whitespace-nowrap text-xs"><span className={`rounded px-2 py-0.5 font-medium ${block.type === "Masuk" ? "bg-success/10 text-success" : "bg-warning/10 text-warning"}`}>{block.type} {block.type === "Masuk" ? "+" : "−"}{block.qty}</span><span className="text-muted-foreground">Stok akhir: {block.stockAfter}</span></div>;
}

export function BlockchainLedger({ blocks }: { blocks: Block[] }) {
  const [selected, setSelected] = useState<Block | null>(null);
  return (
    <section id="ledger" className="min-w-0 scroll-mt-20 space-y-4">
      <header className="grid grid-cols-[minmax(0,1fr)_auto] items-center gap-3 sm:flex sm:justify-between">
        <h2 className="min-w-0 font-display text-lg font-semibold">Blockchain Ledger</h2>
        <span className="flex shrink-0 items-center gap-1.5 text-xs text-muted-foreground"><Blocks className="size-4 shrink-0" />{blocks.length} blok</span>
      </header>
      <div className="max-w-full overflow-x-auto rounded-lg border border-border" role="region" aria-label="Tabel Blockchain Ledger" tabIndex={0}>
        <table className="relative w-full min-w-[1780px] table-fixed text-left text-sm">
          <caption className="sr-only">Blockchain Ledger, blok terbaru terlebih dahulu</caption>
          <colgroup><col className="w-[88px]" /><col className="w-[250px]" /><col className="w-[155px]" /><col className="w-[200px]" /><col className="w-[250px]" /><col className="w-[250px]" /><col className="w-[200px]" /><col className="w-[250px]" /><col className="w-[250px]" /><col className="w-[250px]" /><col className="w-[52px]" /></colgroup>
          <thead className="bg-muted text-xs text-muted-foreground">
            <tr>{["Block #", "Barang / Perubahan Stok", "Timestamp", "Pengaju / Role", "Wallet Pengaju", "Signature Pengaju", "Signer / Role", "Wallet Signer", "Signature Signer", "Previous Hash"].map((label, index) => <th key={label} scope="col" className={`px-4 py-3 whitespace-nowrap font-medium ${index === 0 ? "sticky left-0 z-10 bg-muted" : ""}`}>{label}</th>)}<th scope="col"><span className="sr-only">Detail</span></th></tr>
          </thead>
          <tbody>
            {[...blocks].reverse().map((block) => (
              <tr key={block.hash} className="group cursor-pointer border-t border-border bg-card transition-colors hover:bg-accent/40" onClick={() => setSelected(block)}>
                <td className="sticky left-0 z-10 bg-card px-4 py-4 font-mono text-primary group-hover:bg-accent"><Button variant="ghost" size="sm" className="h-8 px-1 font-mono font-semibold" aria-label={`Buka detail blok #${block.index}`} onClick={(event) => { event.stopPropagation(); setSelected(block); }}>#{block.index}</Button></td>
                <td className="px-4 py-4"><div className="whitespace-nowrap font-medium">{block.itemName}</div><StockChange block={block} /></td>
                <td className="px-4 py-4 whitespace-nowrap text-xs text-muted-foreground">{fmtDate(block.timestamp)}</td>
                <td className="px-4 py-4 text-xs leading-relaxed">{block.requester}<span className="mt-1 block text-muted-foreground">{block.requesterRole}</span></td>
                <td className="px-4 py-4 font-mono text-xs" title={block.requesterWalletAddress}>{block.requesterWalletAddress ? short(block.requesterWalletAddress) : <span className="font-sans text-muted-foreground">Data demo lama</span>}</td>
                <td className="px-4 py-4">{block.requesterSignature ? <HashValue label={`Signature pengaju blok #${block.index}`} value={block.requesterSignature} /> : <span className="text-xs text-muted-foreground">Data demo lama</span>}</td>
                <td className="px-4 py-4 text-xs leading-relaxed">{block.signer}<span className="mt-1 block text-muted-foreground">{block.role}</span></td>
                <td className="px-4 py-4 font-mono text-xs" title={block.walletAddress}>{block.walletAddress ? short(block.walletAddress) : <span className="font-sans text-muted-foreground">Data demo lama</span>}</td>
                <td className="px-4 py-4">{block.signature ? <HashValue label={`Signature signer blok #${block.index}`} value={block.signature} /> : <span className="text-xs text-muted-foreground">Data demo lama</span>}</td>
                <td className="px-4 py-4 text-muted-foreground"><HashValue label={`Previous Hash blok #${block.index}`} value={block.previousHash} /></td>
                <td className="pr-3"><ChevronRight className="size-4 text-muted-foreground" /></td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>
      <Dialog open={selected !== null} onOpenChange={(open) => { if (!open) setSelected(null); }}>
        <DialogContent className="max-h-[85dvh] w-[calc(100%-2rem)] max-w-2xl overflow-y-auto rounded-lg p-5 sm:p-6">
          {selected && <>
            <DialogHeader className="min-w-0 pr-6 text-left">
              <DialogTitle className="font-display tracking-normal">Detail Blok #{selected.index}</DialogTitle>
              <DialogDescription className="break-words">{selected.itemName}</DialogDescription>
            </DialogHeader>
            <dl className="grid min-w-0 gap-4 sm:grid-cols-2">
              <DetailField label="Block #">#{selected.index}</DetailField>
              <DetailField label="Timestamp / Persetujuan">{fmtDate(selected.timestamp)}</DetailField>
              <DetailField label="Barang">{selected.itemName}</DetailField>
              <DetailField label="Perubahan Qty"><StockChange block={selected} /></DetailField>
              <DetailField label="Pengaju / role">{selected.requester} · {selected.requesterRole}</DetailField>
              <DetailField label="Signer / role">{selected.signer} · {selected.role}</DetailField>
              <DetailField label="Waktu pengajuan">{fmtDate(selected.requestedAt)}</DetailField>
              <div className="min-w-0 sm:col-span-2"><DetailField label="Wallet pengaju"><code className="break-all font-mono text-xs">{selected.requesterWalletAddress || "Data demo lama"}</code></DetailField></div>
              <div className="min-w-0 sm:col-span-2"><DetailField label="Wallet signer"><code className="break-all font-mono text-xs">{selected.walletAddress || "Data demo lama"}</code></DetailField></div>
            </dl>
            <dl className="min-w-0 space-y-4 border-t border-border pt-4">
              <DetailField label="Signature pengaju">{selected.requesterSignature ? <HashValue label="Signature pengaju" value={selected.requesterSignature} full /> : "Data demo lama — tidak memiliki tanda tangan wallet asli."}</DetailField>
              <DetailField label="Hash"><HashValue label="Hash" value={selected.hash} full /></DetailField>
              <DetailField label="Signature signer">{selected.signature ? <HashValue label="Signature signer" value={selected.signature} full /> : "Data demo lama — tidak memiliki tanda tangan wallet asli."}</DetailField>
              <DetailField label="Previous Hash"><HashValue label="Previous Hash" value={selected.previousHash} full /></DetailField>
            </dl>
          </>}
        </DialogContent>
      </Dialog>
    </section>
  );
}