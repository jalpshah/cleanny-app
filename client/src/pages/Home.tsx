import { BottomNav } from "@/components/layout/BottomNav";
import { AppHeader } from "@/components/layout/AppHeader";
import { Button } from "@/components/ui/button";
import { Link } from "wouter";
import { CheckCircle, Shield, Clock, Star, Key, CreditCard, Phone, ArrowRight } from "lucide-react";
import { motion } from "framer-motion";
import { useAuth } from "@/hooks/use-auth";

const D = ({ fontFamily = "var(--font-display)", as: Tag = "span", ...props }: React.HTMLAttributes<HTMLElement> & { as?: string; fontFamily?: string }) => {
  const El = Tag as any;
  return <El {...props} style={{ fontFamily, ...props.style }} />;
};

const INCLUDED = {
  Kitchen: ["Wash dishes / load dishwasher", "Wipe all surfaces & handles", "Scrub the hob", "Clean microwave", "Clean sink", "Vacuum and mop floors"],
  Bathroom: ["Clean the toilet", "Scrub shower, bath and sink", "Clean mirrors & fixtures", "Empty bins", "Vacuum and mop floors"],
  Bedrooms: ["Dust and wipe all surfaces", "Clean mirrors", "Make the bed", "Vacuum and mop floors"],
  "Living Areas": ["Dust all surfaces", "Clean mirrors", "Empty bins", "Vacuum and mop floors"],
};

const EXTRAS = [
  { label: "Oven cleaning",    price: "£15" },
  { label: "Inside fridge",    price: "£10" },
  { label: "Laundry",          price: "£12" },
  { label: "Ironing",          price: "£15" },
  { label: "Interior windows", price: "£10" },
  { label: "Inside cabinets",  price: "£8"  },
];

const TRUST = [
  { icon: Shield,      label: "Vetted cleaners",     desc: "8-step background check on every cleaner" },
  { icon: Star,        label: "5-star rated",         desc: "300,000+ verified five-star reviews" },
  { icon: Key,         label: "Key holding",          desc: "We hold a spare key so you don't have to stay home" },
  { icon: CreditCard,  label: "Cashless payment",     desc: "Card billed only after the clean is done" },
  { icon: Clock,       label: "Flexible scheduling",  desc: "Weekly, fortnightly, or one-off — change any time" },
  { icon: Phone,       label: "7-day support",        desc: "Our team is here every day to help" },
];

