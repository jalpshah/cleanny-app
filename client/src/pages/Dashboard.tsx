import { useState, useEffect } from "react";
import { BottomNav } from "@/components/layout/BottomNav";
import { AppHeader } from "@/components/layout/AppHeader";
import { useAuth } from "@/hooks/use-auth";
import { useBookings, useCancelBooking } from "@/hooks/use-bookings";
import { useMutation, useQuery } from "@tanstack/react-query";
import { queryClient, apiRequest } from "@/lib/queryClient";
import { format } from "date-fns";
import {
  Loader2, Calendar, MapPin, Clock, XCircle, Plus, Sparkles,
  Key, User, Star, RotateCcw, Gift, CreditCard,
} from "lucide-react";
import { Button } from "@/components/ui/button";
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs";
import {
  AlertDialog, AlertDialogAction, AlertDialogCancel, AlertDialogContent,
  AlertDialogDescription, AlertDialogFooter, AlertDialogHeader, AlertDialogTitle, AlertDialogTrigger,
} from "@/components/ui/alert-dialog";
import {
  Dialog, DialogContent, DialogHeader, DialogTitle,
} from "@/components/ui/dialog";
import { Calendar as CalendarPicker } from "@/components/ui/calendar";
import { useToast } from "@/hooks/use-toast";
import { Link } from "wouter";
import type { Booking, Review } from "@shared/schema";

/* ── helpers ── */
const D = (props: React.HTMLAttributes<HTMLSpanElement>) => (
  <span {...props} style={{ fontFamily: "var(--font-display)", ...props.style }} />
);

const FREQ_LABEL: Record<string, string> = {
  weekly: "Every week", fortnightly: "Every 2 weeks", "one-off": "One-off",
};

const STATUS_STYLE: Record<string, { bg: string; text: string; dot: string }> = {
  pending:   { bg: "bg-amber-50",  text: "text-amber-700",  dot: "bg-amber-400"  },
  confirmed: { bg: "bg-blue-50",   text: "text-blue-700",   dot: "bg-blue-400"   },
  completed: { bg: "bg-green-50",  text: "text-green-700",  dot: "bg-green-400"  },
  cancelled: { bg: "bg-gray-50",   text: "text-gray-500",   dot: "bg-gray-300"   },
};

const TIMES = ["08:00", "09:00", "10:00", "11:00", "13:00", "14:00", "15:00", "16:00"];

/* ── Review Dialog ── */
function ReviewDialog({ booking, onClose }: { booking: Booking; onClose: () => void }) {
  const [rating, setRating] = useState(0);
  const [hover, setHover] = useState(0);
  const [comment, setComment] = useState("");
  const { toast } = useToast();

  const submit = useMutation({
    mutationFn: () =>
      apiRequest("POST", `/api/bookings/${booking.id}/review`, {
        bookingId: booking.id,
        cleanerId: booking.cleanerId,
        rating,
        comment: comment || null,
      }),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ["/api/bookings"] });
      toast({ title: "Thank you for your review!" });
      onClose();
    },
    onError: (err: any) => toast({ title: "Error", description: err.message, variant: "destructive" }),
  });

  return (
    <div className="space-y-5">
      <div>
        <p className="text-sm text-muted-foreground mb-1">
          {booking.cleanerName ? `How was ${booking.cleanerName}?` : "How was your clean?"}
        </p>
        <div className="flex gap-2 mt-3">
          {[1,2,3,4,5].map(s => (
            <button
              key={s}
              onClick={() => setRating(s)}
              onMouseEnter={() => setHover(s)}
              onMouseLeave={() => setHover(0)}
              className="p-1 transition-transform active:scale-90"
              data-testid={`star-${s}`}
            >
              <Star
                className={`w-9 h-9 transition-colors ${
                  s <= (hover || rating) ? "fill-yellow-400 text-yellow-400" : "text-muted-foreground/30"
                }`}
              />
            </button>
          ))}
        </div>
      </div>
      <div>
        <p className="text-xs font-semibold text-muted-foreground mb-1">Add a comment (optional)</p>
        <textarea
          value={comment}
          onChange={e => setComment(e.target.value)}
          className="w-full rounded-xl border border-border px-4 py-3 text-sm bg-muted/30 resize-none focus:outline-none focus:ring-2 focus:ring-primary/30"
          rows={3}
          placeholder="Tell us about your experience..."
          data-testid="input-review-comment"
        />
      </div>
      <Button
        disabled={!rating || submit.isPending}
        onClick={() => submit.mutate()}
        className="w-full h-12 rounded-xl font-bold"
        style={{ background: "#059467", fontFamily: "var(--font-display)" }}
        data-testid="button-submit-review"
      >
        {submit.isPending ? <Loader2 className="w-4 h-4 animate-spin" /> : "Submit review"}
      </Button>
    </div>
  );
}

