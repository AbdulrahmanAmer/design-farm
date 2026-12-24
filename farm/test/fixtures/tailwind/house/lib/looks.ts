export const looks = {
  card: "rounded-xl border border-line bg-ground p-6 text-sm text-ink shadow-sm",
  note: { className: "rounded-lg border border-line bg-ground p-4 text-sm text-ink" },
  heading: "text-lg font-semibold tracking-tight text-ink",
} as const;

export const tones = {
  calm: "bg-line text-ink",
  loud: "bg-danger text-white",
} as const;
