import Link from "next/link";
import type { ButtonHTMLAttributes, InputHTMLAttributes, ReactNode, TextareaHTMLAttributes } from "react";
import { cn, STATUS_META } from "@/lib/utils";
import type { PostStatus } from "@/lib/types";

type Variant = "primary" | "secondary" | "ghost" | "accent" | "danger";
type Size = "sm" | "md" | "lg";

const VARIANTS: Record<Variant, string> = {
  primary:
    "bg-primary text-white hover:bg-primary-strong active:translate-y-px shadow-[0_1px_2px_rgb(0_0_0/0.12)]",
  secondary:
    "bg-surface text-ink border border-border hover:bg-surface-2 active:translate-y-px",
  ghost: "text-ink-2 hover:text-ink hover:bg-surface-2",
  accent: "bg-accent text-white hover:brightness-95 active:translate-y-px",
  danger: "bg-bad text-white hover:brightness-95",
};

const SIZES: Record<Size, string> = {
  sm: "h-8 px-3 text-[13px] gap-1.5 rounded-lg",
  md: "h-10 px-4 text-sm gap-2 rounded-[10px]",
  lg: "h-12 px-6 text-[15px] gap-2 rounded-[11px]",
};

const CLASSES =
  "inline-flex items-center justify-center font-semibold whitespace-nowrap transition-all duration-150 disabled:opacity-50 disabled:pointer-events-none select-none";

export function Button({
  variant = "primary",
  size = "md",
  className,
  href,
  ...props
}: ButtonHTMLAttributes<HTMLButtonElement> & {
  variant?: Variant;
  size?: Size;
  href?: string;
}) {
  const cls = cn(CLASSES, VARIANTS[variant], SIZES[size], className);
  if (href) {
    return (
      <Link href={href} className={cls}>
        {props.children}
      </Link>
    );
  }
  return <button className={cls} {...props} />;
}

export function Input({
  className,
  label,
  hint,
  ...props
}: InputHTMLAttributes<HTMLInputElement> & { label?: string; hint?: string }) {
  const id = props.id ?? props.name;
  return (
    <div className="flex flex-col gap-1.5">
      {label && (
        <label htmlFor={id} className="text-[13px] font-semibold text-ink">
          {label}
        </label>
      )}
      <input
        id={id}
        className={cn(
          "h-10 w-full rounded-[10px] border border-border bg-surface px-3.5 text-sm text-ink placeholder:text-ink-2/70 transition-colors focus:border-primary focus:outline-none focus:ring-2 focus:ring-primary/20",
          className
        )}
        {...props}
      />
      {hint && <p className="text-xs text-ink-2">{hint}</p>}
    </div>
  );
}

export function Textarea({
  className,
  label,
  ...props
}: TextareaHTMLAttributes<HTMLTextAreaElement> & { label?: string }) {
  const id = props.id ?? props.name;
  return (
    <div className="flex flex-col gap-1.5">
      {label && (
        <label htmlFor={id} className="text-[13px] font-semibold text-ink">
          {label}
        </label>
      )}
      <textarea
        id={id}
        className={cn(
          "w-full rounded-[10px] border border-border bg-surface px-3.5 py-2.5 text-sm text-ink placeholder:text-ink-2/70 transition-colors focus:border-primary focus:outline-none focus:ring-2 focus:ring-primary/20",
          className
        )}
        {...props}
      />
    </div>
  );
}

export function Stamp({
  status,
  kind,
  small,
  className,
  settle,
}: {
  status?: PostStatus;
  kind?: string;
  small?: boolean;
  className?: string;
  settle?: boolean;
}) {
  const meta = STATUS_META[(status ?? kind ?? "rascunho") as PostStatus];
  return (
    <span
      className={cn(
        "stamp",
        meta.stamp,
        settle && "stamp-settle",
        small && "scale-90 origin-left",
        className,
      )}
    >
      {meta.label}
    </span>
  );
}

export function Card({
  className,
  children,
  ...props
}: React.HTMLAttributes<HTMLDivElement>) {
  return (
    <div className={cn("card", className)} {...props}>
      {children}
    </div>
  );
}

export function SectionTitle({
  title,
  action,
  className,
}: {
  title: ReactNode;
  action?: ReactNode;
  className?: string;
}) {
  return (
    <div className={cn("flex items-baseline justify-between gap-4 mb-4", className)}>
      <h2 className="text-[15px] font-bold text-ink">{title}</h2>
      {action}
    </div>
  );
}

export function EmptyState({
  icon,
  title,
  text,
  action,
}: {
  icon?: ReactNode;
  title: string;
  text: string;
  action?: ReactNode;
}) {
  return (
    <div className="flex flex-col items-center justify-center text-center py-14 px-6 rounded-[14px] border border-dashed border-border bg-surface/60">
      {icon && <div className="text-ink-2 mb-3">{icon}</div>}
      <p className="font-bold text-ink">{title}</p>
      <p className="text-sm text-ink-2 mt-1 max-w-sm">{text}</p>
      {action && <div className="mt-4">{action}</div>}
    </div>
  );
}
