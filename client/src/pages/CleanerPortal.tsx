import { useEffect, useState } from "react";
import { useQuery, useMutation } from "@tanstack/react-query";
import { queryClient, apiRequest } from "@/lib/queryClient";
import { useAuth } from "@/hooks/use-auth";
import { AppHeader } from "@/components/layout/AppHeader";
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs";
import { Button } from "@/components/ui/button";
import {
  Dialog, DialogContent, DialogHeader, DialogTitle,
} from "@/components/ui/dialog";
import type { Booking, Cleaner, Review } from "@shared/schema";
import { format, isToday, isFuture, isPast, differenceInMinutes } from "date-fns";
import {
  Loader2, MapPin, Calendar, Clock, CheckCircle2, LogIn, LogOut as LogOutIcon,
  Star, Briefcase, TrendingUp, AlertCircle, ThumbsUp, ThumbsDown,
  Phone, ChevronRight, User,
} from "lucide-react";
import { useToast } from "@/hooks/use-toast";
import { useLocation } from "wouter";

/* ── helpers ── */
const D = (props: React.HTMLAttributes<HTMLSpanElement>) => (
  <span {...props} style={{ fontFamily: "var(--font-display)", ...props.style }} />
);

const STATUS_STYLE: Record<string, { bg: string; text: string; label: string }> = {
  pending:   { bg: "bg-amber-50",  text: "text-amber-700",  label: "Pending"   },
  confirmed: { bg: "bg-blue-50",   text: "text-blue-700",   label: "Confirmed" },
  completed: { bg: "bg-green-50",  text: "text-green-700",  label: "Completed" },
  cancelled: { bg: "bg-gray-50",   text: "text-gray-500",   label: "Cancelled" },
};

function StarRow({ rating, size = "sm" }: { rating: number; size?: "sm" | "md" }) {
  const sz = size === "md" ? "w-5 h-5" : "w-3.5 h-3.5";
  return (
    <div className="flex gap-0.5">
      {[1,2,3,4,5].map(i => (
        <Star key={i} className={`${sz} ${i <= rating ? "fill-yellow-400 text-yellow-400" : "text-muted-foreground/30"}`} />
      ))}
    </div>
  );
}

