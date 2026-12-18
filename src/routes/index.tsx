import { createFileRoute, useNavigate } from "@tanstack/react-router";
import { ShieldCheck, FileSignature, UserCheck, Link2, SearchCheck, Moon, Sun, ArrowRight, Lock, Layers, Check, ChevronDown } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Logo } from "@/components/AppShell";
import { Chatbot } from "@/components/Chatbot";
import { useStore, type Role } from "@/lib/store";

export const Route = createFileRoute("/")({
  head: () => ({
    meta: [
      { title: "StokGuard: Inventaris Anti-Manipulasi" },
      { name: "description", content: "Inventaris gudang dengan persetujuan berjenjang dan ledger hash berantai yang bisa diverifikasi publik." },
      { property: "og:title", content: "StokGuard: Inventaris Anti-Manipulasi" },
      { property: "og:description", content: "Persetujuan berjenjang, tanda tangan wallet, dan ledger hash berantai." },
      { property: "og:type", content: "website" },
      { name: "twitter:card", content: "summary_large_image" },
    ],
  }),
  component: Landing,
});

const steps = [
  { icon: FileSignature, t: "Karyawan mengajukan", d: "Form barang masuk/keluar ditandatangani dengan Phantom Wallet." },
  { icon: UserCheck, t: "Admin menyetujui", d: "Manajer meninjau, lalu Approve dengan tanda tangan kedua." },
  { icon: Link2, t: "Blok baru dirantai", d: "Hash SHA-256 baru merujuk previousHash blok sebelumnya." },
  { icon: SearchCheck, t: "Publik memverifikasi", d: "Siapa pun bisa mengecek keaslian transaksi lewat hash." },
];
const values = [
  { icon: Lock, t: "Anti-manipulasi", d: "Catatan yang sudah dirantai tidak bisa diubah diam-diam tanpa memutus rantai hash." },
  { icon: Layers, t: "Persetujuan berjenjang", d: "Tidak ada perubahan stok tanpa pengaju dan penyetuju yang berbeda." },
  { icon: Link2, t: "Jejak hash berantai", d: "Setiap blok menyimpan signer, alamat wallet, dan signature asli untuk non-repudiation." },
];

const chain = [
  {
    index: 3, item: "Pallet Plastik Industri", type: "Masuk", qty: 40,
    hash: "9f2c41b8e07d5a6c31d8f4b207e9ac15d6b0f83a72ce4190bd5e8c27f104a6d3",
    prev: "3ab7c0de55f2914a8e6d0b73c1f58249e7a2d406b91c8f35a0d7e264c8b195f0",
  },
  {
    index: 2, item: "Scanner Barcode Handheld", type: "Keluar", qty: 8,
    hash: "3ab7c0de55f2914a8e6d0b73c1f58249e7a2d406b91c8f35a0d7e264c8b195f0",
    prev: "c81f6d3a07be4952fd18a6c0e53b7294da0f618c37e9205b4d8a1f6c09e3b7d2",
  },
  {
    index: 1, item: "Karton Kemasan Tebal", type: "Masuk", qty: 300,
    hash: "c81f6d3a07be4952fd18a6c0e53b7294da0f618c37e9205b4d8a1f6c09e3b7d2",
    prev: "0000000000000000000000000000000000000000000000000000000000000000",
  },
];

const hex = (h: string) => `${h.slice(0, 10)}…${h.slice(-6)}`;

function ChainPreview() {
  return (
    <div className="relative rounded-2xl border border-border bg-card/80 p-4 shadow-[var(--shadow-glow)] backdrop-blur">
      <div className="mb-3 flex items-center justify-between gap-2 px-1">
        <div className="flex items-center gap-2 text-xs font-semibold uppercase tracking-wider text-muted-foreground">
          <Link2 className="size-4 text-primary" /> Pratinjau ledger
        </div>
        <span className="flex items-center gap-1.5 rounded-full border border-border bg-muted/60 px-2.5 py-1 text-[11px] text-muted-foreground">
          <span className="size-1.5 rounded-full bg-success animate-pulse" /> Rantai utuh
        </span>
      </div>

      <div className="space-y-1">
        {chain.map((b, i) => (
          <div key={b.index}>
            <div className="rounded-xl border border-border bg-background/70 p-3">
              <div className="flex items-center justify-between gap-2">
                <span className="font-mono text-[11px] text-primary">BLOK #{String(b.index).padStart(2, "0")}</span>
                <span
                  className={`rounded px-1.5 py-0.5 text-[10px] font-semibold uppercase ${
                    b.type === "Masuk" ? "bg-success/15 text-success" : "bg-warning/15 text-warning"
                  }`}
                >
                  {b.type} {b.qty}
                </span>
              </div>
              <div className="mt-1 truncate text-sm font-medium">{b.item}</div>
              <div className="mt-2 space-y-1 font-mono text-[11px] leading-relaxed">
                <div className="flex items-center gap-2">
                  <span className="w-10 shrink-0 text-muted-foreground">hash</span>
                  <span className="truncate text-foreground/80">{hex(b.hash)}</span>
                </div>
                <div className="flex items-center gap-2">
                  <span className="w-10 shrink-0 text-muted-foreground">prev</span>
                  <span className="truncate text-muted-foreground">{hex(b.prev)}</span>
                </div>
              </div>
            </div>

            {i < chain.length - 1 && (
              <div className="flex items-center gap-2 py-1.5 pl-4">
                <ChevronDown className="size-4 shrink-0 text-primary" />
                <span className="font-mono text-[10px] text-muted-foreground">previousHash merujuk blok #{String(chain[i + 1]!.index).padStart(2, "0")}</span>
              </div>
            )}
          </div>
        ))}
      </div>

      <div className="mt-3 flex items-center gap-2 rounded-lg border border-border bg-muted/40 px-3 py-2 text-xs text-muted-foreground">
        <Check className="size-3.5 shrink-0 text-success" />
        3 blok terverifikasi · tidak ada hash yang diubah
      </div>
    </div>
  );
}

