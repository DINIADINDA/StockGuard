import { createContext, useCallback, useContext, useEffect, useMemo, useState, type ReactNode } from "react";
import { toast } from "sonner";
import { connectPhantom, getPhantomProvider, isValidWalletAddress, signPhantomMessage, type PhantomProvider } from "@/lib/phantom";

export type Role = "admin" | "karyawan" | "publik";
export type Item = { id: string; name: string; category: string; sku: string; stock: number; minStock: number; unit: string };
export type ReqStatus = "Pending" | "Approved" | "Rejected";
export type StockRequest = {
  id: string; itemId: string; type: "Masuk" | "Keluar"; qty: number; note: string;
  requester: string; requesterWallet: string; requesterSig: string; createdAt: string; previousHash?: string;
  status: ReqStatus; decidedAt?: string; rejectReason?: string; blockHash?: string;
  decisionWalletAddress?: string; decisionSignature?: string; decisionPreviousHash?: string;
};
export type WalletRole = "admin" | "karyawan";
export type WalletAddresses = Record<WalletRole, string>;
export type Block = {
  index: number; timestamp: string; itemId: string; itemName: string; type: "Masuk" | "Keluar" | "Genesis";
  qty: number; stockAfter: number; requester: string; requestedAt: string; signer: string; walletAddress: string;
  role: WalletRole | "system"; requesterRole: WalletRole | "system"; requesterWalletAddress: string;
  requesterSignature: string; signature: string; hash: string; previousHash: string; requestId: string;
};
export type DemoState = { items: Item[]; requests: StockRequest[]; blocks: Block[] };

export const WALLETS = {
  admin: "9WzDXwBbmkg8ZTbNMqUxvQRAyrZzDsGYdLVL9zYtAWWM",
  karyawan: "4Nd1mBQtrMJVYVfKf2PJy9NZUZdTAsp7D4xWLs4gDB4T",
};
const WALLET_SETTINGS_KEY = "stokguard:wallet-role-settings:v1";
const ENV_WALLETS: Partial<WalletAddresses> = {
  ...(import.meta.env.VITE_ADMIN_WALLET?.trim() ? { admin: import.meta.env.VITE_ADMIN_WALLET.trim() } : {}),
  ...(import.meta.env.VITE_KARYAWAN_WALLET?.trim() ? { karyawan: import.meta.env.VITE_KARYAWAN_WALLET.trim() } : {}),
};
const ENV_WALLET_OVERRIDES: Record<WalletRole, boolean> = {
  admin: Boolean(ENV_WALLETS.admin),
  karyawan: Boolean(ENV_WALLETS.karyawan),
};
export const EMPLOYEE_NAME = "Rina Pratama (Staf Gudang)";
export const ADMIN_NAME = "Budi Santoso (Manajer Gudang)";
export const short = (a: string) => (a.length > 10 ? `${a.slice(0, 4)}...${a.slice(-4)}` : a);

