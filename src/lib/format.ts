export function formatRupiah(amount: number): string {
  const rounded = Math.round(amount);
  return "Rp" + rounded.toLocaleString("id-ID");
}

export function formatKg(qty: number): string {
  return (
    qty.toLocaleString("id-ID", {
      minimumFractionDigits: 1,
      maximumFractionDigits: 1,
    }) + " kg"
  );
}

export function formatNumber(qty: number): string {
  return qty.toLocaleString("id-ID", {
    minimumFractionDigits: 1,
    maximumFractionDigits: 1,
  });
}

export function formatDateId(dateInput: Date | string): string {
  const d = typeof dateInput === "string" ? new Date(dateInput) : dateInput;
  return d.toLocaleDateString("id-ID", {
    day: "2-digit",
    month: "short",
    year: "numeric",
  });
}

export function formatDateTimeId(dateInput: Date | string): string {
  const d = typeof dateInput === "string" ? new Date(dateInput) : dateInput;
  return d.toLocaleString("id-ID", {
    day: "2-digit",
    month: "short",
    year: "numeric",
    hour: "2-digit",
    minute: "2-digit",
  });
}

export function getCreditStatus(used: number, limit: number) {
  const ratio = limit > 0 ? Math.min(100, Math.round((used / limit) * 100)) : 100;
  if (ratio >= 90) {
    return {
      ratio,
      level: "kritis" as const,
      label: "Kritis",
      barColor: "#D32F2F",
      textColor: "#D32F2F",
      bgColor: "#FDECEC",
    };
  }
  if (ratio >= 70) {
    return {
      ratio,
      level: "perhatian" as const,
      label: "Perhatian",
      barColor: "#F59E0B",
      textColor: "#92400E",
      bgColor: "#FEF3C7",
    };
  }
  return {
    ratio,
    level: "aman" as const,
    label: "Aman",
    barColor: "#1E7A3C",
    textColor: "#1E7A3C",
    bgColor: "#E8F5EC",
  };
}
