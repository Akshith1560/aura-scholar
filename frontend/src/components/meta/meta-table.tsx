interface MetaTableProps extends React.HTMLAttributes<HTMLTableElement> {
  children?: React.ReactNode;
}

export function MetaTable({ children, className = "", ...props }: MetaTableProps) {
  return (
    <table className={`meta-table ${className}`} {...props}>
      {children}
    </table>
  );
}

export function MetaTHead({ children }: { children?: React.ReactNode }) {
  return <thead>{children}</thead>;
}

export function MetaTBody({ children }: { children?: React.ReactNode }) {
  return <tbody>{children}</tbody>;
}

export function MetaTR({ children }: { children?: React.ReactNode }) {
  return <tr>{children}</tr>;
}

export function MetaTH({ children }: { children?: React.ReactNode }) {
  return <th>{children}</th>;
}

export function MetaTD({ children }: { children?: React.ReactNode }) {
  return <td>{children}</td>;
}