// Deterministic 64-hex for seed data (no randomness at module scope).
function seedHash(s: string): string {
  let out = "";
  for (let k = 0; k < 8; k++) {
    let h = 0x811c9dc5 ^ (k * 0x9e3779b1);
    for (let i = 0; i < s.length; i++) { h ^= s.charCodeAt(i); h = Math.imul(h, 0x01000193) >>> 0; }
    out += (h >>> 0).toString(16).padStart(8, "0");
  }
  return out;
}
export async function sha256(s: string): Promise<string> {
  const buf = await crypto.subtle.digest("SHA-256", new TextEncoder().encode(s));
  return [...new Uint8Array(buf)].map((b) => b.toString(16).padStart(2, "0")).join("");
}
export function makeSeed(): DemoState {
  const items: Item[] = [
    { id: "i1", name: "Scanner Barcode Handheld", category: "Elektronik", sku: "ELK-SCN-01", stock: 42, minStock: 15, unit: "unit" },
    { id: "i2", name: "Pallet Plastik Industri", category: "Peralatan", sku: "PRL-PLT-02", stock: 120, minStock: 40, unit: "pcs" },
    { id: "i3", name: "Sensor Suhu IoT", category: "Elektronik", sku: "ELK-SNS-03", stock: 9, minStock: 20, unit: "unit" },
    { id: "i4", name: "Karton Kemasan Tebal", category: "Kemasan", sku: "KMS-KRT-04", stock: 860, minStock: 300, unit: "pcs" },
    { id: "i5", name: "Stretch Film Wrap", category: "Kemasan", sku: "KMS-STR-05", stock: 64, minStock: 30, unit: "roll" },
    { id: "i6", name: "Label Printer Thermal", category: "Elektronik", sku: "ELK-LBL-06", stock: 11, minStock: 8, unit: "unit" },
  ];
  const d = (day: number, h: number) => new Date(Date.UTC(2026, 10, day, h - 7, 15)).toISOString();
  const raw: Omit<Block, "hash" | "previousHash">[] = [
    { index: 0, timestamp: d(20, 8), itemId: "-", itemName: "Genesis Block", type: "Genesis", qty: 0, stockAfter: 0, requester: "Sistem", requestedAt: d(20, 8), signer: "Sistem", walletAddress: "", role: "system", requesterRole: "system", requesterWalletAddress: "", requesterSignature: "", signature: "", requestId: "genesis" },
    { index: 1, timestamp: d(22, 10), itemId: "i4", itemName: "Karton Kemasan Tebal", type: "Masuk", qty: 300, stockAfter: 860, requester: EMPLOYEE_NAME, requestedAt: d(22, 9), signer: ADMIN_NAME, walletAddress: WALLETS.admin, role: "admin", requesterRole: "karyawan", requesterWalletAddress: WALLETS.karyawan, requesterSignature: "", signature: "", requestId: "r1" },
    { index: 2, timestamp: d(25, 14), itemId: "i1", itemName: "Scanner Barcode Handheld", type: "Keluar", qty: 8, stockAfter: 42, requester: EMPLOYEE_NAME, requestedAt: d(25, 13), signer: ADMIN_NAME, walletAddress: WALLETS.admin, role: "admin", requesterRole: "karyawan", requesterWalletAddress: WALLETS.karyawan, requesterSignature: "", signature: "", requestId: "r2" },
    { index: 3, timestamp: d(28, 11), itemId: "i2", itemName: "Pallet Plastik Industri", type: "Masuk", qty: 40, stockAfter: 120, requester: EMPLOYEE_NAME, requestedAt: d(28, 10), signer: ADMIN_NAME, walletAddress: WALLETS.admin, role: "admin", requesterRole: "karyawan", requesterWalletAddress: WALLETS.karyawan, requesterSignature: "", signature: "", requestId: "r3" },
  ];
  const blocks: Block[] = [];
  let prev = "0".repeat(64);
  for (const b of raw) {
    const hash = seedHash(JSON.stringify(b) + prev);
    blocks.push({ ...b, previousHash: prev, hash });
    prev = hash;
  }
  const requests: StockRequest[] = [
    { id: "r1", itemId: "i4", type: "Masuk", qty: 300, note: "Kiriman supplier PT Kemas Jaya", requester: EMPLOYEE_NAME, requesterWallet: WALLETS.karyawan, requesterSig: "", createdAt: d(22, 9), status: "Approved", decidedAt: d(22, 10), blockHash: blocks[1]!.hash },
    { id: "r2", itemId: "i1", type: "Keluar", qty: 8, note: "Distribusi ke cabang Surabaya", requester: EMPLOYEE_NAME, requesterWallet: WALLETS.karyawan, requesterSig: "", createdAt: d(25, 13), status: "Approved", decidedAt: d(25, 14), blockHash: blocks[2]!.hash },
    { id: "r3", itemId: "i2", type: "Masuk", qty: 40, note: "Restock pallet zona B", requester: EMPLOYEE_NAME, requesterWallet: WALLETS.karyawan, requesterSig: "", createdAt: d(28, 10), status: "Approved", decidedAt: d(28, 11), blockHash: blocks[3]!.hash },
    { id: "r4", itemId: "i5", type: "Masuk", qty: 20, note: "Retur salah kirim", requester: EMPLOYEE_NAME, requesterWallet: WALLETS.karyawan, requesterSig: "", createdAt: d(29, 15), status: "Rejected", decidedAt: d(29, 16), rejectReason: "Dokumen retur belum lengkap" },
    { id: "r5", itemId: "i1", type: "Keluar", qty: 30, note: "Permintaan mendadak", requester: EMPLOYEE_NAME, requesterWallet: WALLETS.karyawan, requesterSig: "", createdAt: d(30, 23), status: "Pending" },
    { id: "r6", itemId: "i3", type: "Masuk", qty: 25, note: "Pengadaan Q4", requester: EMPLOYEE_NAME, requesterWallet: WALLETS.karyawan, requesterSig: "", createdAt: d(30, 10), status: "Pending" },
  ];
  return { items, requests, blocks };
}

