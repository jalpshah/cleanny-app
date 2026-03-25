import { Link } from "wouter";

interface AppHeaderProps {
  title?: string;
  subtitle?: string;
}

export function AppHeader({ title, subtitle }: AppHeaderProps) {
  if (title) {
    return (
      <div
        className="bg-white border-b border-border px-5 shrink-0"
        style={{ paddingTop: "calc(env(safe-area-inset-top) + 1rem)", paddingBottom: "1rem" }}
      >
        <h1
          className="text-2xl font-bold text-foreground"
          style={{ fontFamily: "var(--font-display)" }}
        >
          {title}
        </h1>
        {subtitle && <p className="text-sm text-muted-foreground mt-0.5">{subtitle}</p>}
      </div>
    );
  }

  return (
    <header
      className="bg-white border-b border-border px-5 flex items-center justify-between shrink-0 shadow-sm"
      style={{ paddingTop: "calc(env(safe-area-inset-top) + 0.75rem)", paddingBottom: "0.75rem" }}
    >
      <Link href="/" className="flex items-center" data-testid="link-home-logo">
        <img src="/logo-full.png" alt="Cleanny" className="h-9 w-auto object-contain" />
      </Link>
      <a
        href="tel:02045427623"
        className="text-xs font-semibold text-primary bg-primary/10 px-3 py-1.5 rounded-full"
      >
        Get a Quote
      </a>
    </header>
  );
}