/* ── Job Card ── */
function JobCard({ job, cleanerId, onRefresh }: { job: Booking; cleanerId: number; onRefresh: () => void }) {
  const { toast } = useToast();
  const [checkoutOpen, setCheckoutOpen] = useState(false);

  const accept = useMutation({
    mutationFn: () => apiRequest("POST", `/api/cleaner/jobs/${job.id}/accept`, {}),
    onSuccess: () => { onRefresh(); toast({ title: "Job accepted" }); },
    onError: (e: any) => toast({ title: "Error", description: e.message, variant: "destructive" }),
  });

  const decline = useMutation({
    mutationFn: () => apiRequest("POST", `/api/cleaner/jobs/${job.id}/decline`, {}),
    onSuccess: () => { onRefresh(); toast({ title: "Job declined" }); },
    onError: (e: any) => toast({ title: "Error", description: e.message, variant: "destructive" }),
  });

  const checkIn = useMutation({
    mutationFn: () => apiRequest("POST", `/api/cleaner/jobs/${job.id}/checkin`, {}),
    onSuccess: () => { onRefresh(); toast({ title: "Checked in — have a great clean!" }); },
    onError: (e: any) => toast({ title: "Error", description: e.message, variant: "destructive" }),
  });

  const checkOut = useMutation({
    mutationFn: () => apiRequest("POST", `/api/cleaner/jobs/${job.id}/checkout`, {}),
    onSuccess: () => { onRefresh(); setCheckoutOpen(false); toast({ title: "Checked out — job complete!" }); },
    onError: (e: any) => toast({ title: "Error", description: e.message, variant: "destructive" }),
  });

  const jobDate = new Date(job.date);
  const st = STATUS_STYLE[job.status] || STATUS_STYLE.pending;
  const isNow = isToday(jobDate);
  const canCheckIn  = job.jobAccepted && job.status === "confirmed" && !job.checkedInAt && isNow;
  const canCheckOut = job.status === "confirmed" && !!job.checkedInAt && !job.checkedOutAt;

  return (
    <div
      className={`bg-white border rounded-2xl overflow-hidden shadow-sm ${isNow ? "border-primary" : "border-border"}`}
      data-testid={`card-cleaner-job-${job.id}`}
    >
      {isNow && (
        <div className="px-4 py-2 text-xs font-bold text-white flex items-center gap-1.5" style={{ background: "#059467" }}>
          <AlertCircle className="w-3.5 h-3.5" />Today's job
        </div>
      )}

      <div className="px-4 pt-3 pb-2 border-b border-border flex items-start justify-between gap-3">
        <div>
          <D className="font-bold capitalize text-sm">{job.serviceType} Cleaning</D>
          <p className="text-xs text-muted-foreground">#{job.id} · {format(jobDate, "EEE d MMM")} at {format(jobDate, "h:mm a")}</p>
        </div>
        <span className={`text-[11px] font-semibold px-2 py-0.5 rounded-full shrink-0 ${st.bg} ${st.text}`}>{st.label}</span>
      </div>

      <div className="px-4 py-3 space-y-2">
        <div className="flex items-start gap-2 text-sm">
          <MapPin className="w-3.5 h-3.5 text-primary shrink-0 mt-0.5" />
          <span className="text-foreground">{job.address}</span>
        </div>
        <div className="flex items-center gap-4 text-xs text-muted-foreground">
          <span className="flex items-center gap-1"><Clock className="w-3 h-3" />{job.durationHours}h</span>
          <span>{job.bedrooms} bed · {job.bathrooms} bath</span>
          {job.keyHolding && <span className="text-primary font-medium">Key held</span>}
        </div>
        {job.instructions && (
          <p className="text-xs bg-muted/40 rounded-xl px-3 py-2 leading-snug text-muted-foreground">{job.instructions}</p>
        )}
        {job.extraTasks && job.extraTasks.length > 0 && (
          <div className="flex flex-wrap gap-1">
            {job.extraTasks.map(t => (
              <span key={t} className="text-[11px] px-2 py-0.5 rounded-full capitalize font-medium" style={{ background: "#05946718", color: "#059467" }}>
                {t.replace("_", " ")}
              </span>
            ))}
          </div>
        )}
      </div>

      {/* Action buttons */}
      <div className="px-4 pb-4">
        {!job.jobAccepted && job.status === "confirmed" && (
          <div className="flex gap-2">
            <button
              onClick={() => accept.mutate()}
              disabled={accept.isPending}
              className="flex-1 h-10 rounded-xl font-bold text-sm text-white flex items-center justify-center gap-1.5"
              style={{ background: "#059467" }}
              data-testid={`button-accept-${job.id}`}
            >
              {accept.isPending ? <Loader2 className="w-4 h-4 animate-spin" /> : <><ThumbsUp className="w-4 h-4" />Accept</>}
            </button>
            <button
              onClick={() => decline.mutate()}
              disabled={decline.isPending}
              className="flex-1 h-10 rounded-xl font-bold text-sm border border-border text-foreground flex items-center justify-center gap-1.5"
              data-testid={`button-decline-${job.id}`}
            >
              {decline.isPending ? <Loader2 className="w-4 h-4 animate-spin" /> : <><ThumbsDown className="w-4 h-4" />Decline</>}
            </button>
          </div>
        )}

        {canCheckIn && (
          <button
            onClick={() => checkIn.mutate()}
            disabled={checkIn.isPending}
            className="w-full h-10 rounded-xl font-bold text-sm text-white flex items-center justify-center gap-2"
            style={{ background: "#3b82f6" }}
            data-testid={`button-checkin-${job.id}`}
          >
            {checkIn.isPending ? <Loader2 className="w-4 h-4 animate-spin" /> : <><LogIn className="w-4 h-4" />Check in</>}
          </button>
        )}

        {job.checkedInAt && !job.checkedOutAt && (
          <div className="space-y-2">
            <div className="flex items-center justify-between text-xs text-muted-foreground">
              <span className="flex items-center gap-1 text-blue-600 font-semibold">
                <LogIn className="w-3 h-3" />Checked in at {format(new Date(job.checkedInAt), "h:mm a")}
              </span>
            </div>
            <button
              onClick={() => setCheckoutOpen(true)}
              className="w-full h-10 rounded-xl font-bold text-sm text-white flex items-center justify-center gap-2"
              style={{ background: "#059467" }}
              data-testid={`button-checkout-${job.id}`}
            >
              <LogOutIcon className="w-4 h-4" />Check out
            </button>
          </div>
        )}

        {job.checkedInAt && job.checkedOutAt && (
          <div className="flex items-center gap-3 text-xs text-muted-foreground">
            <span className="flex items-center gap-1 text-primary font-semibold">
              <CheckCircle2 className="w-3.5 h-3.5" />Completed · {differenceInMinutes(new Date(job.checkedOutAt), new Date(job.checkedInAt))} mins
            </span>
          </div>
        )}
      </div>

      {/* Checkout confirm dialog */}
      <Dialog open={checkoutOpen} onOpenChange={setCheckoutOpen}>
        <DialogContent className="rounded-2xl mx-4 max-w-sm">
          <DialogHeader>
            <DialogTitle style={{ fontFamily: "var(--font-display)" }}>Check out — finish this job?</DialogTitle>
          </DialogHeader>
          <p className="text-sm text-muted-foreground">This will mark the job as complete and notify the customer.</p>
          <Button
            onClick={() => checkOut.mutate()}
            disabled={checkOut.isPending}
            className="w-full h-12 rounded-xl font-bold"
            style={{ background: "#059467", fontFamily: "var(--font-display)" }}
          >
            {checkOut.isPending ? <Loader2 className="w-4 h-4 animate-spin" /> : "Yes, I'm done"}
          </Button>
        </DialogContent>
      </Dialog>
    </div>
  );
}