export type Wallet = { address: string } | null;

type Ctx = DemoState & {
  ready: boolean; role: Role | null; setRole: (r: Role | null) => void;
  theme: "light" | "dark"; toggleTheme: () => void;
  walletAddresses: WalletAddresses; localWalletAddresses: WalletAddresses;
  walletEnvOverrides: Record<WalletRole, boolean>;
  setWalletAddresses: (addresses: WalletAddresses) => boolean;
  wallet: Wallet; connectWallet: () => Promise<boolean>; disconnectWallet: () => void;
  signMessage: (msg: string, role: WalletRole, requesterWallet?: string) => Promise<string | null>;
  submitRequest: (r: { itemId: string; type: "Masuk" | "Keluar"; qty: number; note: string }) => Promise<boolean>;
  approve: (id: string) => Promise<Block | null>;
  reject: (id: string, reason: string) => Promise<boolean>;
  resetDemo: () => void;
};
const StoreCtx = createContext<Ctx | null>(null);
const KEY = "stokguard:data:v1";

function readLocalWalletAddresses(): WalletAddresses {
  const raw = localStorage.getItem(WALLET_SETTINGS_KEY);
  if (!raw) return WALLETS;
  try {
    const value = JSON.parse(raw) as Partial<WalletAddresses>;
    return {
      admin: typeof value.admin === "string" && isValidWalletAddress(value.admin) ? value.admin : WALLETS.admin,
      karyawan: typeof value.karyawan === "string" && isValidWalletAddress(value.karyawan) ? value.karyawan : WALLETS.karyawan,
    };
  } catch {
    return WALLETS;
  }
}

function normalizeState(value: unknown): DemoState {
  const state = value as Partial<DemoState> | null;
  if (!state || !Array.isArray(state.items) || !Array.isArray(state.requests) || !Array.isArray(state.blocks)) return makeSeed();
  const requests = state.requests.map((request) => {
    const seededSignature = /^r[1-6]$/.test(request.id) ? seedHash(`rs${request.id.slice(1)}`) : "";
    return { ...request, requesterSig: request.requesterSig === seededSignature ? "" : request.requesterSig };
  });
  const blocks = state.blocks.map((block) => {
    const legacy = block as Block & { wallet?: string; signatureHash?: string };
    const current = { ...legacy };
    delete current.wallet;
    delete current.signatureHash;
    const request = requests.find((entry) => entry.id === current.requestId);
    return {
      ...current,
      role: current.role ?? (current.type === "Genesis" ? "system" : "admin"),
      requesterRole: current.requesterRole ?? (current.type === "Genesis" ? "system" : "karyawan"),
      requesterWalletAddress: current.requesterWalletAddress ?? request?.requesterWallet ?? "",
      requesterSignature: current.requesterSignature ?? request?.requesterSig ?? "",
      walletAddress: current.walletAddress ?? legacy.wallet ?? "",
      signature: current.signature ?? "",
    };
  });
  return { items: state.items, requests, blocks };
}

