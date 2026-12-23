export const SPRING = "transition-[transform,box-shadow,background-color,border-color,color] duration-200 ease-[cubic-bezier(0.34,1.56,0.64,1)]";

export function Primary({
  children,
  onClick,
  disabled,
}: {
  children: React.ReactNode;
  onClick: () => void;
  disabled?: boolean;
}) {
  return (
    <button
      type="button"
      onClick={onClick}
      disabled={disabled}
      className={`h-12 w-full flex-1 rounded-xl bg-ink px-5 text-[0.95rem] font-medium text-paper shadow-[0_3px_0_0_#000] ${SPRING} hover:-translate-y-[1px] hover:shadow-[0_4px_0_0_#000] active:translate-y-[2px] active:shadow-[0_1px_0_0_#000] disabled:pointer-events-none disabled:opacity-25 disabled:shadow-none`}
    >
      {children}
    </button>
  );
}

export function Back({ onClick, disabled }: { onClick: () => void; disabled?: boolean }) {
  return (
    <button
      type="button"
      onClick={onClick}
      disabled={disabled}
      className={`h-12 rounded-xl border border-line bg-white px-5 text-sm text-muted shadow-[0_3px_0_0_var(--color-line)] ${SPRING} hover:text-ink active:translate-y-[2px] active:shadow-[0_1px_0_0_var(--color-line)] disabled:pointer-events-none disabled:opacity-50`}
    >
      رجوع
    </button>
  );
}