/* ── Reschedule Dialog ── */
function RescheduleDialog({ booking, onClose }: { booking: Booking; onClose: () => void }) {
  const [date, setDate] = useState<Date | undefined>();
  const [time, setTime] = useState("09:00");
  const { toast } = useToast();

  const reschedule = useMutation({
    mutationFn: () => {
      if (!date) throw new Error("Please select a date");
      const [h, m] = time.split(":");
      const d = new Date(date);
      d.setHours(+h, +m, 0, 0);
      return apiRequest("POST", `/api/bookings/${booking.id}/reschedule`, { date: d.toISOString() });
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ["/api/bookings"] });
      toast({ title: "Booking rescheduled" });
      onClose();
    },
    onError: (err: any) => toast({ title: "Error", description: err.message, variant: "destructive" }),
  });

  return (
    <div className="space-y-4">
      <p className="text-sm text-muted-foreground">Choose a new date and time for your clean.</p>
      <div className="rounded-2xl border border-border overflow-hidden">
        <CalendarPicker
          mode="single"
          selected={date}
          onSelect={setDate}
          disabled={(d) => d < new Date()}
          className="w-full"
        />
      </div>
      <div>
        <p className="text-xs font-semibold text-muted-foreground mb-2">Preferred time</p>
        <div className="grid grid-cols-4 gap-2">
          {TIMES.map(t => (
            <button
              key={t}
              onClick={() => setTime(t)}
              className={`h-9 rounded-xl text-xs font-semibold border transition-all ${
                time === t
                  ? "text-white border-primary"
                  : "border-border text-muted-foreground"
              }`}
              style={time === t ? { background: "#059467" } : {}}
            >
              {t}
            </button>
          ))}
        </div>
      </div>
      <Button
        disabled={!date || reschedule.isPending}
        onClick={() => reschedule.mutate()}
        className="w-full h-12 rounded-xl font-bold"
        style={{ background: "#059467", fontFamily: "var(--font-display)" }}
        data-testid="button-confirm-reschedule"
      >
        {reschedule.isPending ? <Loader2 className="w-4 h-4 animate-spin" /> : "Confirm new date"}
      </Button>
    </div>
  );
}

