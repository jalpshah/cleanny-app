import { Link, useLocation } from "wouter";
import { Home, CalendarDays, LayoutDashboard, User, Settings2 } from "lucide-react";
import { useAuth } from "@/hooks/use-auth";

const navItems = [
  { href: "/",          label: "Home",     icon: Home,            auth: false },
  { href: "/book",      label: "Book",     icon: CalendarDays,    auth: false },
  { href: "/dashboard", label: "Bookings", icon: LayoutDashboard, auth: true  },
  { href: "/admin",     label: "Manage",   icon: Settings2,       auth: true  },
  { href: "/account",   label: "Account",  icon: User,            auth: true  },
];

export function BottomNav() {
  const [location] = useLocation();
  const { isAuthenticated } = useAuth();

  return (
    <nav
      className="fixed bottom-0 left-0 right-0 z-50 bg-card border-t border-border"
      style={{ paddingBottom: "env(safe-area-inset-bottom)" }}
      data-testid="bottom-nav"
    >
      <div className="flex items-stretch">
        {navItems.map(({ href, label, icon: Icon, auth }) => {
          const isActive = location === href || (href !== "/" && location.startsWith(href));

          const handleClick = (e: React.MouseEvent) => {
            if (auth && !isAuthenticated) {
              e.preventDefault();
              window.location.href = "/login";
            }
          };

          return (
            <Link
              key={href}
              href={href}
              onClick={handleClick}
              className={`flex-1 flex flex-col items-center justify-center gap-0.5 py-2.5 transition-colors relative ${
                isActive ? "text-primary" : "text-muted-foreground"
              }`}
              data-testid={`nav-${label.toLowerCase().replace(" ", "-")}`}
            >
              {isActive && (
                <span className="absolute top-0 left-1/4 right-1/4 h-[2px] rounded-b-full bg-primary" />
              )}
              <Icon
                className={`w-5 h-5 transition-all ${isActive ? "scale-110" : "scale-100"}`}
                strokeWidth={isActive ? 2.5 : 1.75}
              />
              <span
                className="text-[9px] font-semibold tracking-wide"
                style={{ fontFamily: "var(--font-display)" }}
              >
                {label}
              </span>
            </Link>
          );
        })}
      </div>
    </nav>
  );
}
