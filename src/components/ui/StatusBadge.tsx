import React from "react";
import {
  Package,
  Truck,
  CircleCheck,
  CircleX,
  Clock,
  AlertTriangle,
} from "lucide-react";

export function StatusBadge({ status }: { status: string }) {
  switch (status) {
    case "Packing FIFO":
    case "Menipis":
    case "Menunggu Konfirmasi":
      return (
        <span className="inline-flex items-center gap-1.5 rounded-[8px] bg-[#fef3c7] px-3 py-1.5 text-xs font-bold text-[#92400e] whitespace-nowrap">
          {status === "Menunggu Konfirmasi" ? (
            <Clock className="h-3.5 w-3.5 shrink-0" />
          ) : status === "Menipis" ? (
            <AlertTriangle className="h-3.5 w-3.5 shrink-0" />
          ) : (
            <Package className="h-3.5 w-3.5 shrink-0" />
          )}
          {status}
        </span>
      );
    case "Dikirim":
    case "Dalam Pengiriman":
    case "Disetujui Pemasok":
      return (
        <span className="inline-flex items-center gap-1.5 rounded-[8px] bg-[#e3f0fc] px-3 py-1.5 text-xs font-bold text-[#1976d2] whitespace-nowrap">
          <Truck className="h-3.5 w-3.5 shrink-0" />
          {status}
        </span>
      );
    case "Selesai":
    case "Tersedia":
    case "Diterima":
    case "Lunas":
      return (
        <span className="inline-flex items-center gap-1.5 rounded-[8px] bg-[#e8f5ec] px-3 py-1.5 text-xs font-bold text-[#1e7a3c] whitespace-nowrap">
          <CircleCheck className="h-3.5 w-3.5 shrink-0" />
          {status}
        </span>
      );
    case "Ditolak":
    case "Habis":
    case "Rusak":
      return (
        <span className="inline-flex items-center gap-1.5 rounded-[8px] bg-[#fdecec] px-3 py-1.5 text-xs font-bold text-[#d32f2f] whitespace-nowrap">
          <CircleX className="h-3.5 w-3.5 shrink-0" />
          {status}
        </span>
      );
    default:
      return (
        <span className="inline-flex items-center gap-1.5 rounded-[8px] bg-[#f6f8f5] px-3 py-1.5 text-xs font-bold text-[#5b6b61] whitespace-nowrap">
          {status}
        </span>
      );
  }
}