/* ── Booking Card ── */
function BookingCard({ booking, onCancel }: { booking: Booking; onCancel: (id: number) => void }) {
  const [reviewOpen, setReviewOpen] = useState(false);
  const [rescheduleOpen, setRescheduleOpen] = useState(false);

  const { data: existingReview } = useQuery<Review>({
    queryKey: ["/api/bookings", booking.id, "review"],
    queryFn: () =>
      fetch(`/api/bookings/${booking.id}/review`).then(r => {
        if (r.status === 404) return null;
        return r.json();
      }),
    enabled: booking.status === "completed",
    retry: false,
  });

  const st = STATUS_STYLE[booking.status] || STATUS_STYLE.pending;

  return (
    <div
      className="bg-white border border-border rounded-2xl overflow-hidden shadow-sm"
      data-testid={`card-booking-${booking.id}`}
    >
      {/* Header */}
      <div className="px-5 py-4 flex items-start justify-between gap-3 border-b border-border">
        <div>
          <div className="flex items-center gap-2 flex-wrap mb-1">
            <D className="font-bold text-foreground capitalize">{booking.serviceType} Cleaning</D>
            <span className={`inline-flex items-center gap-1 text-[11px] font-semibold px-2 py-0.5 rounded-full ${st.bg} ${st.text}`}>
              <span className={`w-1.5 h-1.5 rounded-full ${st.dot}`} />
              {booking.status.charAt(0).toUpperCase() + booking.status.slice(1)}
            </span>
          </div>
          <p className="text-xs text-muted-foreground">
            {FREQ_LABEL[booking.frequency] || booking.frequency} · #{booking.id}
            {booking.price ? ` · £${booking.price}` : ""}
          </p>
        </div>
        {["pending", "confirmed"].includes(booking.status) && (
          <AlertDialog>
            <AlertDialogTrigger asChild>
              <button
                className="text-muted-foreground hover:text-destructive transition-colors mt-1 shrink-0"
                data-testid={`button-cancel-${booking.id}`}
              >
                <XCircle className="w-5 h-5" />
              </button>
            </AlertDialogTrigger>
            <AlertDialogContent className="rounded-2xl mx-4">
              <AlertDialogHeader>
                <AlertDialogTitle>Cancel this booking?</AlertDialogTitle>
                <AlertDialogDescription>
                  This will cancel your {booking.serviceType} clean on {format(new Date(booking.date), "d MMM")}. This action cannot be undone.
                </AlertDialogDescription>
              </AlertDialogHeader>
              <AlertDialogFooter>
                <AlertDialogCancel className="rounded-xl">Keep it</AlertDialogCancel>
                <AlertDialogAction
                  onClick={() => onCancel(booking.id)}
                  className="bg-destructive text-destructive-foreground rounded-xl"
                >
                  Yes, cancel
                </AlertDialogAction>
              </AlertDialogFooter>
            </AlertDialogContent>
          </AlertDialog>
        )}
      </div>

      {/* Details */}
      <div className="px-5 py-4 space-y-3">
        <div className="flex items-center gap-3 text-sm">
          <Calendar className="w-4 h-4 text-primary shrink-0" />
          <span>
            <span className="font-semibold">{format(new Date(booking.date), "EEE d MMM yyyy")}</span>
            <span className="text-muted-foreground ml-2">at {format(new Date(booking.date), "h:mm a")}</span>
          </span>
        </div>
        <div className="flex items-center gap-3 text-sm">
          <Clock className="w-4 h-4 text-primary shrink-0" />
          <span className="font-semibold">{booking.durationHours}h clean</span>
          <span className="text-muted-foreground">{booking.bedrooms} bed · {booking.bathrooms} bath</span>
        </div>
        <div className="flex items-start gap-3 text-sm">
          <MapPin className="w-4 h-4 text-primary shrink-0 mt-0.5" />
          <span className="leading-snug text-foreground">{booking.address}</span>
        </div>
        {booking.keyHolding && (
          <div className="flex items-center gap-3 text-sm">
            <Key className="w-4 h-4 text-primary shrink-0" />
            <span className="text-muted-foreground">Key holding active</span>
          </div>
        )}
        {booking.cleanerName && (
          <div className="flex items-center gap-3 text-sm">
            <User className="w-4 h-4 text-primary shrink-0" />
            <span className="font-medium">{booking.cleanerName}</span>
            <span className="text-muted-foreground text-xs">assigned</span>
          </div>
        )}
      </div>

      {booking.extraTasks && booking.extraTasks.length > 0 && (
        <div className="px-5 pb-3">
          <div className="flex flex-wrap gap-1.5">
            {(booking.extraTasks as string[]).map(t => (
              <span key={t} className="text-xs font-medium px-2.5 py-1 rounded-full capitalize" style={{ background: "#05946718", color: "#059467" }}>
                {t.replace("_", " ")}
              </span>
            ))}
          </div>
        </div>
      )}

      {booking.instructions && (
        <div className="px-5 pb-3">
          <p className="text-sm bg-muted/40 rounded-xl px-4 py-3 leading-snug">{booking.instructions}</p>
        </div>
      )}

      {/* Actions */}
      <div className="px-5 pb-4 flex gap-4 flex-wrap">
        {booking.status === "pending" && booking.price && (
          <Link href={`/payment?bookingId=${booking.id}`}>
            <button
              className="flex items-center gap-1.5 text-xs font-bold text-white px-3 py-1.5 rounded-xl"
              style={{ background: "#059467" }}
              data-testid={`button-pay-${booking.id}`}
            >
              <CreditCard className="w-3.5 h-3.5" />Pay £{booking.price}
            </button>
          </Link>
        )}
        {["pending", "confirmed"].includes(booking.status) && (
          <button
            onClick={() => setRescheduleOpen(true)}
            className="flex items-center gap-1.5 text-xs font-semibold text-primary"
            data-testid={`button-reschedule-${booking.id}`}
          >
            <RotateCcw className="w-3.5 h-3.5" />Reschedule
          </button>
        )}
        {booking.status === "completed" && !existingReview && (
          <button
            onClick={() => setReviewOpen(true)}
            className="flex items-center gap-1.5 text-xs font-semibold text-amber-600"
            data-testid={`button-review-${booking.id}`}
          >
            <Star className="w-3.5 h-3.5" />Leave a review
          </button>
        )}
        {booking.status === "completed" && existingReview && (
          <div className="flex items-center gap-1 text-xs text-muted-foreground">
            <Star className="w-3.5 h-3.5 fill-yellow-400 text-yellow-400" />
            <span>Reviewed · {existingReview.rating}/5</span>
          </div>
        )}
      </div>

      {/* Reschedule dialog */}
      <Dialog open={rescheduleOpen} onOpenChange={setRescheduleOpen}>
        <DialogContent className="rounded-2xl mx-4 max-w-sm max-h-[90vh] overflow-y-auto">
          <DialogHeader>
            <DialogTitle style={{ fontFamily: "var(--font-display)" }}>Reschedule booking</DialogTitle>
          </DialogHeader>
          <RescheduleDialog booking={booking} onClose={() => setRescheduleOpen(false)} />
        </DialogContent>
      </Dialog>

      {/* Review dialog */}
      <Dialog open={reviewOpen} onOpenChange={setReviewOpen}>
        <DialogContent className="rounded-2xl mx-4 max-w-sm">
          <DialogHeader>
            <DialogTitle style={{ fontFamily: "var(--font-display)" }}>Rate your clean</DialogTitle>
          </DialogHeader>
          <ReviewDialog booking={booking} onClose={() => setReviewOpen(false)} />
        </DialogContent>
      </Dialog>
    </div>
  );
}