export function StoreProvider({ children }: { children: ReactNode }) {
  const [data, setData] = useState<DemoState>({ items: [], requests: [], blocks: [] });
  const [ready, setReady] = useState(false);
  const [role, setRoleS] = useState<Role | null>(null);
  const [theme, setTheme] = useState<"light" | "dark">("dark");
  const [wallet, setWallet] = useState<Wallet>(null);
  const [provider, setProvider] = useState<PhantomProvider | null>(null);
  const [localWalletAddresses, setLocalWalletAddresses] = useState<WalletAddresses>(WALLETS);
  const walletAddresses = useMemo<WalletAddresses>(() => ({
    admin: ENV_WALLETS.admin ?? localWalletAddresses.admin,
    karyawan: ENV_WALLETS.karyawan ?? localWalletAddresses.karyawan,
  }), [localWalletAddresses]);

  useEffect(() => {
    try {
      const raw = localStorage.getItem(KEY);
      setData(raw ? normalizeState(JSON.parse(raw)) : makeSeed());
    } catch { setData(makeSeed()); }
    setRoleS((localStorage.getItem("stokguard:role") as Role | null) ?? null);
    setTheme(localStorage.getItem("stokguard:theme") === "light" ? "light" : "dark");
    setLocalWalletAddresses(readLocalWalletAddresses());
    localStorage.removeItem("stokguard:wallet");
    setReady(true);
  }, []);
  useEffect(() => { if (ready) localStorage.setItem(KEY, JSON.stringify(data)); }, [data, ready]);
  useEffect(() => {
    document.documentElement.classList.toggle("dark", theme === "dark");
    if (ready) localStorage.setItem("stokguard:theme", theme);
  }, [theme, ready]);
  useEffect(() => {
    if (!provider) return;
    const handleDisconnect = () => setWallet(null);
    const handleAccountChanged = (publicKey?: { toBase58: () => string } | null) => {
      setWallet(publicKey ? { address: publicKey.toBase58() } : null);
    };
    provider.on("disconnect", handleDisconnect);
    provider.on("accountChanged", handleAccountChanged);
    return () => {
      if (provider.off) {
        provider.off("disconnect", handleDisconnect);
        provider.off("accountChanged", handleAccountChanged);
      } else if (provider.removeListener) {
        provider.removeListener("disconnect", handleDisconnect);
        provider.removeListener("accountChanged", handleAccountChanged);
      }
    };
  }, [provider]);

  const setRole = useCallback((r: Role | null) => {
    setRoleS(r);
    if (r) localStorage.setItem("stokguard:role", r); else localStorage.removeItem("stokguard:role");
  }, []);

  const setWalletAddresses = useCallback((addresses: WalletAddresses) => {
    if (!isValidWalletAddress(addresses.admin) || !isValidWalletAddress(addresses.karyawan) || addresses.admin === addresses.karyawan) {
      toast.error("Konfigurasi wallet tidak valid", { description: "Gunakan dua alamat Solana base58 yang valid dan berbeda." });
      return false;
    }
    try {
      localStorage.setItem(WALLET_SETTINGS_KEY, JSON.stringify(addresses));
    } catch (error) {
      toast.error("Konfigurasi wallet gagal disimpan", {
        description: error instanceof Error ? error.message : "localStorage tidak dapat diakses.",
      });
      return false;
    }
    setLocalWalletAddresses(addresses);
    return true;
  }, []);

  const connectWallet = useCallback(async () => {
    const phantom = getPhantomProvider();
    if (!phantom) {
      toast.error("Ekstensi Phantom tidak ditemukan", {
        description: "Instal Phantom Wallet dari https://phantom.app/download lalu muat ulang halaman.",
        duration: 8000,
      });
      return false;
    }
    try {
      const address = await connectPhantom(phantom);
      setProvider(phantom);
      setWallet({ address });
      toast.success("Phantom Wallet terhubung");
      return true;
    } catch (error) {
      toast.error("Tidak dapat menghubungkan Phantom Wallet", {
        description: error instanceof Error ? error.message : "Permintaan koneksi gagal.",
      });
      return false;
    }
  }, []);
  const disconnectWallet = useCallback(() => {
    setWallet(null);
    const phantom = provider ?? getPhantomProvider();
    if (phantom) void phantom.disconnect().catch((error: unknown) => {
      toast.error("Gagal memutus koneksi Phantom", {
        description: error instanceof Error ? error.message : "Permintaan disconnect gagal.",
      });
    });
  }, [provider]);

  const signMessage = useCallback(async (msg: string, expectedRole: WalletRole, requesterWallet?: string) => {
    if (!wallet || !provider) {
      toast.warning("Hubungkan Phantom Wallet terlebih dahulu", { description: "Tanda tangan diperlukan untuk aksi ini." });
      return null;
    }
    try {
      const activeAddress = provider.publicKey?.toBase58();
      if (activeAddress !== wallet.address) {
        setWallet(activeAddress ? { address: activeAddress } : null);
        throw new Error("Akun Phantom berubah. Periksa wallet yang aktif lalu ulangi aksi.");
      }
      if (!isValidWalletAddress(walletAddresses.admin) || !isValidWalletAddress(walletAddresses.karyawan)) {
        throw new Error("Alamat wallet role tidak valid. Periksa Pengaturan Wallet Demo.");
      }
      if (walletAddresses.admin === walletAddresses.karyawan) {
        throw new Error("Wallet Admin dan Karyawan harus berbeda. Perbaiki Pengaturan Wallet Demo.");
      }
      if (activeAddress !== walletAddresses[expectedRole]) {
        throw new Error(`Wallet ini tidak diizinkan untuk role ${expectedRole === "admin" ? "Admin" : "Karyawan"}. Di Phantom, buka avatar/profil → Switch Account, pilih ${walletAddresses[expectedRole]}, lalu hubungkan kembali.`);
      }
      if (requesterWallet && activeAddress === requesterWallet) {
        throw new Error("Approve diblokir karena wallet Admin sama dengan wallet pengaju. Di Phantom, buka avatar/profil → Switch Account dan pilih akun Admin yang berbeda.");
      }
      const signature = await signPhantomMessage(provider, msg);
      const signedBy = provider.publicKey?.toBase58();
      if (signedBy !== activeAddress) {
        setWallet(signedBy ? { address: signedBy } : null);
        throw new Error("Akun Phantom berubah saat menandatangani. Silakan ulangi aksi.");
      }
      if (signedBy !== walletAddresses[expectedRole] || (requesterWallet && signedBy === requesterWallet)) {
        throw new Error("Akun Phantom aktif tidak sesuai role atau sama dengan pengaju. Gunakan Switch Account di Phantom lalu ulangi aksi.");
      }
      return signature;
    } catch (error) {
      toast.error("Tanda tangan Phantom gagal", {
        description: error instanceof Error ? error.message : "Permintaan tanda tangan ditolak.",
      });
      return null;
    }
  }, [wallet, provider, walletAddresses]);

  const submitRequest: Ctx["submitRequest"] = useCallback(async (r) => {
    const item = data.items.find((i) => i.id === r.itemId);
    if (!item) return false;
    if (r.type === "Keluar" && r.qty > item.stock) { toast.error("Jumlah keluar melebihi stok tersedia"); return false; }
    const createdAt = new Date().toISOString();
    const previousHash = data.blocks[data.blocks.length - 1]?.hash ?? "0".repeat(64);
    const payload = JSON.stringify({ action: "submit", role: "karyawan", walletAddress: wallet?.address, item: { id: item.id, name: item.name, sku: item.sku }, qty: r.qty, timestamp: createdAt, previousHash });
    const sig = await signMessage(payload, "karyawan");
    if (!sig || !wallet) return false;
    const req: StockRequest = { id: crypto.randomUUID(), ...r, requester: EMPLOYEE_NAME, requesterWallet: wallet.address, requesterSig: sig, createdAt, previousHash, status: "Pending" };
    setData((d) => ({ ...d, requests: [req, ...d.requests] }));
    toast.success("Pengajuan ditandatangani & dikirim ke Admin");
    return true;
  }, [data.items, data.blocks, signMessage, wallet]);

  const approve: Ctx["approve"] = useCallback(async (id) => {
    const req = data.requests.find((r) => r.id === id);
    const item = req && data.items.find((i) => i.id === req.itemId);
    if (!req || !item || req.status !== "Pending") return null;
    if (!req.requesterWallet || !req.requesterSig) {
      toast.error("Pengajuan demo lama tidak memiliki tanda tangan pengaju asli", {
        description: "Ajukan ulang dari halaman Karyawan dengan wallet Phantom yang diizinkan sebelum menyetujui.",
      });
      return null;
    }
    if (req.type === "Keluar" && req.qty > item.stock) { toast.error("Stok tidak mencukupi untuk disetujui"); return null; }
    const last = data.blocks[data.blocks.length - 1];
    const stockAfter = item.stock + (req.type === "Masuk" ? req.qty : -req.qty);
    const now = new Date().toISOString();
    const previousHash = last?.hash ?? "0".repeat(64);
    const payload = JSON.stringify({ action: "approve", role: "admin", walletAddress: wallet?.address, requesterRole: "karyawan", requesterWallet: req.requesterWallet, requesterSignature: req.requesterSig, item: { id: item.id, name: item.name, sku: item.sku }, qty: req.qty, timestamp: now, previousHash });
    const sig = await signMessage(payload, "admin", req.requesterWallet);
    if (!sig || !wallet) return null;
    const base = { index: (last?.index ?? -1) + 1, timestamp: now, itemId: item.id, itemName: item.name, type: req.type, qty: req.qty, stockAfter, requester: req.requester, requestedAt: req.createdAt, signer: ADMIN_NAME, role: "admin" as const, requesterRole: "karyawan" as const, walletAddress: wallet.address, requesterWalletAddress: req.requesterWallet, requesterSignature: req.requesterSig, requestId: req.id, previousHash, signature: sig };
    const hash = await sha256(JSON.stringify(base));
    const block: Block = { ...base, hash };
    setData((d) => ({
      items: d.items.map((i) => (i.id === item.id ? { ...i, stock: stockAfter } : i)),
      requests: d.requests.map((r) => (r.id === id ? { ...r, status: "Approved", decidedAt: now, blockHash: hash, decisionWalletAddress: wallet.address, decisionSignature: sig, decisionPreviousHash: previousHash } : r)),
      blocks: [...d.blocks, block],
    }));
    toast.success(`Blok #${block.index} tercatat di ledger`);
    return block;
  }, [data, signMessage, wallet]);

  const reject = useCallback(async (id: string, reason: string) => {
    const req = data.requests.find((r) => r.id === id);
    const item = req && data.items.find((i) => i.id === req.itemId);
    if (!req || !item || req.status !== "Pending") return false;
    const now = new Date().toISOString();
    const previousHash = data.blocks[data.blocks.length - 1]?.hash ?? "0".repeat(64);
    const payload = JSON.stringify({ action: "reject", role: "admin", walletAddress: wallet?.address, requesterRole: "karyawan", requesterWallet: req.requesterWallet, item: { id: item.id, name: item.name, sku: item.sku }, qty: req.qty, timestamp: now, previousHash, reason });
    const signature = await signMessage(payload, "admin", req.requesterWallet);
    if (!signature || !wallet) return false;
    setData((d) => ({ ...d, requests: d.requests.map((r) => (r.id === id ? {
      ...r,
      status: "Rejected",
      decidedAt: now,
      decisionWalletAddress: wallet.address,
      decisionSignature: signature,
      decisionPreviousHash: previousHash,
      ...(reason ? { rejectReason: reason } : {}),
    } : r)) }));
    toast("Pengajuan ditolak");
    return true;
  }, [data, signMessage, wallet]);

  const resetDemo = useCallback(() => { setData(makeSeed()); toast.success("Data demo dikembalikan"); }, []);

  const value = useMemo<Ctx>(() => ({ ...data, ready, role, setRole, theme, toggleTheme: () => setTheme((t) => (t === "dark" ? "light" : "dark")), walletAddresses, localWalletAddresses, walletEnvOverrides: ENV_WALLET_OVERRIDES, setWalletAddresses, wallet, connectWallet, disconnectWallet, signMessage, submitRequest, approve, reject, resetDemo }),
    [data, ready, role, setRole, theme, walletAddresses, localWalletAddresses, setWalletAddresses, wallet, connectWallet, disconnectWallet, signMessage, submitRequest, approve, reject, resetDemo]);
  return <StoreCtx.Provider value={value}>{children}</StoreCtx.Provider>;
}
export function useStore() {
  const c = useContext(StoreCtx);
  if (!c) throw new Error("useStore outside provider");
  return c;
}

