export type PhantomPublicKey = { toBase58: () => string };

export type PhantomProvider = {
  isPhantom?: boolean;
  publicKey: PhantomPublicKey | null;
  connect: () => Promise<{ publicKey: PhantomPublicKey }>;
  disconnect: () => Promise<void>;
  signMessage?: (message: Uint8Array, encoding?: "utf8") => Promise<{ signature: Uint8Array }>;
  on: (event: "disconnect" | "accountChanged", callback: (publicKey?: PhantomPublicKey | null) => void) => void;
  off?: (event: "disconnect" | "accountChanged", callback: (publicKey?: PhantomPublicKey | null) => void) => void;
  removeListener?: (event: "disconnect" | "accountChanged", callback: (publicKey?: PhantomPublicKey | null) => void) => void;
};

declare global {
  interface Window {
    phantom?: { solana?: PhantomProvider };
    solana?: PhantomProvider;
  }
}

export const SOLANA_NETWORK = import.meta.env.VITE_SOLANA_NETWORK || "devnet";
export const SOLANA_RPC_URL = import.meta.env.VITE_SOLANA_RPC_URL || "https://api.devnet.solana.com";
export const PHANTOM_INSTALL_URL = "https://phantom.app/download";

export function isValidWalletAddress(address: string): boolean {
  return /^[1-9A-HJ-NP-Za-km-z]{32,44}$/.test(address);
}

export function getPhantomProvider(): PhantomProvider | null {
  if (typeof window === "undefined") return null;
  const provider = window.phantom?.solana;
  if (provider) return provider;
  return window.solana?.isPhantom ? window.solana : null;
}

export async function connectPhantom(provider: PhantomProvider): Promise<string> {
  const { publicKey } = await provider.connect();
  return publicKey.toBase58();
}

export async function signPhantomMessage(provider: PhantomProvider, message: string): Promise<string> {
  if (!provider.signMessage) throw new Error("Phantom tidak mendukung signMessage pada versi ekstensi ini.");
  const { signature } = await provider.signMessage(new TextEncoder().encode(message), "utf8");
  return [...signature].map((byte) => byte.toString(16).padStart(2, "0")).join("");
}
