import { useEffect } from "react";
import { useAuth } from "@/hooks/use-auth";
import { useLocation } from "wouter";
import { Loader2, ShieldCheck, Star, CheckCircle } from "lucide-react";
import { motion } from "framer-motion";

const PERKS = [
  "5-star vetted cleaners",
  "Flexible weekly or one-off bookings",
  "Cashless payment — billed after the clean",
  "Free key holding service",
  "Cancel or reschedule anytime",
];

export default function Login() {
  const { isAuthenticated, isLoading } = useAuth();
  const [, setLocation] = useLocation();

  useEffect(() => {
    if (!isLoading && isAuthenticated) {
      setLocation("/dashboard");
    }
  }, [isLoading, isAuthenticated]);

  if (isLoading) {
    return (
      <div className="min-h-screen bg-white flex items-center justify-center">
        <Loader2 className="w-8 h-8 animate-spin text-primary" />
      </div>
    );
  }

  return (
    <div className="min-h-screen bg-white flex flex-col">

      {/* Top green band */}
      <div
        className="px-6 pt-16 pb-12 flex flex-col items-center text-center"
        style={{ background: "linear-gradient(160deg, #059467 0%, #047a56 100%)" }}
      >
        <motion.div
          initial={{ opacity: 0, y: -12 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ duration: 0.4 }}
        >
          <img
            src="/logo-512.png"
            alt="Cleanny"
            className="w-24 h-24 rounded-3xl shadow-xl mb-5 object-cover"
            style={{ background: "#fff" }}
          />
          <h1
            className="text-3xl font-bold text-white mb-2"
            style={{ fontFamily: "var(--font-display)" }}
          >
            Welcome to Cleanny
          </h1>
          <p className="text-white/80 text-base">
            Best cleaning service in town!
          </p>
        </motion.div>
      </div>

      {/* White content */}
      <div className="flex-1 px-6 py-8 flex flex-col">

        {/* Perks */}
        <motion.div
          initial={{ opacity: 0 }}
          animate={{ opacity: 1 }}
          transition={{ delay: 0.15 }}
          className="mb-8"
        >
          <p
            className="text-xs font-bold text-primary uppercase tracking-widest mb-4"
            style={{ fontFamily: "var(--font-display)" }}
          >
            What you get
          </p>
          <div className="space-y-3">
            {PERKS.map(perk => (
              <div key={perk} className="flex items-center gap-3">
                <div
                  className="w-6 h-6 rounded-full flex items-center justify-center shrink-0"
                  style={{ background: "#05946718" }}
                >
                  <CheckCircle className="w-4 h-4 text-primary" />
                </div>
                <span className="text-sm text-foreground font-medium">{perk}</span>
              </div>
            ))}
          </div>
        </motion.div>

        {/* Trust row */}
        <div className="flex items-center justify-center gap-6 mb-8">
          <div className="flex flex-col items-center">
            <div className="flex gap-0.5 mb-1">
              {Array.from({ length: 5 }).map((_, i) => (
                <Star key={i} className="w-3.5 h-3.5 fill-yellow-400 text-yellow-400" />
              ))}
            </div>
            <p className="text-xs text-muted-foreground">4.6 / 5 rating</p>
          </div>
          <div className="w-px h-8 bg-border" />
          <div className="flex flex-col items-center">
            <ShieldCheck className="w-5 h-5 text-primary mb-1" />
            <p className="text-xs text-muted-foreground">Vetted cleaners</p>
          </div>
          <div className="w-px h-8 bg-border" />
          <div className="flex flex-col items-center">
            <p className="text-sm font-bold text-primary">10k+</p>
            <p className="text-xs text-muted-foreground">Customers</p>
          </div>
        </div>

        {/* CTA */}
        <motion.div
          initial={{ opacity: 0, y: 10 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ delay: 0.25 }}
          className="mt-auto"
        >
          <button
            onClick={() => { window.location.href = "/api/login"; }}
            className="w-full h-14 rounded-2xl font-bold text-base text-white flex items-center justify-center gap-3 shadow-lg active:scale-[.98] transition-transform"
            style={{ background: "#059467", fontFamily: "var(--font-display)" }}
            data-testid="button-login"
          >
            Sign in to Cleanny
          </button>

          <p className="text-xs text-muted-foreground text-center mt-4 leading-relaxed">
            By signing in you agree to our Terms of Service and Privacy Policy.
            <br />Your account is secured with industry-standard encryption.
          </p>
        </motion.div>
      </div>
    </div>
  );
}
