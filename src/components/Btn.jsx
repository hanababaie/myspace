import { cn } from "@/lib/utils";

const SIZES = {
  sm: "h-9 px-3 text-[13px]",
  md: "h-11 px-4 text-sm",
  lg: "h-12 px-5 text-[15px]",
  icon: "h-10 w-10",
};

export default function Btn({ variant = "primary", size = "md", className, as: Comp = "button", children, ...props }) {
  const style =
    variant === "primary"
      ? { background: "var(--brand)", color: "var(--brand-ink)" }
      : variant === "soft"
        ? { background: "var(--soft)", color: "var(--brand)" }
        : variant === "danger"
          ? { background: "var(--danger)", color: "#fff" }
          : variant === "ghost"
            ? { color: "var(--muted)" }
            : { border: "1px solid var(--line)", color: "var(--ink)", background: "var(--surface)" };

  return (
    <Comp
      className={cn(
        "inline-flex select-none items-center justify-center gap-2 rounded-xl font-medium transition disabled:pointer-events-none disabled:opacity-50",
        variant === "primary" && "hover:brightness-110 active:brightness-95",
        (variant === "soft" || variant === "outline") && "hover:bg-soft",
        variant === "ghost" && "hover:bg-soft hover:text-ink",
        SIZES[size],
        className,
      )}
      style={style}
      {...props}
    >
      {children}
    </Comp>
  );
}