/* ── Earnings Tab ── */
function EarningsTab({ jobs }: { jobs: Booking[] }) {
  const done = jobs.filter(j => j.status === "completed");
  const total = done.reduce((s, j) => s + (j.price ?? 0), 0);
  const now = new Date();
  const startOfMonth = new Date(now.getFullYear(), now.getMonth(), 1);
  const thisMonth = done
    .filter(j => new Date(j.date) >= startOfMonth)
    .reduce((s, j) => s + (j.price ?? 0), 0);
  const thisWeekStart = new Date(now);
  thisWeekStart.setDate(now.getDate() - now.getDay());
  const thisWeek = done
    .filter(j => new Date(j.date) >= thisWeekStart)
    .reduce((s, j) => s + (j.price ?? 0), 0);

  return (
    <div className="space-y-4 pt-1">
      <div className="grid grid-cols-2 gap-3">
        {[
          { label: "This week", value: `£${thisWeek}`, icon: TrendingUp, color: "#059467" },
          { label: "This month", value: `£${thisMonth}`, icon: Calendar, color: "#3b82f6" },
          { label: "All time", value: `£${total}`, icon: Briefcase, color: "#8b5cf6" },
          { label: "Jobs done", value: done.length, icon: CheckCircle2, color: "#f59e0b" },
        ].map(({ label, value, icon: Icon, color }) => (
          <div key={label} className="bg-white border border-border rounded-2xl p-4 shadow-sm">
            <div className="w-9 h-9 rounded-xl flex items-center justify-center mb-2" style={{ background: `${color}18` }}>
              <Icon className="w-4 h-4" style={{ color }} />
            </div>
            <D className="text-2xl font-bold text-foreground block">{value}</D>
            <p className="text-xs text-muted-foreground mt-0.5">{label}</p>
          </div>
        ))}
      </div>

      <div className="bg-white border border-border rounded-2xl overflow-hidden shadow-sm">
        <div className="px-4 py-3 border-b border-border">
          <D className="font-bold text-sm">Recent jobs</D>
        </div>
        {done.length === 0 ? (
          <p className="text-sm text-muted-foreground text-center py-8">No completed jobs yet.</p>
        ) : (
          <div className="divide-y divide-border">
            {done.slice(0, 10).map(j => (
              <div key={j.id} className="px-4 py-3 flex items-center justify-between">
                <div>
                  <p className="text-sm font-semibold capitalize">{j.serviceType} clean</p>
                  <p className="text-xs text-muted-foreground">{format(new Date(j.date), "d MMM yyyy")}</p>
                </div>
                <D className="font-bold text-foreground">£{j.price ?? "—"}</D>
              </div>
            ))}
          </div>
        )}
      </div>
    </div>
  );
}

