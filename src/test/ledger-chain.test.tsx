import { act, cleanup, render, waitFor } from "@testing-library/react";
import { webcrypto } from "node:crypto";
import { afterEach, describe, expect, it, vi } from "vitest";
import { StoreProvider, useStore, WALLETS } from "@/lib/store";

vi.mock("sonner", () => ({ toast: Object.assign(vi.fn(), { success: vi.fn(), error: vi.fn(), warning: vi.fn() }) }));

afterEach(() => { cleanup(); localStorage.clear(); vi.unstubAllGlobals(); });

describe("Ledger chain remains unchanged by presentation updates", () => {
  it("links an approved block to the previous hash and preserves it after reloading", async () => {
    vi.stubGlobal("crypto", webcrypto);
    localStorage.clear();
    const employeeKey = { toBase58: () => WALLETS.karyawan };
    const adminKey = { toBase58: () => WALLETS.admin };
    let accountChanged: ((publicKey?: { toBase58: () => string } | null) => void) | undefined;
    const provider = {
      isPhantom: true,
      publicKey: employeeKey,
      connect: vi.fn(async () => ({ publicKey: employeeKey })),
      disconnect: vi.fn(async () => {}),
      signMessage: vi.fn(async () => ({ signature: new Uint8Array([1, 2, 3]) })),
      on: vi.fn((event: "disconnect" | "accountChanged", callback: (publicKey?: { toBase58: () => string } | null) => void) => {
        if (event === "accountChanged") accountChanged = callback;
      }),
      off: vi.fn(),
    };
    Object.defineProperty(window, "phantom", {
      configurable: true,
      value: { solana: provider },
    });
    let current: ReturnType<typeof useStore> | undefined;
    function Probe() { current = useStore(); return null; }
    const view = render(<StoreProvider><Probe /></StoreProvider>);
    await waitFor(() => expect(current?.ready).toBe(true));
    const previous = current?.blocks.at(-1);
    expect(previous?.index).toBe(3);
    await act(async () => { await current?.connectWallet(); });
    await act(async () => {
      expect(await current?.submitRequest({ itemId: "i3", type: "Masuk", qty: 25, note: "Ledger test" })).toBe(true);
    });
    const requestId = current?.requests.find((request) => request.note === "Ledger test")?.id ?? "";
    provider.publicKey = adminKey;
    act(() => accountChanged?.(adminKey));
    await act(async () => { await current?.approve(requestId); });
    const newest = current?.blocks.at(-1);
    expect(newest?.index).toBe(4);
    expect(newest?.previousHash).toBe(previous?.hash);
    expect(newest?.hash).toMatch(/^[0-9a-f]{64}$/);
    expect(newest?.walletAddress).toBe(WALLETS.admin);
    expect(newest?.requesterWalletAddress).toBe(WALLETS.karyawan);
    expect(newest?.role).toBe("admin");
    expect(newest?.requesterRole).toBe("karyawan");
    expect(newest?.requesterSignature).toBe("010203");
    expect(newest?.signature).toBe("010203");
    expect(current?.items.find((item) => item.id === "i3")?.stock).toBe(34);
    expect(current?.requests.find((request) => request.note === "Ledger test")?.status).toBe("Approved");
    const raw = localStorage.getItem("stokguard:data:v1");
    expect(raw).not.toBeNull();
    if (!raw || !newest) throw new Error("Approved block was not persisted");
    expect(JSON.parse(raw).blocks.at(-1)).toEqual(newest);
    view.unmount();
    render(<StoreProvider><Probe /></StoreProvider>);
    await waitFor(() => expect(current?.blocks.at(-1)).toEqual(newest));
    delete window.phantom;
  });
});