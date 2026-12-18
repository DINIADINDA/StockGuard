import { useEffect, useState } from "react";
import { Wallet as WalletIcon, LogOut } from "lucide-react";
import { Button } from "@/components/ui/button";
import { short, useStore, type Role } from "@/lib/store";
import { getPhantomProvider, PHANTOM_INSTALL_URL, SOLANA_NETWORK } from "@/lib/phantom";

export function WalletButton({ full, role }: { full?: boolean; role?: Role }) {
  const { wallet, walletAddresses, connectWallet, disconnectWallet } = useStore();
  const [missing, setMissing] = useState(false);
  const [connectionError, setConnectionError] = useState(false);
  useEffect(() => {
    setMissing(!getPhantomProvider());
  }, []);
  if (!wallet)
    return (
      <div className="relative z-30 isolate space-y-2 pointer-events-auto">
        <Button
          type="button"
          onClick={async () => {
            setConnectionError(false);
            if (!getPhantomProvider()) {
              setMissing(true);
              await connectWallet();
              return;
            }
            setMissing(false);
            setConnectionError(!(await connectWallet()));
          }}
          className="relative pointer-events-auto max-w-full shrink-0 bg-[image:var(--gradient-primary)] text-primary-foreground shadow-[var(--shadow-glow)]"
        >
          <WalletIcon className="size-4" /> Connect Phantom Wallet
        </Button>
        {missing && (
          <p role="alert" className="max-w-56 text-xs text-destructive">
            Ekstensi Phantom belum terpasang.{" "}
            <a
              className="text-primary underline"
              href={PHANTOM_INSTALL_URL}
              target="_blank"
              rel="noreferrer"
            >
              Instal Phantom Wallet
            </a>
            , lalu muat ulang halaman.
          </p>
        )}
        {connectionError && (
          <p role="alert" className="max-w-56 text-xs text-destructive">
            Phantom belum dapat dihubungkan. Buka dan unlock ekstensi Phantom, lalu setujui
            permintaan koneksi dan coba lagi.
          </p>
        )}
      </div>
    );
  const expectedAddress = role && role !== "publik" ? walletAddresses[role] : null;
  const roleWarning = expectedAddress && wallet.address !== expectedAddress
    ? `Akun aktif tidak sesuai role ${role}. Di Phantom, buka avatar/profil → Switch Account, pilih ${short(expectedAddress)}, lalu coba lagi.`
    : walletAddresses.admin === walletAddresses.karyawan
      ? "Wallet Admin dan Karyawan dikonfigurasi sama. Perbarui alamatnya di Pengaturan Wallet Demo."
      : null;
  return (
    <div className="relative z-30 isolate space-y-2 pointer-events-auto">
      <div className="flex max-w-full flex-wrap items-center gap-2 rounded-lg border border-border bg-card px-2 py-1 text-sm">
        <span className="size-2 shrink-0 rounded-full bg-success" />
        <span className="min-w-0 break-all font-mono" title={wallet.address}>
          {full ? wallet.address : short(wallet.address)}
        </span>
        <span role="status" className="text-xs text-success">
          Phantom · {SOLANA_NETWORK}
        </span>
        <Button
          type="button"
          variant="ghost"
          size="icon"
          onClick={disconnectWallet}
          aria-label="Disconnect"
          title="Disconnect"
          className="shrink-0 text-muted-foreground hover:text-destructive pointer-events-auto"
        >
          <LogOut />
        </Button>
      </div>
      {roleWarning && <p role="alert" className="max-w-72 text-xs text-destructive">{roleWarning}</p>}
    </div>
  );
}