/* ── Ratings Tab ── */
function RatingsTab({ cleaner }: { cleaner: Cleaner }) {
  const { data: myReviews } = useQuery<Review[]>({
    queryKey: ["/api/cleaner/reviews"],
  });

  return (
    <div className="space-y-4 pt-1">
      <div className="bg-white border border-border rounded-2xl p-5 shadow-sm text-center">
        <D className="text-5xl font-bold text-foreground block mb-2">{cleaner.rating ?? 5}.0</D>
        <StarRow rating={cleaner.rating ?? 5} size="md" />
        <p className="text-sm text-muted-foreground mt-2">{cleaner.ratingCount} review{cleaner.ratingCount !== 1 ? "s" : ""}</p>
      </div>

      <div className="space-y-3">
        {!myReviews || myReviews.length === 0 ? (
          <p className="text-sm text-muted-foreground text-center py-6">No reviews yet.</p>
        ) : (
          myReviews.map(r => (
            <div key={r.id} className="bg-white border border-border rounded-2xl p-4 shadow-sm">
              <div className="flex items-center justify-between mb-2">
                <StarRow rating={r.rating} />
                <span className="text-xs text-muted-foreground">{format(new Date(r.createdAt!), "d MMM yyyy")}</span>
              </div>
              {r.comment && <p className="text-sm text-foreground leading-snug">"{r.comment}"</p>}
            </div>
          ))
        )}
      </div>
    </div>
  );
}

