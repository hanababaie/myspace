export default function EmptyState({ icon: Icon, title, text, action }) {
  return (
    <div className="rounded-2xl border border-dashed border-line px-5 py-10 text-center">
      {Icon && (
        <span className="mx-auto mb-3 grid h-11 w-11 place-items-center rounded-full" style={{ background: "var(--soft)", color: "var(--brand)" }}>
          <Icon className="h-5 w-5" />
        </span>
      )}
      <p className="font-heading text-[15px] font-semibold">{title}</p>
      {text && <p className="mx-auto mt-1 max-w-sm text-sm text-muted">{text}</p>}
      {action && <div className="mt-4 flex justify-center">{action}</div>}
    </div>
  );
}