function Landing() {
  const { setRole, theme, toggleTheme } = useStore();
  const navigate = useNavigate();
  const enter = (r: Role) => {
    setRole(r);
    navigate({ to: r === "admin" ? "/admin" : r === "karyawan" ? "/karyawan" : "/verifikasi" });
  };
  return (
    <div className="min-h-screen bg-background">
      <header className="sticky top-0 z-40 border-b border-border bg-background/85 backdrop-blur">
        <div className="mx-auto flex max-w-6xl items-center justify-between gap-3 px-5 py-4">
          <Logo />
          <div className="flex items-center gap-2">
            <a href="#keunggulan" className="hidden text-sm text-muted-foreground transition hover:text-foreground md:inline">Keunggulan</a>
            <a href="#cara-kerja" className="hidden text-sm text-muted-foreground transition hover:text-foreground md:inline">Cara Kerja</a>
            <Button variant="outline" size="sm" onClick={toggleTheme} aria-label="Ganti tema" className="gap-2">
              {theme === "dark" ? <Sun className="size-4" /> : <Moon className="size-4" />}
              <span className="hidden sm:inline">{theme === "dark" ? "Light Mode" : "Dark Mode"}</span>
            </Button>
          </div>
        </div>
      </header>

      <section className="relative mx-auto max-w-6xl px-5 pb-16 pt-10 md:pt-16">
        <div className="pointer-events-none absolute inset-0 -z-0 bg-[image:var(--gradient-hero)] opacity-60 blur-3xl" />
        <div className="relative grid items-center gap-10 lg:grid-cols-[1.05fr_minmax(0,0.95fr)]">
          <div className="max-w-3xl">
            <span className="inline-flex items-center gap-2 rounded-full border border-border bg-card px-3 py-1 text-xs text-muted-foreground">
              <ShieldCheck className="size-3.5 text-primary" /> Ledger lokal · tanda tangan Phantom asli
            </span>
            <h1 className="mt-5 font-display text-4xl font-bold leading-tight md:text-6xl">
              Stok gudang yang <span className="bg-[image:var(--gradient-primary)] bg-clip-text text-transparent">tidak bisa dipalsukan.</span>
            </h1>
            <p className="mt-5 max-w-2xl text-lg text-muted-foreground">
              StokGuard memastikan setiap unit yang masuk dan keluar tercatat lewat persetujuan berjenjang, ditandatangani wallet, dan dikunci dalam rantai hash yang bisa diaudit siapa saja.
            </p>
            <div className="mt-8 flex flex-wrap gap-3">
              <Button size="lg" onClick={() => enter("admin")} className="bg-[image:var(--gradient-primary)] text-primary-foreground shadow-[var(--shadow-glow)]">
                Masuk sebagai Admin <ArrowRight />
              </Button>
              <Button size="lg" variant="outline" onClick={() => enter("karyawan")}>Masuk sebagai Karyawan</Button>
              <Button size="lg" variant="ghost" onClick={() => enter("publik")}><SearchCheck /> Buka Verifikasi Publik</Button>
            </div>
          </div>
          <ChainPreview />
        </div>
      </section>

      <section id="keunggulan" className="mx-auto grid max-w-6xl scroll-mt-24 gap-4 px-5 md:grid-cols-3">
        {values.map((v) => (
          <div key={v.t} className="rounded-xl border border-border bg-card p-6">
            <v.icon className="size-6 text-primary" /><h3 className="mt-3 font-display font-semibold">{v.t}</h3><p className="mt-1 text-sm text-muted-foreground">{v.d}</p>
          </div>
        ))}
      </section>

      <section id="cara-kerja" className="mx-auto max-w-6xl scroll-mt-24 px-5 py-20">
        <h2 className="font-display text-2xl font-bold md:text-3xl">Cara kerja pencatatan berantai</h2>
        <ol className="mt-8 grid gap-4 md:grid-cols-4">
          {steps.map((s, i) => (
            <li key={s.t} className="relative rounded-xl border border-border bg-card p-5">
              <div className="font-mono text-xs text-primary">BLOK {String(i + 1).padStart(2, "0")}</div>
              <s.icon className="mt-3 size-7" /><h3 className="mt-3 font-semibold">{s.t}</h3><p className="mt-1 text-sm text-muted-foreground">{s.d}</p>
              {i < 3 && <Link2 className="absolute -right-3 top-1/2 hidden size-5 -translate-y-1/2 text-primary md:block" />}
            </li>
          ))}
        </ol>
      </section>

      <footer className="border-t border-border py-6 text-center text-xs text-muted-foreground">StokGuard demo · data tersimpan di browser Anda · tidak pernah meminta private key atau seed phrase</footer>
      <Chatbot />
    </div>
  );
}
