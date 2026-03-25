import { useState, useEffect } from "react";
import { useLocation } from "wouter";
import { BottomNav } from "@/components/layout/BottomNav";
import { AppHeader } from "@/components/layout/AppHeader";
import { Button } from "@/components/ui/button";
import { Textarea } from "@/components/ui/textarea";
import { Label } from "@/components/ui/label";
import { Calendar } from "@/components/ui/calendar";
import { Checkbox } from "@/components/ui/checkbox";
import { useCreateBooking } from "@/hooks/use-bookings";
import { useAuth } from "@/hooks/use-auth";
import { useToast } from "@/hooks/use-toast";
import { format } from "date-fns";
import { ChevronLeft, Loader2, CheckCircle2, AlertCircle, Minus, Plus, ArrowRight } from "lucide-react";
import { motion, AnimatePresence } from "framer-motion";

/* ── helpers ── */
const D = ({ children, className = "", style = {} }: { children: React.ReactNode; className?: string; style?: React.CSSProperties }) => (
  <span className={className} style={{ fontFamily: "var(--font-display)", ...style }}>{children}</span>
);

/* ── data ── */
const SERVICE_TYPES = [
  { id: "regular", label: "Regular Cleaning",  desc: "Weekly or fortnightly home clean", rate: 14 },
  { id: "deep",    label: "Deep Cleaning",      desc: "Thorough top-to-bottom clean",     rate: 18 },
  { id: "tenancy", label: "End of Tenancy",     desc: "Intensive clean for full deposit", rate: 22 },
  { id: "carpet",  label: "Carpet Cleaning",    desc: "Hot water extraction & refresh",   rate: 16 },
];

const FREQUENCIES = [
  { id: "weekly",      label: "Every week",       badge: "Best value", saving: "Save 20%" },
  { id: "fortnightly", label: "Every 2 weeks",    badge: "Popular",    saving: "Save 10%" },
  { id: "one-off",     label: "One-off clean",    badge: null,         saving: null },
];

const EXTRA_TASKS = [
  { id: "oven",     label: "Oven cleaning",    price: 15 },
  { id: "fridge",   label: "Inside fridge",    price: 10 },
  { id: "laundry",  label: "Laundry",          price: 12 },
  { id: "ironing",  label: "Ironing",          price: 15 },
  { id: "windows",  label: "Interior windows", price: 10 },
  { id: "cabinets", label: "Inside cabinets",  price: 8  },
];

const TIMES = ["08:00", "09:00", "10:00", "11:00", "13:00", "14:00", "15:00", "16:00"];
const STEPS = ["Service & Frequency", "Your Home", "Date & Time", "Address & Access", "Review"];

/* ── pricing ── */
function getDuration(bedrooms: number) {
  return [2.5, 3, 3.5, 4, 5][Math.min(bedrooms - 1, 4)];
}
function calcPrice(svcId: string, freq: string, beds: number, extras: string[]) {
  const svc = SERVICE_TYPES.find(s => s.id === svcId)!;
  let base = svc.rate * getDuration(beds);
  if (freq === "weekly")      base *= 0.80;
  if (freq === "fortnightly") base *= 0.90;
  return Math.round(base + extras.reduce((s, e) => s + (EXTRA_TASKS.find(t => t.id === e)?.price ?? 0), 0));
}

/* ── Counter ── */
function Counter({ label, value, onChange, min = 1, max = 8 }: { label: string; value: number; onChange: (n: number) => void; min?: number; max?: number }) {
  return (
    <div className="flex items-center justify-between py-1">
      <D className="font-semibold text-sm text-foreground">{label}</D>
      <div className="flex items-center gap-4">
        <button
          onClick={() => onChange(Math.max(min, value - 1))}
          disabled={value <= min}
          className="w-9 h-9 rounded-full border-2 border-border flex items-center justify-center text-foreground disabled:opacity-30 hover:border-primary active:scale-95 transition-all"
        >
          <Minus className="w-4 h-4" />
        </button>
        <D className="text-xl font-bold w-5 text-center text-foreground">{value}</D>
        <button
          onClick={() => onChange(Math.min(max, value + 1))}
          disabled={value >= max}
          className="w-9 h-9 rounded-full flex items-center justify-center text-white disabled:opacity-30 active:scale-95 transition-all"
          style={{ background: value >= max ? "#ccc" : "#059467" }}
        >
          <Plus className="w-4 h-4" />
        </button>
      </div>
    </div>
  );
}

