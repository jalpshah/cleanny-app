import { BottomNav } from "@/components/layout/BottomNav";
import { AppHeader } from "@/components/layout/AppHeader";
import { useAuth } from "@/hooks/use-auth";
import { Avatar, AvatarFallback, AvatarImage } from "@/components/ui/avatar";
import { Button } from "@/components/ui/button";
import { Loader2, LogOut, Shield, Bell, HelpCircle, ChevronRight, Key, CreditCard, Star, Gift, Briefcase } from "lucide-react";
import { useQuery } from "@tanstack/react-query";
import type { Cleaner } from "@shared/schema";
import { Link } from "wouter";
import { useEffect } from "react";
import { useBookings } from "@/hooks/use-bookings";

const D = ({ fontFamily = "var(--font-display)", ...props }: React.HTMLAttributes<HTMLSpanElement> & { fontFamily?: string }) => (
  <span {...props} style={{ fontFamily, ...props.style }} />
);

const MENU_SECTIONS = [
  {
    title: "Preferences",
    items: [
      { icon: Bell,        label: "Notifications",      desc: "Booking reminders and updates" },
      { icon: Key,         label: "Key holding",         desc: "Manage your spare key details" },
      { icon: CreditCard,  label: "Payment methods",     desc: "Cards and billing information" },
    ],
  },
  {
    title: "Account",
    items: [
      { icon: Shield,      label: "Privacy & Security",  desc: "Manage your data" },
      { icon: HelpCircle,  label: "Help & Support",      desc: "FAQs and contact our team" },
      { icon: Star,        label: "Rate the app",        desc: "Share your feedback" },
    ],
  },
];

