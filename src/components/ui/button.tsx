import * as React from "react";
import { cva, type VariantProps } from "class-variance-authority";
import { cn } from "cn";
import { Slot } from "radix-ui";
import { RiLoader4Line } from "@remixicon/react";

// Desain Nexora — sudut 12px, aksi utama hijau bergaris; hover naik 1px + bayangan, tekan scale 0.97 (CSS, aman di Server Component)
const buttonVariants = cva(
  "group/button inline-flex shrink-0 items-center justify-center rounded-lg border border-transparent bg-clip-padding text-[15px] font-medium whitespace-nowrap transition-[background-color,color,box-shadow,transform,translate,scale] duration-200 ease-apple outline-none select-none focus-visible:ring-4 focus-visible:ring-ring/20 active:not-aria-[haspopup]:scale-[0.97] disabled:pointer-events-none disabled:opacity-50 aria-invalid:border-destructive aria-invalid:ring-3 aria-invalid:ring-destructive/20 [&_svg]:pointer-events-none [&_svg]:shrink-0 [&_svg:not([class*='size-'])]:size-[18px]",
  {
    variants: {
      variant: {
        default:
          "border-primary-border bg-primary text-primary-foreground shadow-[0_4px_12px_color-mix(in_srgb,var(--primary)_20%,transparent)] hover:-translate-y-px hover:bg-primary-hover hover:shadow-[0_10px_24px_-10px_color-mix(in_srgb,var(--primary)_70%,transparent)] active:translate-y-0",
        gold: "bg-gold text-gold-foreground shadow-[0_4px_12px_rgba(255,122,26,0.25)] hover:-translate-y-px hover:bg-[color-mix(in_srgb,var(--accent-gold),white_14%)] active:translate-y-0",
        outline:
          "border-border-strong bg-surface shadow-xs hover:bg-accent hover:text-accent-foreground aria-expanded:bg-accent",
        secondary:
          "bg-secondary text-secondary-foreground hover:bg-[color-mix(in_srgb,var(--secondary),var(--foreground)_6%)] aria-expanded:bg-secondary",
        ghost: "hover:bg-accent hover:text-accent-foreground aria-expanded:bg-accent",
        destructive:
          "bg-danger-soft text-destructive hover:bg-destructive/20 focus-visible:ring-destructive/20",
        link: "rounded-none px-0 text-brand underline-offset-4 hover:underline active:scale-100",
      },
      size: {
        default: "h-10 gap-2 px-5",
        xs: "h-7 gap-1 px-3 text-xs [&_svg:not([class*='size-'])]:size-3.5",
        sm: "h-8 gap-1.5 px-3.5 text-[13px] [&_svg:not([class*='size-'])]:size-4",
        lg: "h-12 gap-2 px-6 text-[15px] font-semibold",
        icon: "size-10",
        "icon-xs": "size-7 [&_svg:not([class*='size-'])]:size-3.5",
        "icon-sm": "size-8 [&_svg:not([class*='size-'])]:size-4",
        "icon-lg": "size-11",
      },
    },
    defaultVariants: {
      variant: "default",
      size: "default",
    },
  },
);

type ButtonProps = React.ComponentProps<"button"> &
  VariantProps<typeof buttonVariants> & {
    asChild?: boolean;
    /** Menampilkan spinner dan menonaktifkan tombol (cegah double submit). */
    loading?: boolean;
  };

function Button({
  className,
  variant = "default",
  size = "default",
  asChild = false,
  loading = false,
  disabled,
  children,
  ...props
}: ButtonProps) {
  const Comp = asChild ? Slot.Root : "button";

  return (
    <Comp
      data-slot="button"
      data-variant={variant}
      data-size={size}
      data-loading={loading || undefined}
      aria-busy={loading || undefined}
      disabled={asChild ? undefined : disabled || loading}
      className={cn(buttonVariants({ variant, size, className }))}
      {...props}
    >
      {asChild ? (
        children
      ) : (
        <>
          {loading && <RiLoader4Line className="animate-spin" aria-hidden />}
          {children}
        </>
      )}
    </Comp>
  );
}

export { Button, buttonVariants, type ButtonProps };
