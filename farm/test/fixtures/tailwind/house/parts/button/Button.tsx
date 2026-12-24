import { cva, type VariantProps } from "class-variance-authority";
import type { ButtonHTMLAttributes } from "react";
import { cn } from "@house/lib/cn";

const buttonLooks = cva("inline-flex h-10 items-center rounded-md px-4 text-sm font-medium transition-colors focus-visible:ring-2 focus-visible:ring-brand disabled:opacity-50", {
  variants: {
    variant: {
      solid: "bg-brand text-white hover:bg-brand/90",
      outline: "border border-line bg-ground text-ink hover:bg-line",
      danger: "bg-danger text-white shadow-sm hover:bg-danger/90",
    },
  },
  defaultVariants: { variant: "solid" },
});

type ButtonProps = ButtonHTMLAttributes<HTMLButtonElement> & VariantProps<typeof buttonLooks>;

export function Button({ variant, className, ...props }: ButtonProps) {
  return <button type="button" className={cn(buttonLooks({ variant }), className)} {...props} />;
}
