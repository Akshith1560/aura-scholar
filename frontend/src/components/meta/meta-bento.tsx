interface MetaBentoProps extends React.HTMLAttributes<HTMLDivElement> {
  children?: React.ReactNode;
  cols?: number;
}

export function MetaBento({
  children,
  className = "",
  cols = 3,
  ...props
}: MetaBentoProps) {
  return (
    <div
      className={`meta-bento meta-bento--${cols} ${className}`}
      style={{ gridTemplateColumns: `repeat(${cols}, minmax(0, 1fr))` }}
      {...props}
    >
      {children}
    </div>
  );
}