/* ══════════════════════════════════════════════════════
   Main Page
══════════════════════════════════════════════════════ */
export default function Dashboard() {
  const { user, isAuthenticated, isLoading: authLoading } = useAuth();
  const { data: bookings, isLoading: bookingsLoading } = useBookings();
  const cancelBooking = useCancelBooking();
  const { toast } = useToast();

  useEffect(() => {
    if (!authLoading && !isAuthenticated) window.location.href = "/login";
  }, [authLoading, isAuthenticated]);

  if (authLoading || !isAuthenticated) {
    return <div className="min-h-screen flex items-center justify-center bg-background"><Loader2 className="w-8 h-8 animate-spin text-primary" /></div>;
  }

  const handleCancel = async (id: number) => {
    try {
      await cancelBooking.mutateAsync(id);
      toast({ title: "Booking cancelled" });
    } catch (err: any) {
      toast({ title: "Failed to cancel", description: err.message, variant: "destructive" });
    }
  };

  const now = new Date(new Date().setHours(0, 0, 0, 0));
  const upcoming = bookings?.filter(b => ["pending", "confirmed"].includes(b.status) && new Date(b.date) >= now) ?? [];
  const past     = bookings?.filter(b => !upcoming.includes(b)) ?? [];

  const completedCount = bookings?.filter(b => b.status === "completed").length ?? 0;
  const loyaltyPoints  = completedCount * 10;
  const loyaltyTier    = loyaltyPoints >= 100 ? "Gold" : loyaltyPoints >= 50 ? "Silver" : "Bronze";
  const tierColor      = loyaltyTier === "Gold" ? "#f59e0b" : loyaltyTier === "Silver" ? "#94a3b8" : "#cd7c42";

  return (
    <div className="min-h-screen bg-background flex flex-col">
      <AppHeader title="My Bookings" subtitle={`Hello, ${user?.firstName || "there"}`} />

      <main className="flex-1 overflow-y-auto app-content">
        <div className="px-5 py-5">

          {/* Loyalty strip */}
          {loyaltyPoints > 0 && (
            <div
              className="rounded-2xl px-4 py-3 mb-4 flex items-center gap-3"
              style={{ background: `${tierColor}15`, border: `1.5px solid ${tierColor}30` }}
            >
              <div className="w-9 h-9 rounded-xl flex items-center justify-center shrink-0" style={{ background: `${tierColor}25` }}>
                <Gift className="w-4 h-4" style={{ color: tierColor }} />
              </div>
              <div>
                <D className="font-bold text-sm" style={{ color: tierColor }}>{loyaltyTier} member · {loyaltyPoints} points</D>
                <p className="text-xs text-muted-foreground">{completedCount} clean{completedCount !== 1 ? "s" : ""} completed</p>
              </div>
            </div>
          )}

          <Button
            className="w-full h-12 rounded-xl font-bold text-base mb-5"
            style={{ background: "#059467", fontFamily: "var(--font-display)" }}
            asChild
            data-testid="button-book-new"
          >
            <Link href="/book"><Plus className="w-4 h-4 mr-2" />Book a New Clean</Link>
          </Button>

          <Tabs defaultValue="upcoming">
            <TabsList className="grid grid-cols-2 w-full mb-5 h-11 rounded-xl bg-muted p-1">
              <TabsTrigger value="upcoming" className="rounded-lg text-sm font-semibold data-[state=active]:bg-white data-[state=active]:shadow-sm">
                Upcoming ({upcoming.length})
              </TabsTrigger>
              <TabsTrigger value="past" className="rounded-lg text-sm font-semibold data-[state=active]:bg-white data-[state=active]:shadow-sm">
                Past
              </TabsTrigger>
            </TabsList>

            <TabsContent value="upcoming" className="outline-none">
              {bookingsLoading ? (
                <div className="py-16 flex justify-center"><Loader2 className="w-8 h-8 animate-spin text-primary" /></div>
              ) : upcoming.length === 0 ? (
                <div className="text-center py-16">
                  <div className="w-20 h-20 rounded-full flex items-center justify-center mx-auto mb-4" style={{ background: "#05946718" }}>
                    <Sparkles className="w-10 h-10 text-primary" />
                  </div>
                  <h3 className="text-lg font-bold text-foreground mb-2">No upcoming cleans</h3>
                  <p className="text-muted-foreground text-sm mb-6">Book your first clean to get started.</p>
                  <Button asChild className="rounded-xl h-12 font-bold" style={{ background: "#059467", fontFamily: "var(--font-display)" }}>
                    <Link href="/book" data-testid="button-book-first">Find a cleaner</Link>
                  </Button>
                </div>
              ) : (
                <div className="space-y-4">
                  {upcoming.map(b => <BookingCard key={b.id} booking={b} onCancel={handleCancel} />)}
                </div>
              )}
            </TabsContent>

            <TabsContent value="past" className="outline-none">
              {bookingsLoading ? (
                <div className="py-16 flex justify-center"><Loader2 className="w-8 h-8 animate-spin text-primary" /></div>
              ) : past.length === 0 ? (
                <div className="text-center py-16 text-muted-foreground text-sm">No past bookings yet.</div>
              ) : (
                <div className="space-y-4 opacity-90">
                  {past.map(b => <BookingCard key={b.id} booking={b} onCancel={handleCancel} />)}
                </div>
              )}
            </TabsContent>
          </Tabs>
        </div>
      </main>

      <BottomNav />
    </div>
  );
}