/* ══════════════════════════════════════════════════════
   Main Page
══════════════════════════════════════════════════════ */
export default function CleanerPortal() {
  const { isAuthenticated, isLoading: authLoading, user } = useAuth();
  const [, setLocation] = useLocation();

  useEffect(() => {
    if (!authLoading && !isAuthenticated) window.location.href = "/login";
  }, [authLoading, isAuthenticated]);

  const {
    data: cleaner, isLoading: cleanerLoading, error: cleanerError,
  } = useQuery<Cleaner>({
    queryKey: ["/api/cleaner/me"],
    enabled: isAuthenticated,
    retry: false,
  });

  const {
    data: jobs, isLoading: jobsLoading, refetch: refetchJobs,
  } = useQuery<Booking[]>({
    queryKey: ["/api/cleaner/jobs"],
    enabled: !!cleaner,
    refetchInterval: 30_000,
  });

  if (authLoading || cleanerLoading) {
    return (
      <div className="min-h-screen flex items-center justify-center bg-background">
        <Loader2 className="w-8 h-8 animate-spin text-primary" />
      </div>
    );
  }

  if (cleanerError || !cleaner) {
    return (
      <div className="min-h-screen bg-background flex flex-col items-center justify-center px-6 text-center">
        <div className="w-20 h-20 rounded-full flex items-center justify-center mx-auto mb-4" style={{ background: "#05946718" }}>
          <User className="w-10 h-10 text-primary" />
        </div>
        <D className="text-xl font-bold block mb-2">Not a cleaner account</D>
        <p className="text-muted-foreground text-sm mb-6">
          Your Replit account isn't linked to a cleaner profile yet. Ask your manager to link your account.
        </p>
        <Button onClick={() => setLocation("/")} className="rounded-xl h-12 font-bold" style={{ background: "#059467" }}>
          Go to home
        </Button>
      </div>
    );
  }

  const now = new Date();
  const todayJobs   = jobs?.filter(j => isToday(new Date(j.date))) ?? [];
  const upcomingJobs = jobs?.filter(j => isFuture(new Date(j.date)) && !isToday(new Date(j.date))) ?? [];
  const pastJobs     = jobs?.filter(j => isPast(new Date(j.date)) && !isToday(new Date(j.date))) ?? [];

  const CLEANER_STATUS: Record<string, { bg: string; text: string; dot: string; label: string }> = {
    available: { bg: "bg-green-50",  text: "text-green-700",  dot: "bg-green-400",  label: "Available" },
    on_job:    { bg: "bg-blue-50",   text: "text-blue-700",   dot: "bg-blue-400",   label: "On job"    },
    inactive:  { bg: "bg-gray-50",   text: "text-gray-500",   dot: "bg-gray-300",   label: "Inactive"  },
  };
  const cst = CLEANER_STATUS[cleaner.status] || CLEANER_STATUS.available;

  return (
    <div className="min-h-screen bg-background flex flex-col">
      <AppHeader />

      <main className="flex-1 overflow-y-auto" style={{ paddingBottom: "80px" }}>
        <div className="px-5 pt-5 pb-3">

          {/* Profile header */}
          <div
            className="rounded-2xl p-5 mb-5 flex items-center gap-4"
            style={{ background: "linear-gradient(135deg, #059467 0%, #047a56 100%)" }}
          >
            <div
              className="w-16 h-16 rounded-2xl flex items-center justify-center shrink-0 font-bold text-2xl text-white"
              style={{ background: "#04694b" }}
            >
              {cleaner.name.split(" ").map(n => n[0]).join("").slice(0, 2).toUpperCase()}
            </div>
            <div className="flex-1 min-w-0">
              <D className="font-bold text-white text-lg block truncate">{cleaner.name}</D>
              <div className="flex items-center gap-2 mt-1 flex-wrap">
                <span className={`text-[11px] font-semibold px-2 py-0.5 rounded-full flex items-center gap-1 ${cst.bg} ${cst.text}`}>
                  <span className={`w-1.5 h-1.5 rounded-full ${cst.dot}`} />
                  {cst.label}
                </span>
                <StarRow rating={cleaner.rating ?? 5} />
                <span className="text-white/70 text-xs">{cleaner.jobCount} jobs</span>
              </div>
            </div>
          </div>

          {/* Quick stats */}
          <div className="grid grid-cols-3 gap-3 mb-5">
            {[
              { label: "Today", value: todayJobs.length,    color: "#059467" },
              { label: "Upcoming", value: upcomingJobs.length, color: "#3b82f6" },
              { label: "Done", value: pastJobs.filter(j => j.status === "completed").length, color: "#8b5cf6" },
            ].map(({ label, value, color }) => (
              <div key={label} className="bg-white border border-border rounded-2xl p-3 text-center shadow-sm">
                <D className="text-2xl font-bold block" style={{ color }}>{value}</D>
                <p className="text-xs text-muted-foreground mt-0.5">{label}</p>
              </div>
            ))}
          </div>

          <Tabs defaultValue="jobs">
            <TabsList className="grid grid-cols-3 w-full mb-1 h-11 rounded-xl bg-muted p-1">
              <TabsTrigger value="jobs" className="rounded-lg text-xs font-semibold data-[state=active]:bg-white data-[state=active]:shadow-sm" data-testid="tab-jobs">
                My Jobs
              </TabsTrigger>
              <TabsTrigger value="earnings" className="rounded-lg text-xs font-semibold data-[state=active]:bg-white data-[state=active]:shadow-sm" data-testid="tab-earnings">
                Earnings
              </TabsTrigger>
              <TabsTrigger value="ratings" className="rounded-lg text-xs font-semibold data-[state=active]:bg-white data-[state=active]:shadow-sm" data-testid="tab-ratings">
                Ratings
              </TabsTrigger>
            </TabsList>

            {/* ── Jobs ── */}
            <TabsContent value="jobs" className="outline-none pt-4">
              {jobsLoading ? (
                <div className="py-12 flex justify-center"><Loader2 className="w-8 h-8 animate-spin text-primary" /></div>
              ) : (
                <div className="space-y-6">
                  {todayJobs.length > 0 && (
                    <div>
                      <p className="text-xs font-bold text-primary uppercase tracking-widest mb-3">Today</p>
                      <div className="space-y-3">
                        {todayJobs.map(j => (
                          <JobCard key={j.id} job={j} cleanerId={cleaner.id} onRefresh={refetchJobs} />
                        ))}
                      </div>
                    </div>
                  )}
                  {upcomingJobs.length > 0 && (
                    <div>
                      <p className="text-xs font-bold text-muted-foreground uppercase tracking-widest mb-3">Upcoming</p>
                      <div className="space-y-3">
                        {upcomingJobs.map(j => (
                          <JobCard key={j.id} job={j} cleanerId={cleaner.id} onRefresh={refetchJobs} />
                        ))}
                      </div>
                    </div>
                  )}
                  {todayJobs.length === 0 && upcomingJobs.length === 0 && (
                    <div className="text-center py-16">
                      <div className="w-20 h-20 rounded-full flex items-center justify-center mx-auto mb-4" style={{ background: "#05946718" }}>
                        <Calendar className="w-10 h-10 text-primary" />
                      </div>
                      <D className="text-lg font-bold block mb-2">No jobs right now</D>
                      <p className="text-sm text-muted-foreground">New jobs will appear here when assigned.</p>
                    </div>
                  )}
                  {pastJobs.length > 0 && (
                    <div>
                      <p className="text-xs font-bold text-muted-foreground uppercase tracking-widest mb-3">History</p>
                      <div className="space-y-3 opacity-75">
                        {pastJobs.slice(0, 5).map(j => (
                          <JobCard key={j.id} job={j} cleanerId={cleaner.id} onRefresh={refetchJobs} />
                        ))}
                      </div>
                    </div>
                  )}
                </div>
              )}
            </TabsContent>

            {/* ── Earnings ── */}
            <TabsContent value="earnings" className="outline-none pt-4">
              <EarningsTab jobs={jobs ?? []} />
            </TabsContent>

            {/* ── Ratings ── */}
            <TabsContent value="ratings" className="outline-none pt-4">
              <RatingsTab cleaner={cleaner} />
            </TabsContent>
          </Tabs>
        </div>
      </main>

      {/* Bottom bar */}
      <div
        className="fixed bottom-0 left-0 right-0 z-50 bg-card border-t border-border px-5 py-3 flex items-center justify-between"
        style={{ paddingBottom: "calc(env(safe-area-inset-bottom) + 12px)" }}
      >
        <div>
          <p className="text-xs text-muted-foreground">Logged in as</p>
          <p className="text-sm font-semibold text-foreground">{user?.firstName} {user?.lastName}</p>
        </div>
        <Button
          variant="outline"
          size="sm"
          className="rounded-xl"
          onClick={() => setLocation("/account")}
        >
          Account
        </Button>
      </div>
    </div>
  );
}
