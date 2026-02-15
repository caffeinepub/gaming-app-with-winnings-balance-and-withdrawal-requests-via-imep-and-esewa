import { ReactNode } from 'react';

interface AppShellProps {
  children: ReactNode;
  title?: string;
  description?: string;
}

export default function AppShell({ children, title, description }: AppShellProps) {
  return (
    <div className="container mx-auto px-4 py-8 max-w-6xl">
      {(title || description) && (
        <div className="mb-8">
          {title && <h1 className="text-3xl font-bold mb-2">{title}</h1>}
          {description && <p className="text-muted-foreground">{description}</p>}
        </div>
      )}
      {children}
    </div>
  );
}