export function fmtDate(iso: string) {
  return new Date(iso).toLocaleString("id-ID", { dateStyle: "medium", timeStyle: "short" });
}

/** Rule-based anomaly findings computed from current state. */
export function detectAnomalies(s: DemoState): { level: "tinggi" | "sedang" | "info"; text: string }[] {
  const out: { level: "tinggi" | "sedang" | "info"; text: string }[] = [];
  for (const r of s.requests) {
    const it = s.items.find((i) => i.id === r.itemId);
    if (!it) continue;
    const h = new Date(r.createdAt).getHours();
    if ((h < 7 || h >= 19) && r.type === "Keluar")
      out.push({ level: "tinggi", text: `Peringatan: Pengajuan pengurangan stok ${it.category} (${it.name}) sebanyak ${r.qty} ${it.unit} di luar jam operasional gudang (${String(h).padStart(2, "0")}:00).` });
    if (r.status === "Pending" && r.type === "Keluar" && r.qty >= it.stock * 0.5)
      out.push({ level: "sedang", text: `Pengajuan keluar ${r.qty} ${it.unit} ${it.name} menguras ≥50% stok tersedia (${it.stock}).` });
  }
  for (const it of s.items) if (it.stock < it.minStock) out.push({ level: "sedang", text: `Stok ${it.name} (${it.stock}) di bawah batas minimum ${it.minStock}.` });
  for (let i = 1; i < s.blocks.length; i++) {
    if (s.blocks[i]!.previousHash !== s.blocks[i - 1]!.hash) out.push({ level: "tinggi", text: `Rantai ledger terputus di blok #${s.blocks[i]!.index}!` });
  }
  if (!out.length) out.push({ level: "info", text: "Tidak ada pola janggal terdeteksi pada data saat ini." });
  return out;
}

