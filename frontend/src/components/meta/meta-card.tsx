interface MetaCardProps extends React.HTMLAttributes<HTMLDivElement> {
  variant?: "default" | "soft" | "feature";
  children?: React.ReactNode;
}

export function MetaCard({
  variant = "default",
  className = "",
  children,
  ...props
}: MetaCardProps) {
  return (
    <div
      className={`meta-card meta-card--${variant} ${className}`}
      {...props}
    >
      {children}
    </div>
  );
}
