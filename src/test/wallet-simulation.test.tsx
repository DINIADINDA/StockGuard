import { act, cleanup, render, waitFor } from "@testing-library/react";
import { webcrypto } from "node:crypto";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { StoreProvider, useStore, WALLETS, makeSeed } from "@/lib/store";
import { WalletButton } from "@/components/WalletButton";

vi.mock("sonner", () => ({ toast: Object.assign(vi.fn(), { success: vi.fn(), error: vi.fn(), warning: vi.fn() }) }));
let current: ReturnType<typeof useStore> | undefined;
function Probe() { current = useStore(); return null; }
function installPhantom(address = "RealPhantomPublicKey111111111111111111111111") {
  const publicKey = { toBase58: () => address };
  const provider = {
    isPhantom: true,
    publicKey,
    connect: vi.fn(async () => ({ publicKey })),
    disconnect: vi.fn(async () => {}),
    signMessage: vi.fn(async (_message: Uint8Array) => ({ signature: new Uint8Array([0x12, 0xab]) })),
    on: vi.fn(),
    off: vi.fn(),
  };
  Object.defineProperty(window, "phantom", { configurable: true, value: { solana: provider } });
  return provider;
}
function switchPhantomAccount(phantom: ReturnType<typeof installPhantom>, address: string) {
  const publicKey = { toBase58: () => address };
  phantom.publicKey = publicKey;
  const accountChanged = phantom.on.mock.calls.find(([event]) => event === "accountChanged")?.[1] as ((key: typeof publicKey) => void) | undefined;
  act(() => accountChanged?.(publicKey));
}
async function mount() {
  const view = render(<StoreProvider><Probe /></StoreProvider>);
  await waitFor(() => expect(current?.ready).toBe(true));
  return view;
}
beforeEach(() => { localStorage.clear(); vi.stubGlobal("crypto", webcrypto); });
afterEach(() => {
  cleanup();
  current = undefined;
  localStorage.clear();
  delete window.phantom;
  delete window.solana;
  vi.unstubAllGlobals();
});