/** Plain-text knowledge chunks for RAG retrieval. */
export function buildDocs(s: DemoState): string[] {
  const docs = [
    "StokGuard adalah sistem inventaris anti-manipulasi: Karyawan mengajukan barang masuk/keluar dengan tanda tangan wallet, Admin menyetujui, setiap persetujuan membuat blok baru di ledger dengan hash SHA-256 dan previousHash yang menunjuk blok sebelumnya. Auditor dapat memverifikasi hash di halaman Verifikasi Publik.",
    "Wallet: aplikasi memakai Phantom Wallet asli di jaringan Solana Devnet. Tanpa ekstensi Phantom, koneksi dan penandatanganan tidak dapat dilakukan. Aplikasi tidak pernah meminta private key atau seed phrase.",
  ];
  for (const i of s.items) docs.push(`Barang ${i.name} (SKU ${i.sku}, kategori ${i.category}): stok ${i.stock} ${i.unit}, minimum ${i.minStock}, status ${i.stock < i.minStock ? "stok rendah" : "aman"}.`);
  for (const r of s.requests) {
    const it = s.items.find((i) => i.id === r.itemId);
    docs.push(`Pengajuan ${r.type} ${r.qty} ${it?.name ?? r.itemId} oleh ${r.requester} pada ${r.createdAt}, status ${r.status}${r.rejectReason ? `, alasan tolak: ${r.rejectReason}` : ""}${r.blockHash ? `, hash ${r.blockHash}` : ""}. Catatan: ${r.note || "-"}.`);
  }
  for (const b of s.blocks) docs.push(`Blok ledger #${b.index} ${b.timestamp}: ${b.itemName} ${b.type} ${b.qty}, stok setelah ${b.stockAfter}, pengaju ${b.requester} (${b.requesterRole}) wallet ${b.requesterWalletAddress} signature ${b.requesterSignature}, signer ${b.signer} (${b.role}) wallet ${b.walletAddress} signature ${b.signature}, hash ${b.hash}, previousHash ${b.previousHash}.`);
  return docs;
}
