export type MetaButtonVariant = "primary" | "secondary" | "ghost" | "ink";

interface MetaButtonProps extends React.ButtonHTMLAttributes<HTMLButtonElement> {
  variant?: MetaButtonVariant;
  className?: string;
}

export function MetaButton({
  variant = "primary",
  className = "",
  ...props
}: MetaButtonProps) {
  return (
    <button
      className={`meta-button meta-button--${variant} ${className}`}
      {...props}
    />
  );
}
