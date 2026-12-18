import type { Item, ReqStatus } from "@/lib/store";
export function StatusBadge({ status }: { status: ReqStatus }) {
  const c = status === "Approved" ? "bg-success/15 text-success" : status === "Rejected" ? "bg-destructive/15 text-destructive" : "bg-warning/15 text-warning";
  return <span className={`rounded-full px-2 py-0.5 text-xs font-medium ${c}`}>{status}</span>;
}
export function StockBadge({ item }: { item: Item }) {
  const low = item.stock < item.minStock;
  return <span className={`shrink-0 rounded-full px-2 py-0.5 text-xs font-medium ${low ? "bg-destructive/15 text-destructive" : "bg-success/15 text-success"}`}>{low ? "Stok rendah" : "Aman"}</span>;
}