describe("Phantom wallet integration", () => {
  it("keeps the connect button enabled and explains when Phantom is missing", async () => {
    const view = render(<StoreProvider><WalletButton role="karyawan" /></StoreProvider>);
    const button = view.getByRole("button", { name: "Connect Phantom Wallet" });

    expect(button).toBeEnabled();
    await act(async () => { button.click(); });

    expect(view.getByRole("alert")).toHaveTextContent("Ekstensi Phantom belum terpasang");
    expect(view.getByRole("link", { name: "Instal Phantom Wallet" })).toHaveAttribute("href", "https://phantom.app/download");
  });

  it("connects the button to the injected Phantom provider", async () => {
    const phantom = installPhantom();
    const view = render(<StoreProvider><WalletButton role="karyawan" /></StoreProvider>);

    await act(async () => { view.getByRole("button", { name: "Connect Phantom Wallet" }).click(); });

    expect(phantom.connect).toHaveBeenCalledOnce();
    expect(view.getByText("Phantom · devnet")).toBeInTheDocument();
  });

  it("shows Switch Account guidance when the connected wallet is not allowed for the role", async () => {
    installPhantom(WALLETS.admin);
    const view = render(<StoreProvider><WalletButton role="karyawan" /></StoreProvider>);

    await act(async () => { view.getByRole("button", { name: "Connect Phantom Wallet" }).click(); });

    expect(view.getByRole("alert")).toHaveTextContent("Switch Account");
    expect(view.getByRole("alert")).toHaveTextContent(WALLETS.karyawan.slice(0, 4));
  });

  it("shows an inline unlock hint when Phantom rejects the connection", async () => {
    const phantom = installPhantom();
    phantom.connect.mockRejectedValueOnce(new Error("Wallet is locked"));
    const view = render(<StoreProvider><WalletButton role="karyawan" /></StoreProvider>);

    await act(async () => { view.getByRole("button", { name: "Connect Phantom Wallet" }).click(); });

    expect(view.getByRole("alert")).toHaveTextContent("Buka dan unlock ekstensi Phantom");
    expect(view.getByRole("button", { name: "Connect Phantom Wallet" })).toBeEnabled();
  });

  it("does not create a wallet when the Phantom extension is missing", async () => {
    await mount();
    await act(async () => { expect(await current?.connectWallet()).toBe(false); });
    expect(current?.wallet).toBeNull();
  });

  it("blocks employee actions when the active Phantom account belongs to another role", async () => {
    const phantom = installPhantom(WALLETS.admin);
    await mount();
    await act(async () => { await current?.connectWallet(); });

    await act(async () => {
      expect(await current?.submitRequest({ itemId: "i1", type: "Masuk", qty: 1, note: "wrong role" })).toBe(false);
    });

    expect(phantom.signMessage).not.toHaveBeenCalled();
    expect(current?.requests.some((request) => request.note === "wrong role")).toBe(false);
  });

  it("persists local role wallet configuration", async () => {
    await mount();
    await act(async () => {
      current?.setWalletAddresses({ admin: WALLETS.admin, karyawan: WALLETS.karyawan });
    });

    expect(JSON.parse(localStorage.getItem("stokguard:wallet-role-settings:v1") ?? "{}")).toEqual({
      admin: WALLETS.admin,
      karyawan: WALLETS.karyawan,
    });
  });

  it("blocks approval when the Admin account is also the requester's wallet", async () => {
    const seed = makeSeed();
    const request = seed.requests.find((entry) => entry.id === "r6");
    if (!request) throw new Error("Missing seeded request");
    request.requesterWallet = WALLETS.admin;
    request.requesterSig = "abcd";
    localStorage.setItem("stokguard:data:v1", JSON.stringify(seed));
    const phantom = installPhantom(WALLETS.admin);
    await mount();
    await act(async () => { await current?.connectWallet(); });

    await act(async () => { expect(await current?.approve("r6")).toBeNull(); });

    expect(phantom.signMessage).not.toHaveBeenCalled();
    expect(current?.requests.find((entry) => entry.id === "r6")?.status).toBe("Pending");
  });

  it("uses the injected Phantom provider and public key", async () => {
    const phantom = installPhantom();
    await mount();
    await act(async () => { expect(await current?.connectWallet()).toBe(true); });
    expect(phantom.connect).toHaveBeenCalledOnce();
    expect(current?.wallet).toEqual({ address: "RealPhantomPublicKey111111111111111111111111" });
    expect(localStorage.getItem("stokguard:wallet")).toBeNull();
  });

  it("does not restore a saved simulated wallet without an active provider connection", async () => {
    localStorage.setItem("stokguard:wallet", JSON.stringify({ address: "fake-address", mode: "simulasi" }));
    await mount();
    expect(current?.wallet).toBeNull();
    expect(localStorage.getItem("stokguard:wallet")).toBeNull();
  });

  it("signs structured submit and approval payloads and stores signature and chain data", async () => {
    const phantom = installPhantom(WALLETS.karyawan);
    await mount();
    await act(async () => { await current?.connectWallet(); });
    const previousHash = current?.blocks.at(-1)?.hash;
    await act(async () => {
      expect(await current?.submitRequest({ itemId: "i1", type: "Masuk", qty: 3, note: "Wallet test" })).toBe(true);
    });
    const request = current?.requests.find((r) => r.note === "Wallet test");
    if (!request) throw new Error("Missing newly signed request");
    expect(request.requesterWallet).toBe(WALLETS.karyawan);
    expect(request.previousHash).toBe(previousHash);
    const submitPayload = JSON.parse(new TextDecoder().decode(phantom.signMessage.mock.calls[0]![0]));
    expect(submitPayload).toMatchObject({ action: "submit", item: { id: "i1" }, qty: 3, previousHash });

    switchPhantomAccount(phantom, WALLETS.admin);
    await act(async () => { await current?.approve(request.id); });
    const block = current?.blocks.at(-1);
    expect(block?.walletAddress).toBe(WALLETS.admin);
    expect(block?.role).toBe("admin");
    expect(block?.requesterRole).toBe("karyawan");
    expect(block?.requesterWalletAddress).toBe(WALLETS.karyawan);
    expect(block?.requesterSignature).toBe("12ab");
    expect(block?.signature).toBe("12ab");
    expect(block?.previousHash).toBe(previousHash);
    expect(block?.hash).toMatch(/^[0-9a-f]{64}$/);
    const approvalPayload = JSON.parse(new TextDecoder().decode(phantom.signMessage.mock.calls[1]![0]));
    expect(approvalPayload).toMatchObject({ action: "approve", item: { id: "i1" }, qty: 3, previousHash });
  });

  it("requires a real signature for rejection and listens to account and disconnect events", async () => {
    const phantom = installPhantom(WALLETS.admin);
    await mount();
    await act(async () => { await current?.connectWallet(); });
    await act(async () => { expect(await current?.reject("r6", "Test reason")).toBe(true); });
    const rejected = current?.requests.find((r) => r.id === "r6");
    expect(rejected?.status).toBe("Rejected");
    expect(rejected?.decisionSignature).toBe("12ab");
    expect(rejected?.decisionWalletAddress).toBe(WALLETS.admin);
    expect(JSON.parse(new TextDecoder().decode(phantom.signMessage.mock.calls[0]![0]))).toMatchObject({
      action: "reject",
      qty: 25,
      reason: "Test reason",
      previousHash: current?.blocks.at(-1)?.hash,
    });

    const accountChanged = phantom.on.mock.calls.find(([event]) => event === "accountChanged")?.[1] as ((key: { toBase58: () => string }) => void) | undefined;
    const disconnected = phantom.on.mock.calls.find(([event]) => event === "disconnect")?.[1] as (() => void) | undefined;
    expect(accountChanged).toBeDefined();
    act(() => accountChanged?.({ toBase58: () => "ChangedAccount111111111111111111111111111" }));
    expect(current?.wallet?.address).toBe("ChangedAccount111111111111111111111111111");
    act(() => disconnected?.());
    expect(current?.wallet).toBeNull();
  });

  it("uses window.solana only when it identifies itself as Phantom", async () => {
    const phantom = installPhantom("FallbackPublicKey111111111111111111111111");
    delete window.phantom;
    Object.defineProperty(window, "solana", { configurable: true, value: phantom });
    await mount();
    await act(async () => { expect(await current?.connectWallet()).toBe(true); });
    expect(current?.wallet?.address).toBe("FallbackPublicKey111111111111111111111111");
  });
});