export default function Home() {
  const { isAuthenticated, user } = useAuth();

  return (
    <div className="min-h-screen bg-background flex flex-col">
      <AppHeader />

      <main className="flex-1 overflow-y-auto app-content">

        {/* ── Hero ── */}
        <section
          className="relative overflow-hidden"
          style={{ background: "linear-gradient(135deg, #059467 0%, #047a56 100%)" }}
        >
          {/* subtle pattern overlay */}
          <div
            className="absolute inset-0 opacity-5"
            style={{
              backgroundImage: "radial-gradient(circle at 2px 2px, white 1px, transparent 0)",
              backgroundSize: "24px 24px",
            }}
          />
          <div className="relative px-5 pt-10 pb-12">
            {isAuthenticated && (
              <motion.p
                initial={{ opacity: 0 }}
                animate={{ opacity: 1 }}
                className="text-white/80 text-sm mb-2 font-medium"
              >
                Welcome back, {user?.firstName}
              </motion.p>
            )}
            <motion.div initial={{ opacity: 0, y: 12 }} animate={{ opacity: 1, y: 0 }} transition={{ duration: 0.4 }}>
              <D as="h1" className="text-[2.4rem] leading-[1.1] font-bold text-white mb-3">
                Best cleaning<br />service in town!
              </D>
              <p className="text-white/85 text-base mb-2 leading-relaxed">
                5-star vetted cleaners. Book online in seconds.
              </p>
              <p className="text-white/70 text-sm mb-8">
                100% satisfaction guarantee · No contracts · Cancel anytime
              </p>

              <Button
                size="lg"
                className="w-full h-14 text-base font-bold rounded-xl shadow-lg"
                style={{ background: "#fff", color: "#059467", fontFamily: "var(--font-display)" }}
                asChild
                data-testid="button-book-hero"
              >
                <Link href="/book">Book a Clean Now <ArrowRight className="w-5 h-5 ml-2" /></Link>
              </Button>

              <div className="flex items-center justify-center gap-2 mt-4">
                <div className="flex -space-x-1">
                  {["#4CAF50","#2196F3","#FF9800","#E91E63","#9C27B0"].map((c, i) => (
                    <div key={i} className="w-7 h-7 rounded-full border-2 border-white" style={{ background: c }} />
                  ))}
                </div>
                <span className="text-white/80 text-xs font-medium">Trusted by 10,000+ customers</span>
              </div>
            </motion.div>
          </div>
        </section>

        {/* ── Quick trust strip ── */}
        <section className="bg-white border-b border-border">
          <div className="flex overflow-x-auto no-scrollbar divide-x divide-border px-1">
            {["Easy Online Booking", "Free Evaluation", "Fast Communication", "100% Satisfaction"].map(item => (
              <div key={item} className="shrink-0 px-4 py-3 flex items-center gap-2 text-xs text-muted-foreground font-medium">
                <CheckCircle className="w-3.5 h-3.5 text-primary shrink-0" />
                {item}
              </div>
            ))}
          </div>
        </section>

        {/* ── How it works ── */}
        <section className="bg-white px-5 py-8">
          <D as="p" className="text-xs font-bold text-primary uppercase tracking-widest mb-2">How it works</D>
          <D as="h2" className="text-2xl font-bold text-foreground mb-6">
            Hassle-free house cleans
          </D>

          <div className="space-y-4">
            {[
              { n: "01", title: "Match",  body: "Enter your postcode. We pair you with the best local cleaner and give you a price." },
              { n: "02", title: "Manage", body: "Customise your clean — weekly, fortnightly, or one-off. You're in full control." },
              { n: "03", title: "Marvel", body: "Enjoy your spotless home. We bill your card only after the clean is complete." },
            ].map(({ n, title, body }) => (
              <div key={n} className="flex gap-4 p-5 rounded-2xl border border-border bg-white shadow-sm">
                <div
                  className="w-11 h-11 rounded-xl flex items-center justify-center shrink-0 text-white font-bold text-sm"
                  style={{ background: "#059467", fontFamily: "var(--font-display)" }}
                >
                  {n}
                </div>
                <div>
                  <D as="p" className="font-bold text-foreground text-base">{title}</D>
                  <p className="text-muted-foreground text-sm mt-1 leading-relaxed">{body}</p>
                </div>
              </div>
            ))}
          </div>

          <Button
            className="w-full h-13 mt-6 rounded-xl font-bold text-base"
            style={{ background: "#059467", fontFamily: "var(--font-display)" }}
            asChild
            data-testid="button-find-cleaner"
          >
            <Link href="/book">Find your cleaner</Link>
          </Button>
        </section>

        {/* ── Services ── */}
        <section className="px-5 py-8 bg-background">
          <D as="p" className="text-xs font-bold text-primary uppercase tracking-widest mb-2">Our Services</D>
          <D as="h2" className="text-2xl font-bold text-foreground mb-5">
            The best service we provide
          </D>

          <div className="grid grid-cols-1 gap-3">
            {[
              { title: "Regular Cleaning",   desc: "Weekly or fortnightly home clean. Save up to 20% vs one-off.",    badge: "Most popular" },
              { title: "Deep Cleaning",       desc: "Thorough top-to-bottom clean for a fresh start.",                 badge: null },
              { title: "End of Tenancy",      desc: "Intensive clean to help secure your full deposit back.",          badge: "Best results" },
              { title: "Carpet Cleaning",     desc: "Hot water extraction to remove stains and refresh your carpets.", badge: null },
            ].map(({ title, desc, badge }) => (
              <Link key={title} href="/book">
                <div className="bg-white border border-border rounded-2xl p-5 flex items-center justify-between gap-4 shadow-sm active:bg-muted/30 transition-colors">
                  <div className="flex-1">
                    <div className="flex items-center gap-2 mb-1">
                      <D as="p" className="font-bold text-foreground">{title}</D>
                      {badge && (
                        <span
                          className="text-[10px] font-bold px-2 py-0.5 rounded-full text-white"
                          style={{ background: "#059467", fontFamily: "var(--font-display)" }}
                        >
                          {badge}
                        </span>
                      )}
                    </div>
                    <p className="text-sm text-muted-foreground leading-snug">{desc}</p>
                  </div>
                  <div
                    className="w-10 h-10 rounded-xl flex items-center justify-center shrink-0"
                    style={{ background: "#059467" + "18" }}
                  >
                    <ArrowRight className="w-4 h-4 text-primary" />
                  </div>
                </div>
              </Link>
            ))}
          </div>
        </section>

        {/* ── Why choose us ── */}
        <section className="bg-white px-5 py-8">
          <D as="p" className="text-xs font-bold text-primary uppercase tracking-widest mb-2">Why us</D>
          <D as="h2" className="text-2xl font-bold text-foreground mb-5">
            Why will you choose our services?
          </D>
          <p className="text-muted-foreground text-sm mb-6 leading-relaxed">
            We customise all of our cleaning to our customers' specifications and consistently exceed expectations in the quality of service we provide.
          </p>

          <div className="grid grid-cols-2 gap-3">
            {TRUST.map(({ icon: Icon, label, desc }) => (
              <div key={label} className="bg-background rounded-2xl p-4 border border-border">
                <div
                  className="w-10 h-10 rounded-xl flex items-center justify-center mb-3"
                  style={{ background: "#05946718" }}
                >
                  <Icon className="w-5 h-5 text-primary" />
                </div>
                <D as="p" className="font-bold text-sm text-foreground mb-1">{label}</D>
                <p className="text-xs text-muted-foreground leading-relaxed">{desc}</p>
              </div>
            ))}
          </div>
        </section>

        {/* ── What's included ── */}
        <section className="px-5 py-8 bg-background">
          <D as="p" className="text-xs font-bold text-primary uppercase tracking-widest mb-2">Included in every clean</D>
          <D as="h2" className="text-2xl font-bold text-foreground mb-5">
            We go above and beyond
          </D>

          <div className="space-y-3">
            {Object.entries(INCLUDED).map(([room, tasks]) => (
              <div key={room} className="bg-white rounded-2xl overflow-hidden border border-border shadow-sm">
                <div className="px-5 py-3.5 border-b border-border" style={{ background: "#05946710" }}>
                  <D as="p" className="font-bold text-sm text-primary">{room}</D>
                </div>
                <div className="px-5 py-4 space-y-2.5">
                  {tasks.map(t => (
                    <div key={t} className="flex items-start gap-2.5">
                      <CheckCircle className="w-4 h-4 text-primary mt-0.5 shrink-0" />
                      <span className="text-sm text-foreground">{t}</span>
                    </div>
                  ))}
                </div>
              </div>
            ))}
          </div>
        </section>

        {/* ── Extras callout ── */}
        <section className="px-5 pb-8">
          <div className="rounded-2xl overflow-hidden" style={{ background: "linear-gradient(135deg, #059467 0%, #047a56 100%)" }}>
            <div className="px-5 pt-6 pb-5">
              <D as="h3" className="text-xl font-bold text-white mb-2">
                Customise your clean
              </D>
              <p className="text-white/80 text-sm mb-5 leading-relaxed">
                Add extra tasks to any booking in seconds.
              </p>
              <div className="grid grid-cols-2 gap-2 mb-5">
                {EXTRAS.map(e => (
                  <div key={e.label} className="bg-white/15 rounded-xl px-3 py-2.5 flex items-center justify-between">
                    <span className="text-white text-xs font-medium">{e.label}</span>
                    <span className="text-white/80 text-xs font-bold">{e.price}</span>
                  </div>
                ))}
              </div>
              <Button
                className="w-full h-12 font-bold rounded-xl"
                style={{ background: "#fff", color: "#059467", fontFamily: "var(--font-display)" }}
                asChild
                data-testid="button-book-extras"
              >
                <Link href="/book">Book with extras</Link>
              </Button>
            </div>
          </div>
        </section>

        {/* ── Testimonials ── */}
        <section className="bg-white px-5 py-8">
          <D as="p" className="text-xs font-bold text-primary uppercase tracking-widest mb-2">Testimonials</D>
          <D as="h2" className="text-2xl font-bold text-foreground mb-5">
            What our customers say
          </D>

          <div className="space-y-3">
            {[
              { name: "Farhan Rio",    text: "They're absolutely awesome! Both cleans ended up with compliments from my landlord. The house was spotless — so nice and professional. I will recommend them to everyone!" },
              { name: "Leofar Tom",    text: "One of the best cleaning services I found! I booked them twice — both times outstanding results. Hats off to Cleanny and the team!" },
              { name: "Sarah Mitchell",text: "So easy to book online. The cleaner arrived on time, was incredibly thorough, and my flat has never looked better. 100% will book again." },
            ].map(({ name, text }) => (
              <div key={name} className="bg-background rounded-2xl p-5 border border-border">
                <div className="flex gap-0.5 mb-3">
                  {Array.from({ length: 5 }).map((_, i) => (
                    <Star key={i} className="w-4 h-4 fill-yellow-400 text-yellow-400" />
                  ))}
                </div>
                <p className="text-sm text-foreground leading-relaxed mb-3">"{text}"</p>
                <D as="p" className="font-bold text-xs text-primary">{name}</D>
              </div>
            ))}
          </div>
        </section>

        {/* ── Final CTA ── */}
        <section className="px-5 pb-8 bg-background">
          <div className="bg-white rounded-2xl border border-border p-6 text-center shadow-sm">
            <D as="h3" className="text-xl font-bold text-foreground mb-2">Ready for a spotless home?</D>
            <p className="text-muted-foreground text-sm mb-5">Book in under 60 seconds. No contracts. Cancel any time.</p>
            <Button
              className="w-full h-13 font-bold rounded-xl text-base"
              style={{ background: "#059467", fontFamily: "var(--font-display)" }}
              asChild
              data-testid="button-cta-bottom"
            >
              <Link href="/book">Get a Free Estimate</Link>
            </Button>
          </div>
        </section>

      </main>
      <BottomNav />
    </div>
  );
}
