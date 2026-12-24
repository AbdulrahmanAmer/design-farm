import { tones } from "../../lib/looks";

export function Tag({ kind = "calm", size, children }: { kind?: keyof typeof tones; size: number; children: string }) {
  return (
    <span className={`inline-flex h-6 items-center rounded-full px-2 text-[13px] ${tones[kind]}`}>
      <i className={`w-${size}`} />
      {children}
    </span>
  );
}