export default function Account() {
  const { user, isAuthenticated, isLoading, logout } = useAuth();
  const { data: bookings } = useBookings();

  useEffect(() => {
    if (!isLoading && !isAuthenticated) window.location.href = "/login";
  }, [isLoading, isAuthenticated]);

  if (isLoading || !isAuthenticated) {
    return <div className="min-h-screen flex items-center justify-center bg-background"><Loader2 className="w-8 h-8 animate-spin text-primary" /></div>;
  }

  const { data: cleanerProfile } = useQuery<Cleaner>({
    queryKey: ["/api/cleaner/me"],
    enabled: isAuthenticated,
    retry: false,
  });

  const initials = [user?.firstName?.[0], user?.lastName?.[0]].filter(Boolean).join("") || "?";
  const completedBookings = bookings?.filter(b => b.status === "completed").length ?? 0;
  const totalBookings = bookings?.length ?? 0;
  const loyaltyPoints = completedBookings * 10;
  const loyaltyTier   = loyaltyPoints >= 100 ? "Gold" : loyaltyPoints >= 50 ? "Silver" : "Bronze";
  const tierColor     = loyaltyTier === "Gold" ? "#f59e0b" : loyaltyTier === "Silver" ? "#94a3b8" : "#cd7c42";

  return (
    <div className="min-h-screen bg-background flex flex-col">
      <AppHeader title="Account" />

      <main className="flex-1 overflow-y-auto app-content">
        <div className="px-5 py-5">

          {/* Profile card */}
          <div
            className="rounded-2xl p-5 mb-5 flex items-center gap-4"
            style={{ background: "linear-gradient(135deg, #059467 0%, #047a56 100%)" }}
          >
            <Avatar className="h-16 w-16 border-2 border-white/30 shrink-0">
              <AvatarImage src={user?.profileImageUrl || undefined} />
              <AvatarFallback
                className="text-xl font-bold"
                style={{ background: "#04694b", color: "#fff", fontFamily: "var(--font-display)" }}
              >
                {initials}
              </AvatarFallback>
            </Avatar>
            <div className="flex-1 min-w-0">
              <D className="font-bold text-white text-lg block truncate">{user?.firstName} {user?.lastName}</D>
              <p className="text-white/75 text-sm truncate">{user?.email}</p>
            </div>
          </div>

          {/* Stats */}
          <div className="grid grid-cols-2 gap-3 mb-4">
            <div className="bg-white border border-border rounded-2xl p-4 text-center shadow-sm">
              <D className="text-3xl font-bold text-primary block">{totalBookings}</D>
              <p className="text-xs text-muted-foreground mt-1 font-medium">Total bookings</p>
            </div>
            <div className="bg-white border border-border rounded-2xl p-4 text-center shadow-sm">
              <D className="text-3xl font-bold text-primary block">{completedBookings}</D>
              <p className="text-xs text-muted-foreground mt-1 font-medium">Cleans completed</p>
            </div>
          </div>

          {/* Loyalty card */}
          <div
            className="rounded-2xl px-4 py-4 mb-4 flex items-center gap-3"
            style={{ background: `${tierColor}15`, border: `1.5px solid ${tierColor}30` }}
          >
            <div className="w-10 h-10 rounded-xl flex items-center justify-center shrink-0" style={{ background: `${tierColor}25` }}>
              <Gift className="w-5 h-5" style={{ color: tierColor }} />
            </div>
            <div className="flex-1">
              <D className="font-bold text-sm block" style={{ color: tierColor }}>{loyaltyTier} Member</D>
              <p className="text-xs text-muted-foreground">{loyaltyPoints} points · 10 pts per clean</p>
            </div>
          </div>

          {/* Cleaner portal link */}
          {cleanerProfile && (
            <Link href="/cleaner-portal">
              <div className="bg-white border border-border rounded-2xl px-4 py-4 mb-4 flex items-center gap-3 shadow-sm active:bg-muted/40 transition-colors">
                <div className="w-10 h-10 rounded-xl flex items-center justify-center shrink-0" style={{ background: "#05946718" }}>
                  <Briefcase className="w-5 h-5 text-primary" />
                </div>
                <div className="flex-1">
                  <D className="font-bold text-sm block text-foreground">Cleaner Portal</D>
                  <p className="text-xs text-muted-foreground">View your jobs and earnings</p>
                </div>
                <ChevronRight className="w-4 h-4 text-muted-foreground" />
              </div>
            </Link>
          )}

          {/* Menu sections */}
          {MENU_SECTIONS.map(section => (
            <div key={section.title} className="mb-4">
              <p className="text-xs font-bold text-muted-foreground uppercase tracking-widest px-1 mb-2"
                 style={{ fontFamily: "var(--font-display)" }}>
                {section.title}
              </p>
              <div className="bg-white border border-border rounded-2xl overflow-hidden divide-y divide-border shadow-sm">
                {section.items.map(({ icon: Icon, label, desc }) => (
                  <button
                    key={label}
                    className="w-full flex items-center gap-4 px-5 py-4 text-left active:bg-muted/50 transition-colors"
                    data-testid={`menu-${label.toLowerCase().replace(/\s+/g, "-")}`}
                  >
                    <div
                      className="w-9 h-9 rounded-xl flex items-center justify-center shrink-0"
                      style={{ background: "#05946718" }}
                    >
                      <Icon className="w-4 h-4 text-primary" />
                    </div>
                    <div className="flex-1 min-w-0">
                      <D className="font-semibold text-sm text-foreground block">{label}</D>
                      <p className="text-muted-foreground text-xs mt-0.5">{desc}</p>
                    </div>
                    <ChevronRight className="w-4 h-4 text-muted-foreground shrink-0" />
                  </button>
                ))}
              </div>
            </div>
          ))}

          <Button
            variant="outline"
            className="w-full h-12 rounded-xl border-destructive/30 text-destructive hover:bg-destructive/5 mt-1 font-semibold"
            onClick={() => logout()}
            data-testid="button-logout"
          >
            <LogOut className="w-4 h-4 mr-2" />
            Log out
          </Button>

          <p className="text-center text-xs text-muted-foreground mt-5">Cleanny · All rights reserved</p>
        </div>
      </main>

      <BottomNav />
    </div>
  );
}
