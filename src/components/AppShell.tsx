import { Link, useNavigate } from "@tanstack/react-router";
import { useState, type ReactNode } from "react";
import { Menu, Moon, Sun, RotateCcw, LogOut, ShieldCheck } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Sheet, SheetContent, SheetTitle } from "@/components/ui/sheet";
import { useStore, type Role } from "@/lib/store";
import { WalletButton } from "./WalletButton";
import { Chatbot } from "./Chatbot";

export type NavItem = { id: string; label: string; icon: ReactNode };
const roleLabel: Record<Role, string> = { admin: "Admin · Manajer Gudang", karyawan: "Karyawan · Staf Gudang", publik: "Auditor / Publik" };

export function Logo() {
  return (
    <Link to="/" className="flex items-center gap-2 font-display text-lg font-bold">
      <span className="grid size-8 place-items-center rounded-lg bg-[image:var(--gradient-primary)] text-primary-foreground"><ShieldCheck className="size-5" /></span>
      StokGuard
    </Link>
  );
}

export function AppShell({ role, nav, children }: { role: Role; nav: NavItem[]; children: ReactNode }) {
  const { theme, toggleTheme, resetDemo, setRole, disconnectWallet, ready } = useStore();
  const navigate = useNavigate();
  const [open, setOpen] = useState(false);
  const logout = () => { setRole(null); disconnectWallet(); navigate({ to: "/" }); };
  const go = (id: string) => { setOpen(false); document.getElementById(id)?.scrollIntoView({ behavior: "smooth", block: "start" }); };

  const side = (
    <div className="flex h-full flex-col gap-6 p-5">
      <Logo />
      <div className="rounded-lg border border-border bg-muted/50 p-3 text-xs">
        <div className="text-muted-foreground">Role aktif</div>
        <div className="font-semibold">{roleLabel[role]}</div>
      </div>
      <WalletButton role={role} />
      <nav className="flex flex-col gap-1">
        {nav.map((n) => (
          <button key={n.id} onClick={() => go(n.id)} className="flex items-center gap-3 rounded-md px-3 py-2 text-left text-sm text-muted-foreground transition hover:bg-accent hover:text-accent-foreground">
            {n.icon}{n.label}
          </button>
        ))}
      </nav>
      <div className="mt-auto flex flex-col gap-2">
        <Button variant="outline" size="sm" onClick={resetDemo}><RotateCcw className="size-4" /> Reset Demo Data</Button>
        <Button variant="ghost" size="sm" onClick={logout}><LogOut className="size-4" /> Log Out</Button>
      </div>
    </div>
  );

  return (
    <div className="min-h-screen bg-background">
      <aside className="fixed inset-y-0 left-0 hidden w-64 border-r border-border bg-sidebar lg:block">{side}</aside>
      <Sheet open={open} onOpenChange={setOpen}>
        <SheetContent side="left" className="w-72 p-0"><SheetTitle className="sr-only">Menu</SheetTitle>{side}</SheetContent>
      </Sheet>
      <div className="lg:pl-64">
        <header className="sticky top-0 z-40 flex flex-wrap items-center gap-2 border-b border-border bg-background/80 px-4 py-3 backdrop-blur">
          <Button variant="ghost" size="icon" className="lg:hidden" onClick={() => setOpen(true)} aria-label="Buka menu"><Menu /></Button>
          <div className="min-w-0 flex-1 truncate text-sm text-muted-foreground"><span className="hidden sm:inline">{roleLabel[role]}</span></div>
          <div className="order-last w-full sm:order-none sm:w-auto"><WalletButton role={role} /></div>
          <Button variant="ghost" size="icon" onClick={toggleTheme} aria-label="Ganti tema">{theme === "dark" ? <Sun /> : <Moon />}</Button>
          <Button variant="ghost" size="icon" onClick={logout} aria-label="Log Out" className="hidden sm:inline-flex"><LogOut /></Button>
        </header>
        <main className="mx-auto max-w-7xl space-y-8 p-4 md:p-8">{ready ? children : <div className="py-20 text-center text-muted-foreground">Memuat data…</div>}</main>
      </div>
      <Chatbot />
    </div>
  );
}

export function Section({ id, title, desc, children, action }: { id: string; title: string; desc?: string; children: ReactNode; action?: ReactNode }) {
  return (
    <section id={id} className="scroll-mt-20 rounded-xl border border-border bg-card p-5 shadow-sm">
      <div className="mb-4 flex flex-wrap items-start justify-between gap-3">
        <div className="min-w-0"><h2 className="font-display text-lg font-semibold">{title}</h2>{desc && <p className="text-sm text-muted-foreground">{desc}</p>}</div>
        {action}
      </div>
      {children}
    </section>
  );
}