/* ── Main page ── */
export default function Book() {
  const [, setLocation] = useLocation();
  const { isAuthenticated, isLoading: authLoading } = useAuth();
  const { toast } = useToast();
  const createBooking = useCreateBooking();

  const [step, setStep] = useState(0);
  const [serviceType, setServiceType] = useState("regular");
  const [frequency, setFrequency] = useState("weekly");
  const [bedrooms, setBedrooms] = useState(2);
  const [bathrooms, setBathrooms] = useState(1);
  const [extraTasks, setExtraTasks] = useState<string[]>([]);
  const [date, setDate] = useState<Date | undefined>();
  const [time, setTime] = useState("09:00");
  const [address, setAddress] = useState("");
  const [postcode, setPostcode] = useState("");
  const [instructions, setInstructions] = useState("");
  const [keyHolding, setKeyHolding] = useState(false);
  const [submitted, setSubmitted] = useState(false);

  const price    = calcPrice(serviceType, frequency, bedrooms, extraTasks);
  const duration = getDuration(bedrooms);

  const canNext = () => {
    if (step === 2) return !!date;
    if (step === 3) return address.trim().length >= 5 && postcode.trim().length >= 3;
    return true;
  };

  const toggleExtra = (id: string) =>
    setExtraTasks(prev => prev.includes(id) ? prev.filter(e => e !== id) : [...prev, id]);

  const handleSubmit = async () => {
    if (!isAuthenticated) { window.location.href = "/login"; return; }
    if (!date) return;
    const [h, m] = time.split(":");
    const finalDate = new Date(date);
    finalDate.setHours(+h, +m, 0, 0);
    try {
      await createBooking.mutateAsync({
        serviceType, frequency, bedrooms, bathrooms, extraTasks, keyHolding,
        date: finalDate, durationHours: Math.round(duration),
        address: `${address}, ${postcode}`, postcode,
        instructions: instructions || null,
        price,
      });
      setSubmitted(true);
    } catch (err: any) {
      toast({ title: "Booking failed", description: err.message, variant: "destructive" });
    }
  };

  /* ── Success ── */
  if (submitted) {
    return (
      <div className="min-h-screen bg-background flex flex-col">
        <AppHeader />
        <div className="flex-1 flex flex-col items-center justify-center px-6 text-center">
          <motion.div initial={{ scale: 0 }} animate={{ scale: 1 }} transition={{ type: "spring", damping: 12 }}>
            <div className="w-28 h-28 rounded-full flex items-center justify-center mx-auto mb-6" style={{ background: "#05946720" }}>
              <CheckCircle2 className="w-16 h-16 text-primary" />
            </div>
          </motion.div>
          <D className="text-2xl font-bold text-foreground block mb-2">Booking Confirmed!</D>
          <p className="text-muted-foreground text-sm mb-8 max-w-xs leading-relaxed">
            Your cleaner is scheduled. We will be in touch to confirm the details.
          </p>
          <Button
            className="w-full h-14 rounded-xl font-bold text-base"
            style={{ background: "#059467", fontFamily: "var(--font-display)" }}
            onClick={() => setLocation("/dashboard")}
            data-testid="button-view-bookings"
          >
            View my bookings
          </Button>
        </div>
        <BottomNav />
      </div>
    );
  }

  if (authLoading) return <div className="min-h-screen flex items-center justify-center"><Loader2 className="w-8 h-8 animate-spin text-primary" /></div>;

  return (
    <div className="min-h-screen bg-background flex flex-col">
      <AppHeader />

      {/* Step header */}
      <div className="bg-white border-b border-border px-5 py-4 shrink-0">
        <div className="flex items-center gap-3 mb-3">
          <button
            onClick={() => setStep(s => Math.max(0, s - 1))}
            disabled={step === 0}
            className="disabled:opacity-30 text-muted-foreground w-8 h-8 rounded-full flex items-center justify-center hover:bg-muted transition-colors"
            data-testid="button-back"
          >
            <ChevronLeft className="w-5 h-5" />
          </button>
          <div className="flex-1">
            <D className="font-bold text-lg text-foreground">{STEPS[step]}</D>
          </div>
          <span className="text-xs font-semibold text-muted-foreground" style={{ fontFamily: "var(--font-display)" }}>
            {step + 1} / {STEPS.length}
          </span>
        </div>
        <div className="flex gap-1.5">
          {STEPS.map((_, i) => (
            <div key={i} className="flex-1 h-1.5 rounded-full bg-muted overflow-hidden">
              <div
                className="h-full rounded-full transition-all duration-500"
                style={{ width: i <= step ? "100%" : "0%", background: "#059467" }}
              />
            </div>
          ))}
        </div>
      </div>

      {/* Login nudge */}
      {!isAuthenticated && (
        <div className="mx-5 mt-4 flex items-start gap-3 rounded-xl p-4 border" style={{ background: "#05946710", borderColor: "#05946730" }}>
          <AlertCircle className="w-5 h-5 text-primary shrink-0 mt-0.5" />
          <div className="flex-1">
            <D className="text-sm text-foreground font-semibold block">You are not logged in</D>
            <p className="text-xs text-muted-foreground mt-0.5">You will need to log in to confirm your booking.</p>
          </div>
          <button className="text-xs font-bold text-primary" onClick={() => window.location.href = "/login"}>Login</button>
        </div>
      )}

      {/* Step content */}
      <main className="flex-1 overflow-y-auto pb-48">
        <div className="px-5 py-6">
          <AnimatePresence mode="wait">

            {/* Step 0 */}
            {step === 0 && (
              <motion.div key="s0" initial={{ opacity: 0, x: 20 }} animate={{ opacity: 1, x: 0 }} exit={{ opacity: 0, x: -20 }}>
                <p className="text-muted-foreground text-sm mb-5">What kind of clean do you need?</p>
                <div className="space-y-3 mb-6">
                  {SERVICE_TYPES.map(s => (
                    <button
                      key={s.id}
                      onClick={() => setServiceType(s.id)}
                      data-testid={`service-${s.id}`}
                      className="w-full text-left p-5 rounded-2xl border-2 transition-all bg-white"
                      style={{ borderColor: serviceType === s.id ? "#059467" : "#e5e7eb", background: serviceType === s.id ? "#05946708" : "#fff" }}
                    >
                      <div className="flex items-center justify-between">
                        <div>
                          <D className="font-bold text-foreground block">{s.label}</D>
                          <p className="text-muted-foreground text-sm mt-0.5">{s.desc}</p>
                        </div>
                        <div
                          className="w-5 h-5 rounded-full border-2 flex items-center justify-center shrink-0"
                          style={{ borderColor: serviceType === s.id ? "#059467" : "#d1d5db", background: serviceType === s.id ? "#059467" : "transparent" }}
                        >
                          {serviceType === s.id && <div className="w-2 h-2 rounded-full bg-white" />}
                        </div>
                      </div>
                    </button>
                  ))}
                </div>

                <D className="text-sm font-bold text-foreground block mb-3">How often?</D>
                <div className="space-y-2">
                  {FREQUENCIES.map(f => (
                    <button
                      key={f.id}
                      onClick={() => setFrequency(f.id)}
                      data-testid={`frequency-${f.id}`}
                      className="w-full text-left px-5 py-4 rounded-2xl border-2 flex items-center justify-between bg-white transition-all"
                      style={{ borderColor: frequency === f.id ? "#059467" : "#e5e7eb", background: frequency === f.id ? "#05946708" : "#fff" }}
                    >
                      <div className="flex items-center gap-3">
                        <div
                          className="w-4 h-4 rounded-full border-2 flex items-center justify-center"
                          style={{ borderColor: frequency === f.id ? "#059467" : "#d1d5db", background: frequency === f.id ? "#059467" : "transparent" }}
                        >
                          {frequency === f.id && <div className="w-1.5 h-1.5 rounded-full bg-white" />}
                        </div>
                        <D className="font-semibold text-sm text-foreground">{f.label}</D>
                        {f.badge && (
                          <span className="text-[10px] font-bold px-2 py-0.5 rounded-full text-white" style={{ background: "#059467" }}>{f.badge}</span>
                        )}
                      </div>
                      {f.saving && (
                        <D className="text-xs font-bold" style={{ color: "#059467" }}>{f.saving}</D>
                      )}
                    </button>
                  ))}
                </div>
              </motion.div>
            )}

            {/* Step 1 */}
            {step === 1 && (
              <motion.div key="s1" initial={{ opacity: 0, x: 20 }} animate={{ opacity: 1, x: 0 }} exit={{ opacity: 0, x: -20 }}>
                <p className="text-muted-foreground text-sm mb-5">Tell us about your home so we can estimate time and price.</p>
                <div className="bg-white border border-border rounded-2xl p-5 mb-5 space-y-5">
                  <Counter label="Bedrooms"  value={bedrooms}  onChange={setBedrooms}  min={1} max={7} />
                  <div className="h-px bg-border" />
                  <Counter label="Bathrooms" value={bathrooms} onChange={setBathrooms} min={1} max={5} />
                </div>

                <div className="rounded-2xl p-4 mb-5 flex items-center justify-between" style={{ background: "#05946710" }}>
                  <div>
                    <D className="text-sm font-bold text-foreground block">Estimated clean duration</D>
                    <p className="text-muted-foreground text-xs mt-0.5">{bedrooms} bed · {bathrooms} bath</p>
                  </div>
                  <D className="text-2xl font-bold" style={{ color: "#059467" }}>{duration}h</D>
                </div>

                <D className="text-sm font-bold text-foreground block mb-3">
                  Extra tasks <span className="font-normal text-muted-foreground">(optional)</span>
                </D>
                <div className="grid grid-cols-2 gap-2">
                  {EXTRA_TASKS.map(task => {
                    const on = extraTasks.includes(task.id);
                    return (
                      <button
                        key={task.id}
                        onClick={() => toggleExtra(task.id)}
                        data-testid={`extra-${task.id}`}
                        className="text-left p-4 rounded-2xl border-2 bg-white transition-all"
                        style={{ borderColor: on ? "#059467" : "#e5e7eb", background: on ? "#05946708" : "#fff" }}
                      >
                        <div className="flex items-start justify-between gap-2">
                          <div>
                            <D className="font-semibold text-sm text-foreground block leading-tight">{task.label}</D>
                            <p className="text-xs text-muted-foreground mt-0.5">+£{task.price}</p>
                          </div>
                          <div
                            className="w-4 h-4 rounded border-2 flex items-center justify-center shrink-0 mt-0.5"
                            style={{ borderColor: on ? "#059467" : "#d1d5db", background: on ? "#059467" : "transparent" }}
                          >
                            {on && <CheckCircle2 className="w-3 h-3 text-white" />}
                          </div>
                        </div>
                      </button>
                    );
                  })}
                </div>
              </motion.div>
            )}

            {/* Step 2 */}
            {step === 2 && (
              <motion.div key="s2" initial={{ opacity: 0, x: 20 }} animate={{ opacity: 1, x: 0 }} exit={{ opacity: 0, x: -20 }}>
                <Label className="text-sm font-bold mb-3 block" style={{ fontFamily: "var(--font-display)" }}>First clean date</Label>
                <div className="bg-white border border-border rounded-2xl p-3 flex justify-center mb-5">
                  <Calendar
                    mode="single"
                    selected={date}
                    onSelect={setDate}
                    disabled={(d) => d < new Date(new Date().setHours(0, 0, 0, 0))}
                  />
                </div>

                <Label className="text-sm font-bold mb-3 block" style={{ fontFamily: "var(--font-display)" }}>Preferred start time</Label>
                <div className="grid grid-cols-4 gap-2">
                  {TIMES.map(t => (
                    <button
                      key={t}
                      onClick={() => setTime(t)}
                      data-testid={`time-${t}`}
                      className="h-11 rounded-xl border-2 text-sm font-semibold transition-all"
                      style={{
                        borderColor: time === t ? "#059467" : "#e5e7eb",
                        background: time === t ? "#059467" : "#fff",
                        color: time === t ? "#fff" : "#374151",
                        fontFamily: "var(--font-display)",
                      }}
                    >
                      {t}
                    </button>
                  ))}
                </div>
              </motion.div>
            )}

            {/* Step 3 */}
            {step === 3 && (
              <motion.div key="s3" initial={{ opacity: 0, x: 20 }} animate={{ opacity: 1, x: 0 }} exit={{ opacity: 0, x: -20 }}>
                <div className="space-y-5">
                  <div>
                    <Label htmlFor="address" className="text-sm font-bold mb-2 block" style={{ fontFamily: "var(--font-display)" }}>Street address</Label>
                    <Textarea
                      id="address"
                      placeholder="e.g. 12 Baker Street, London"
                      className="resize-none rounded-xl h-20 bg-white border-2 text-base"
                      value={address}
                      onChange={(e) => setAddress(e.target.value)}
                      data-testid="input-address"
                    />
                  </div>
                  <div>
                    <Label htmlFor="postcode" className="text-sm font-bold mb-2 block" style={{ fontFamily: "var(--font-display)" }}>Postcode</Label>
                    <input
                      id="postcode"
                      type="text"
                      placeholder="e.g. NW1 6XE"
                      className="w-full h-11 px-4 rounded-xl border-2 border-input bg-white text-base focus:outline-none uppercase"
                      style={{ fontFamily: "var(--font-sans)" }}
                      value={postcode}
                      onChange={(e) => setPostcode(e.target.value.toUpperCase())}
                      data-testid="input-postcode"
                    />
                  </div>
                  <div>
                    <Label htmlFor="instructions" className="text-sm font-bold mb-2 block" style={{ fontFamily: "var(--font-display)" }}>
                      Access instructions <span className="font-normal text-muted-foreground">(optional)</span>
                    </Label>
                    <Textarea
                      id="instructions"
                      placeholder="e.g. Key under the mat, entry code is 1234..."
                      className="resize-none rounded-xl h-28 bg-white border-2 text-base"
                      value={instructions}
                      onChange={(e) => setInstructions(e.target.value)}
                      data-testid="input-instructions"
                    />
                  </div>

                  <div className="bg-white border border-border rounded-2xl p-4 flex items-start gap-4">
                    <Checkbox
                      id="keyholding"
                      checked={keyHolding}
                      onCheckedChange={(v) => setKeyHolding(!!v)}
                      className="mt-0.5"
                      data-testid="checkbox-keyholding"
                    />
                    <label htmlFor="keyholding" className="flex-1 cursor-pointer">
                      <D className="font-bold text-sm text-foreground block">Spare key holding</D>
                      <p className="text-xs text-muted-foreground mt-0.5 leading-relaxed">
                        We securely hold a spare key so you never need to be home during the clean. Completely free of charge.
                      </p>
                    </label>
                  </div>
                </div>
              </motion.div>
            )}

            {/* Step 4 – Review */}
            {step === 4 && (
              <motion.div key="s4" initial={{ opacity: 0, x: 20 }} animate={{ opacity: 1, x: 0 }} exit={{ opacity: 0, x: -20 }}>
                <div className="bg-white border border-border rounded-2xl overflow-hidden mb-5 shadow-sm">
                  <div className="px-5 py-4 border-b border-border" style={{ background: "#05946710" }}>
                    <D className="font-bold text-foreground">Booking summary</D>
                  </div>
                  <div className="divide-y divide-border">
                    {[
                      ["Service",   SERVICE_TYPES.find(s => s.id === serviceType)?.label],
                      ["Frequency", FREQUENCIES.find(f => f.id === frequency)?.label],
                      ["Home size", `${bedrooms} bed · ${bathrooms} bath`],
                      ["Duration",  `~${duration} hours`],
                      ["Date",      date ? format(date, "EEE d MMM yyyy") : "—"],
                      ["Time",      time],
                      ["Address",   address + (postcode ? `, ${postcode}` : "")],
                      ...(keyHolding ? [["Key holding", "Yes – spare key held securely"]] : []),
                    ].map(([label, val]) => (
                      <div key={label as string} className="px-5 py-3.5 flex justify-between gap-4">
                        <span className="text-muted-foreground text-sm shrink-0">{label}</span>
                        <span className="font-semibold text-sm text-right text-foreground">{val as string}</span>
                      </div>
                    ))}
                    {extraTasks.length > 0 && (
                      <div className="px-5 py-4">
                        <span className="text-muted-foreground text-sm block mb-2">Extras</span>
                        <div className="flex flex-wrap gap-1.5">
                          {extraTasks.map(id => {
                            const task = EXTRA_TASKS.find(t => t.id === id)!;
                            return (
                              <span
                                key={id}
                                className="text-xs font-semibold px-2.5 py-1 rounded-full"
                                style={{ background: "#05946718", color: "#059467" }}
                              >
                                {task.label} +£{task.price}
                              </span>
                            );
                          })}
                        </div>
                      </div>
                    )}
                  </div>
                  <div
                    className="px-5 py-4 flex items-center justify-between border-t border-border"
                    style={{ background: "#05946710" }}
                  >
                    <div>
                      <D className="font-bold text-lg text-foreground block">Total</D>
                      <p className="text-xs text-muted-foreground">{frequency !== "one-off" ? "Per clean" : "One-off"}</p>
                    </div>
                    <D className="font-bold text-4xl" style={{ color: "#059467" }}>£{price}</D>
                  </div>
                </div>
                <p className="text-center text-xs text-muted-foreground leading-relaxed">
                  Your card is billed only after the clean is complete.<br />No contracts. Cancel anytime.
                </p>
              </motion.div>
            )}

          </AnimatePresence>
        </div>
      </main>

      {/* Bottom CTA bar */}
      <div
        className="bg-white border-t border-border px-5 pt-4 fixed bottom-0 left-0 right-0 z-40"
        style={{ paddingBottom: "calc(env(safe-area-inset-bottom) + 5.5rem)" }}
      >
        <div className="flex items-center justify-between mb-3">
          <div>
            <p className="text-xs text-muted-foreground">Estimated total</p>
            <D className="font-bold text-xl" style={{ color: "#059467" }}>£{price}</D>
          </div>
          <p className="text-xs text-muted-foreground">{duration}h · {bedrooms} bed</p>
        </div>

        {step < STEPS.length - 1 ? (
          <button
            onClick={() => canNext() && setStep(s => s + 1)}
            disabled={!canNext()}
            className="w-full h-13 rounded-xl font-bold text-base text-white flex items-center justify-center gap-2 transition-opacity disabled:opacity-40"
            style={{ background: "#059467", fontFamily: "var(--font-display)", height: "3.25rem" }}
            data-testid="button-continue"
          >
            Continue <ArrowRight className="w-5 h-5" />
          </button>
        ) : (
          <button
            onClick={handleSubmit}
            disabled={createBooking.isPending}
            className="w-full h-13 rounded-xl font-bold text-base text-white flex items-center justify-center gap-2 transition-opacity disabled:opacity-60"
            style={{ background: "#059467", fontFamily: "var(--font-display)", height: "3.25rem" }}
            data-testid="button-confirm"
          >
            {createBooking.isPending
              ? <><Loader2 className="w-5 h-5 animate-spin mr-2" /> Confirming...</>
              : "Confirm Booking"}
          </button>
        )}
      </div>

      <BottomNav />
    </div>
  );
}
