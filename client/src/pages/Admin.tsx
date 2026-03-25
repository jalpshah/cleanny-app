import { useState } from "react";
import { useAuth } from "@/hooks/use-auth";
import { useEffect } from "react";
import { useQuery, useMutation } from "@tanstack/react-query";
import { queryClient } from "@/lib/queryClient";
import { apiRequest } from "@/lib/queryClient";
import { AppHeader } from "@/components/layout/AppHeader";
import { BottomNav } from "@/components/layout/BottomNav";
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
import {
  Dialog, DialogContent, DialogHeader, DialogTitle, DialogTrigger,
} from "@/components/ui/dialog";
import {
  Select, SelectContent, SelectItem, SelectTrigger, SelectValue,
} from "@/components/ui/select";
import { useForm } from "react-hook-form";
import { zodResolver } from "@hookform/resolvers/zod";
import { Form, FormField, FormItem, FormLabel, FormControl, FormMessage } from "@/components/ui/form";
import { Input } from "@/components/ui/input";
import { Textarea } from "@/components/ui/textarea";
import { insertCleanerSchema } from "@shared/schema";
import type { Booking, Cleaner, Review } from "@shared/schema";
import { z } from "zod";
import { format } from "date-fns";
import {
  Loader2, Plus, User, MapPin, Calendar, Clock,
  Phone, Mail, Star, Briefcase, CheckCircle2,
  CircleDot, AlertCircle, X, ChevronRight,
  TrendingUp, BarChart3, MessageSquare,
} from "lucide-react";
import { useToast } from "@/hooks/use-toast";

interface AdminAnalytics {
  revenue: { total: number; thisMonth: number; byService: Record<string, number> };
  bookings: { total: number; pending: number; confirmed: number; completed: number; cancelled: number };
  cleaners: { total: number; active: number; onJob: number };
  topCleaners: (Cleaner & { avgRating: number })[];
  revenueByPostcode: { postcode: string; revenue: number }[];
}

/* ── helpers ── */
const D = ({ ...props }: React.HTMLAttributes<HTMLSpanElement>) => (
  <span {...props} style={{ fontFamily: "var(--font-display)", ...props.style }} />
);

const STATUS_STYLE: Record<string, { bg: string; text: string; label: string }> = {
  pending:   { bg: "bg-amber-50",  text: "text-amber-700",  label: "Pending"   },
  confirmed: { bg: "bg-blue-50",   text: "text-blue-700",   label: "Confirmed" },
  completed: { bg: "bg-green-50",  text: "text-green-700",  label: "Completed" },
  cancelled: { bg: "bg-gray-50",   text: "text-gray-500",   label: "Cancelled" },
};

const CLEANER_STATUS_STYLE: Record<string, { bg: string; text: string; dot: string; label: string }> = {
  available: { bg: "bg-green-50",  text: "text-green-700",  dot: "bg-green-400",  label: "Available" },
  on_job:    { bg: "bg-blue-50",   text: "text-blue-700",   dot: "bg-blue-400",   label: "On job"    },
  inactive:  { bg: "bg-gray-50",   text: "text-gray-500",   dot: "bg-gray-300",   label: "Inactive"  },
};

const BOOKING_STATUSES = ["pending", "confirmed", "completed", "cancelled"] as const;

/* ══════════════════════════════════════════════════════
   Assign Cleaner Dialog
══════════════════════════════════════════════════════ */
function AssignDialog({
  booking,
  cleaners,
}: {
  booking: Booking;
  cleaners: Cleaner[];
}) {
  const [open, setOpen] = useState(false);
  const [selectedId, setSelectedId] = useState<string>("");
  const { toast } = useToast();

  const assign = useMutation({
    mutationFn: (cleanerId: number) =>
      apiRequest("POST", `/api/admin/bookings/${booking.id}/assign`, { cleanerId }),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ["/api/admin/bookings"] });
      queryClient.invalidateQueries({ queryKey: ["/api/cleaners"] });
      toast({ title: "Cleaner assigned", description: "Booking is now confirmed." });
      setOpen(false);
    },
    onError: (err: any) => {
      toast({ title: "Error", description: err.message, variant: "destructive" });
    },
  });

  const available = cleaners.filter(c => c.status !== "inactive");

  return (
    <Dialog open={open} onOpenChange={setOpen}>
      <DialogTrigger asChild>
        <button
          className="text-xs font-bold text-primary flex items-center gap-1"
          data-testid={`button-assign-${booking.id}`}
        >
          {booking.cleanerName ? (
            <><User className="w-3.5 h-3.5" />{booking.cleanerName}</>
          ) : (
            <><Plus className="w-3.5 h-3.5" />Assign cleaner</>
          )}
        </button>
      </DialogTrigger>
      <DialogContent className="rounded-2xl mx-4 max-w-sm">
        <DialogHeader>
          <DialogTitle style={{ fontFamily: "var(--font-display)" }}>
            Assign a Cleaner
          </DialogTitle>
        </DialogHeader>
        <p className="text-sm text-muted-foreground -mt-2">
          Booking #{booking.id} · {format(new Date(booking.date), "EEE d MMM")}
        </p>
        <div className="space-y-2 mt-2">
          {available.map(c => (
            <button
              key={c.id}
              onClick={() => setSelectedId(String(c.id))}
              className={`w-full flex items-center gap-3 p-3 rounded-xl border-2 transition-all text-left ${
                selectedId === String(c.id)
                  ? "border-primary bg-primary/5"
                  : "border-border bg-white"
              }`}
              data-testid={`option-cleaner-${c.id}`}
            >
              <div
                className="w-10 h-10 rounded-full flex items-center justify-center shrink-0 font-bold text-white text-sm"
                style={{ background: "#059467" }}
              >
                {c.name.split(" ").map(n => n[0]).join("").slice(0, 2).toUpperCase()}
              </div>
              <div className="flex-1 min-w-0">
                <p className="font-semibold text-sm text-foreground">{c.name}</p>
                <div className="flex items-center gap-2 mt-0.5">
                  <span
                    className={`text-[11px] font-semibold px-2 py-0.5 rounded-full ${CLEANER_STATUS_STYLE[c.status]?.bg} ${CLEANER_STATUS_STYLE[c.status]?.text}`}
                  >
                    {CLEANER_STATUS_STYLE[c.status]?.label}
                  </span>
                  <span className="text-xs text-muted-foreground">{c.jobCount} jobs done</span>
                </div>
              </div>
              {selectedId === String(c.id) && (
                <CheckCircle2 className="w-5 h-5 text-primary shrink-0" />
              )}
            </button>
          ))}
          {available.length === 0 && (
            <p className="text-sm text-muted-foreground text-center py-4">No available cleaners.</p>
          )}
        </div>
        <Button
          disabled={!selectedId || assign.isPending}
          onClick={() => assign.mutate(Number(selectedId))}
          className="w-full h-12 rounded-xl font-bold mt-2"
          style={{ background: "#059467", fontFamily: "var(--font-display)" }}
          data-testid="button-confirm-assign"
        >
          {assign.isPending ? <Loader2 className="w-4 h-4 animate-spin" /> : "Confirm Assignment"}
        </Button>
      </DialogContent>
    </Dialog>
  );
}

/* ══════════════════════════════════════════════════════
   Status Update Pill
══════════════════════════════════════════════════════ */
function StatusPill({ booking }: { booking: Booking }) {
  const { toast } = useToast();
  const update = useMutation({
    mutationFn: (status: string) =>
      apiRequest("PATCH", `/api/admin/bookings/${booking.id}/status`, { status }),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ["/api/admin/bookings"] });
      queryClient.invalidateQueries({ queryKey: ["/api/cleaners"] });
      toast({ title: "Status updated" });
    },
  });

  const st = STATUS_STYLE[booking.status] || STATUS_STYLE.pending;

  return (
    <Select
      value={booking.status}
      onValueChange={(v) => update.mutate(v)}
    >
      <SelectTrigger
        className={`h-7 text-xs font-semibold border-0 px-2.5 rounded-full gap-1.5 w-auto shadow-none ${st.bg} ${st.text}`}
        data-testid={`status-booking-${booking.id}`}
      >
        <SelectValue />
      </SelectTrigger>
      <SelectContent className="rounded-xl">
        {BOOKING_STATUSES.map(s => (
          <SelectItem key={s} value={s} className="text-sm capitalize">{s}</SelectItem>
        ))}
      </SelectContent>
    </Select>
  );
}

/* ══════════════════════════════════════════════════════
   Job Card (admin view)
══════════════════════════════════════════════════════ */
function JobCard({ booking, cleaners }: { booking: Booking; cleaners: Cleaner[] }) {
  return (
    <div
      className="bg-white border border-border rounded-2xl overflow-hidden shadow-sm"
      data-testid={`card-job-${booking.id}`}
    >
      <div className="px-4 py-3 flex items-center justify-between gap-3 border-b border-border">
        <div>
          <D className="font-bold text-foreground capitalize text-sm">
            {booking.serviceType} · #{booking.id}
          </D>
          <p className="text-xs text-muted-foreground mt-0.5">
            {format(new Date(booking.date), "EEE d MMM yyyy")} at {format(new Date(booking.date), "h:mm a")}
          </p>
        </div>
        <StatusPill booking={booking} />
      </div>

      <div className="px-4 py-3 space-y-2">
        <div className="flex items-center gap-2 text-sm">
          <MapPin className="w-3.5 h-3.5 text-primary shrink-0" />
          <span className="text-foreground">{booking.address}</span>
        </div>
        <div className="flex items-center gap-2 text-sm">
          <Clock className="w-3.5 h-3.5 text-primary shrink-0" />
          <span className="text-muted-foreground">{booking.durationHours}h · {booking.bedrooms}bed/{booking.bathrooms}bath</span>
        </div>
      </div>

      <div className="px-4 pb-3 flex items-center justify-between">
        <AssignDialog booking={booking} cleaners={cleaners} />
        <span className="text-xs text-muted-foreground">{booking.frequency}</span>
      </div>
    </div>
  );
}

/* ══════════════════════════════════════════════════════
   Cleaner Form
══════════════════════════════════════════════════════ */
const cleanerFormSchema = insertCleanerSchema.extend({
  name: z.string().min(2, "Name must be at least 2 characters"),
  rating: z.coerce.number().min(1).max(5).optional(),
});
type CleanerFormValues = z.infer<typeof cleanerFormSchema>;

function CleanerForm({
  defaultValues,
  onSuccess,
  cleanerId,
}: {
  defaultValues?: Partial<CleanerFormValues>;
  onSuccess: () => void;
  cleanerId?: number;
}) {
  const { toast } = useToast();
  const form = useForm<CleanerFormValues>({
    resolver: zodResolver(cleanerFormSchema),
    defaultValues: {
      name: "",
      email: "",
      phone: "",
      status: "available",
      rating: 5,
      notes: "",
      ...defaultValues,
    },
  });

  const mutation = useMutation({
    mutationFn: (data: CleanerFormValues) =>
      cleanerId
        ? apiRequest("PATCH", `/api/cleaners/${cleanerId}`, data)
        : apiRequest("POST", "/api/cleaners", data),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ["/api/cleaners"] });
      toast({ title: cleanerId ? "Cleaner updated" : "Cleaner added" });
      onSuccess();
    },
    onError: (err: any) => {
      toast({ title: "Error", description: err.message, variant: "destructive" });
    },
  });

  return (
    <Form {...form}>
      <form onSubmit={form.handleSubmit(d => mutation.mutate(d))} className="space-y-4">
        <FormField
          control={form.control}
          name="name"
          render={({ field }) => (
            <FormItem>
              <FormLabel>Full name</FormLabel>
              <FormControl>
                <Input placeholder="e.g. Sarah Johnson" {...field} data-testid="input-cleaner-name" />
              </FormControl>
              <FormMessage />
            </FormItem>
          )}
        />
        <div className="grid grid-cols-2 gap-3">
          <FormField
            control={form.control}
            name="phone"
            render={({ field }) => (
              <FormItem>
                <FormLabel>Phone</FormLabel>
                <FormControl>
                  <Input placeholder="07700 000000" {...field} value={field.value ?? ""} data-testid="input-cleaner-phone" />
                </FormControl>
                <FormMessage />
              </FormItem>
            )}
          />
          <FormField
            control={form.control}
            name="email"
            render={({ field }) => (
              <FormItem>
                <FormLabel>Email</FormLabel>
                <FormControl>
                  <Input placeholder="sarah@email.com" {...field} value={field.value ?? ""} data-testid="input-cleaner-email" />
                </FormControl>
                <FormMessage />
              </FormItem>
            )}
          />
        </div>
        <FormField
          control={form.control}
          name="status"
          render={({ field }) => (
            <FormItem>
              <FormLabel>Status</FormLabel>
              <Select onValueChange={field.onChange} defaultValue={field.value}>
                <FormControl>
                  <SelectTrigger className="rounded-xl" data-testid="select-cleaner-status">
                    <SelectValue />
                  </SelectTrigger>
                </FormControl>
                <SelectContent className="rounded-xl">
                  <SelectItem value="available">Available</SelectItem>
                  <SelectItem value="on_job">On job</SelectItem>
                  <SelectItem value="inactive">Inactive</SelectItem>
                </SelectContent>
              </Select>
              <FormMessage />
            </FormItem>
          )}
        />
        <FormField
          control={form.control}
          name="notes"
          render={({ field }) => (
            <FormItem>
              <FormLabel>Notes</FormLabel>
              <FormControl>
                <Textarea
                  placeholder="Specialties, availability notes…"
                  className="rounded-xl resize-none"
                  rows={2}
                  {...field}
                  value={field.value ?? ""}
                  data-testid="input-cleaner-notes"
                />
              </FormControl>
              <FormMessage />
            </FormItem>
          )}
        />
        <Button
          type="submit"
          disabled={mutation.isPending}
          className="w-full h-12 rounded-xl font-bold"
          style={{ background: "#059467", fontFamily: "var(--font-display)" }}
          data-testid="button-save-cleaner"
        >
          {mutation.isPending ? <Loader2 className="w-4 h-4 animate-spin" /> : (cleanerId ? "Save changes" : "Add cleaner")}
        </Button>
      </form>
    </Form>
  );
}

/* ══════════════════════════════════════════════════════
   Cleaner Card
══════════════════════════════════════════════════════ */
function CleanerCard({ cleaner }: { cleaner: Cleaner }) {
  const [editOpen, setEditOpen] = useState(false);
  const [detailOpen, setDetailOpen] = useState(false);
  const { toast } = useToast();

  const { data: jobs } = useQuery<Booking[]>({
    queryKey: ["/api/cleaners", cleaner.id, "bookings"],
    queryFn: () => fetch(`/api/cleaners/${cleaner.id}/bookings`).then(r => r.json()),
    enabled: detailOpen,
  });

  const deactivate = useMutation({
    mutationFn: () => apiRequest("DELETE", `/api/cleaners/${cleaner.id}`, undefined),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ["/api/cleaners"] });
      toast({ title: "Cleaner deactivated" });
    },
  });

  const st = CLEANER_STATUS_STYLE[cleaner.status] || CLEANER_STATUS_STYLE.available;

  return (
    <>
      <div
        className="bg-white border border-border rounded-2xl p-4 shadow-sm"
        data-testid={`card-cleaner-${cleaner.id}`}
      >
        <div className="flex items-start gap-3">
          <div
            className="w-12 h-12 rounded-2xl flex items-center justify-center shrink-0 font-bold text-white"
            style={{ background: "#059467" }}
          >
            {cleaner.name.split(" ").map(n => n[0]).join("").slice(0, 2).toUpperCase()}
          </div>
          <div className="flex-1 min-w-0">
            <div className="flex items-center gap-2 flex-wrap">
              <D className="font-bold text-foreground">{cleaner.name}</D>
              <span className={`text-[11px] font-semibold px-2 py-0.5 rounded-full flex items-center gap-1 ${st.bg} ${st.text}`}>
                <span className={`w-1.5 h-1.5 rounded-full ${st.dot}`} />
                {st.label}
              </span>
            </div>
            <div className="flex items-center gap-3 mt-1">
              {cleaner.phone && (
                <span className="text-xs text-muted-foreground flex items-center gap-1">
                  <Phone className="w-3 h-3" />{cleaner.phone}
                </span>
              )}
              <span className="text-xs text-muted-foreground flex items-center gap-1">
                <Briefcase className="w-3 h-3" />{cleaner.jobCount} jobs
              </span>
              <span className="text-xs text-muted-foreground flex items-center gap-1">
                <Star className="w-3 h-3 fill-yellow-400 text-yellow-400" />{cleaner.rating}/5
              </span>
            </div>
          </div>
        </div>

        {cleaner.notes && (
          <p className="text-xs text-muted-foreground mt-3 bg-muted/40 rounded-xl px-3 py-2 leading-snug">
            {cleaner.notes}
          </p>
        )}

        <div className="flex items-center gap-2 mt-3">
          <button
            onClick={() => setDetailOpen(true)}
            className="flex-1 h-9 rounded-xl border border-border text-xs font-semibold text-foreground flex items-center justify-center gap-1.5"
            data-testid={`button-view-jobs-${cleaner.id}`}
          >
            <Calendar className="w-3.5 h-3.5 text-primary" />View jobs
          </button>
          <Dialog open={editOpen} onOpenChange={setEditOpen}>
            <DialogTrigger asChild>
              <button
                className="flex-1 h-9 rounded-xl border border-border text-xs font-semibold text-foreground flex items-center justify-center gap-1.5"
                data-testid={`button-edit-cleaner-${cleaner.id}`}
              >
                Edit
              </button>
            </DialogTrigger>
            <DialogContent className="rounded-2xl mx-4 max-w-sm">
              <DialogHeader>
                <DialogTitle style={{ fontFamily: "var(--font-display)" }}>Edit Cleaner</DialogTitle>
              </DialogHeader>
              <CleanerForm
                cleanerId={cleaner.id}
                defaultValues={{
                  name: cleaner.name,
                  email: cleaner.email ?? "",
                  phone: cleaner.phone ?? "",
                  status: cleaner.status as any,
                  rating: cleaner.rating ?? 5,
                  notes: cleaner.notes ?? "",
                }}
                onSuccess={() => setEditOpen(false)}
              />
            </DialogContent>
          </Dialog>
          {cleaner.status !== "inactive" && (
            <button
              onClick={() => deactivate.mutate()}
              className="h-9 w-9 rounded-xl border border-border flex items-center justify-center text-muted-foreground hover:text-destructive transition-colors"
              data-testid={`button-deactivate-${cleaner.id}`}
            >
              <X className="w-4 h-4" />
            </button>
          )}
        </div>
      </div>

      {/* Jobs detail sheet */}
      <Dialog open={detailOpen} onOpenChange={setDetailOpen}>
        <DialogContent className="rounded-2xl mx-4 max-w-sm max-h-[80vh] overflow-y-auto">
          <DialogHeader>
            <DialogTitle style={{ fontFamily: "var(--font-display)" }}>
              {cleaner.name}'s Jobs
            </DialogTitle>
          </DialogHeader>
          {!jobs ? (
            <div className="py-8 flex justify-center"><Loader2 className="w-6 h-6 animate-spin text-primary" /></div>
          ) : jobs.length === 0 ? (
            <p className="text-sm text-muted-foreground text-center py-6">No jobs assigned yet.</p>
          ) : (
            <div className="space-y-3">
              {jobs.map(j => {
                const s = STATUS_STYLE[j.status] || STATUS_STYLE.pending;
                return (
                  <div key={j.id} className={`rounded-xl p-3 border border-border`}>
                    <div className="flex items-center justify-between mb-1">
                      <D className="font-semibold text-sm capitalize">{j.serviceType} Clean</D>
                      <span className={`text-[11px] font-semibold px-2 py-0.5 rounded-full ${s.bg} ${s.text}`}>
                        {s.label}
                      </span>
                    </div>
                    <p className="text-xs text-muted-foreground">
                      {format(new Date(j.date), "EEE d MMM yyyy")} at {format(new Date(j.date), "h:mm a")}
                    </p>
                    <p className="text-xs text-muted-foreground mt-0.5">{j.address}</p>
                  </div>
                );
              })}
            </div>
          )}
        </DialogContent>
      </Dialog>
    </>
  );
}

/* ══════════════════════════════════════════════════════
   Summary Stats
══════════════════════════════════════════════════════ */
function StatCard({ label, value, icon: Icon, color }: {
  label: string; value: number; icon: any; color: string;
}) {
  return (
    <div className="bg-white border border-border rounded-2xl p-4 flex items-center gap-3 shadow-sm">
      <div className="w-10 h-10 rounded-xl flex items-center justify-center shrink-0" style={{ background: `${color}18` }}>
        <Icon className="w-5 h-5" style={{ color }} />
      </div>
      <div>
        <p className="text-2xl font-bold text-foreground" style={{ fontFamily: "var(--font-display)" }}>{value}</p>
        <p className="text-xs text-muted-foreground leading-tight">{label}</p>
      </div>
    </div>
  );
}

/* ══════════════════════════════════════════════════════
   Main Page
══════════════════════════════════════════════════════ */
export default function Admin() {
  const { isAuthenticated, isLoading: authLoading } = useAuth();
  const [addOpen, setAddOpen] = useState(false);

  useEffect(() => {
    if (!authLoading && !isAuthenticated) window.location.href = "/login";
  }, [authLoading, isAuthenticated]);

  const { data: allBookings, isLoading: bookingsLoading } = useQuery<Booking[]>({
    queryKey: ["/api/admin/bookings"],
  });

  const { data: cleanersList, isLoading: cleanersLoading } = useQuery<Cleaner[]>({
    queryKey: ["/api/cleaners"],
  });

  const { data: analytics } = useQuery<AdminAnalytics>({
    queryKey: ["/api/admin/analytics"],
  });

  const { data: allReviews } = useQuery<(Review & { cleanerName?: string | null })[]>({
    queryKey: ["/api/admin/reviews"],
  });

  if (authLoading || !isAuthenticated) {
    return (
      <div className="min-h-screen flex items-center justify-center bg-background">
        <Loader2 className="w-8 h-8 animate-spin text-primary" />
      </div>
    );
  }

  /* Stats */
  const pending   = allBookings?.filter(b => b.status === "pending").length ?? 0;
  const active    = cleanersList?.filter(c => c.status !== "inactive").length ?? 0;
  const onJob     = cleanersList?.filter(c => c.status === "on_job").length ?? 0;
  const completed = allBookings?.filter(b => b.status === "completed").length ?? 0;

  /* Filtered job lists */
  const pendingJobs   = allBookings?.filter(b => b.status === "pending") ?? [];
  const activeJobs    = allBookings?.filter(b => b.status === "confirmed") ?? [];
  const completedJobs = allBookings?.filter(b => ["completed", "cancelled"].includes(b.status)) ?? [];

  return (
    <div className="min-h-screen bg-background flex flex-col">
      <AppHeader title="Manage" subtitle="Cleaners and Jobs" />

      <main className="flex-1 overflow-y-auto app-content">
        <div className="px-5 py-5 space-y-5">

          {/* Overview stats */}
          <div className="grid grid-cols-2 gap-3">
            <StatCard label="Pending jobs" value={pending} icon={AlertCircle} color="#f59e0b" />
            <StatCard label="Active cleaners" value={active} icon={User} color="#059467" />
            <StatCard label="On a job now" value={onJob} icon={CircleDot} color="#3b82f6" />
            <StatCard label="Jobs completed" value={completed} icon={CheckCircle2} color="#059467" />
          </div>

          <Tabs defaultValue="jobs">
            <TabsList className="grid grid-cols-4 w-full mb-1 h-11 rounded-xl bg-muted p-1">
              <TabsTrigger value="jobs" className="rounded-lg text-xs font-semibold data-[state=active]:bg-white data-[state=active]:shadow-sm" data-testid="tab-jobs">Jobs</TabsTrigger>
              <TabsTrigger value="cleaners" className="rounded-lg text-xs font-semibold data-[state=active]:bg-white data-[state=active]:shadow-sm" data-testid="tab-cleaners">Cleaners</TabsTrigger>
              <TabsTrigger value="analytics" className="rounded-lg text-xs font-semibold data-[state=active]:bg-white data-[state=active]:shadow-sm" data-testid="tab-analytics">Analytics</TabsTrigger>
              <TabsTrigger value="reviews" className="rounded-lg text-xs font-semibold data-[state=active]:bg-white data-[state=active]:shadow-sm" data-testid="tab-reviews">Reviews</TabsTrigger>
            </TabsList>

            {/* ─── Jobs Tab ─── */}
            <TabsContent value="jobs" className="outline-none pt-4">
              {bookingsLoading ? (
                <div className="py-16 flex justify-center"><Loader2 className="w-8 h-8 animate-spin text-primary" /></div>
              ) : (
                <div className="space-y-6">

                  {/* Pending — needs cleaner */}
                  {pendingJobs.length > 0 && (
                    <div>
                      <p className="text-xs font-bold text-amber-600 uppercase tracking-widest mb-3 flex items-center gap-1.5">
                        <AlertCircle className="w-3.5 h-3.5" />Needs Cleaner ({pendingJobs.length})
                      </p>
                      <div className="space-y-3">
                        {pendingJobs.map(b => (
                          <JobCard key={b.id} booking={b} cleaners={cleanersList ?? []} />
                        ))}
                      </div>
                    </div>
                  )}

                  {/* Active / confirmed */}
                  {activeJobs.length > 0 && (
                    <div>
                      <p className="text-xs font-bold text-blue-600 uppercase tracking-widest mb-3 flex items-center gap-1.5">
                        <CircleDot className="w-3.5 h-3.5" />Confirmed ({activeJobs.length})
                      </p>
                      <div className="space-y-3">
                        {activeJobs.map(b => (
                          <JobCard key={b.id} booking={b} cleaners={cleanersList ?? []} />
                        ))}
                      </div>
                    </div>
                  )}

                  {/* Done */}
                  {completedJobs.length > 0 && (
                    <div>
                      <p className="text-xs font-bold text-muted-foreground uppercase tracking-widest mb-3">
                        History ({completedJobs.length})
                      </p>
                      <div className="space-y-3 opacity-75">
                        {completedJobs.map(b => (
                          <JobCard key={b.id} booking={b} cleaners={cleanersList ?? []} />
                        ))}
                      </div>
                    </div>
                  )}

                  {allBookings?.length === 0 && (
                    <div className="text-center py-16 text-muted-foreground text-sm">
                      No bookings yet.
                    </div>
                  )}
                </div>
              )}
            </TabsContent>

            {/* ─── Cleaners Tab ─── */}
            <TabsContent value="cleaners" className="outline-none pt-4">
              <div className="flex items-center justify-between mb-4">
                <p className="text-sm font-semibold text-foreground" style={{ fontFamily: "var(--font-display)" }}>
                  {cleanersList?.length ?? 0} cleaners
                </p>
                <Dialog open={addOpen} onOpenChange={setAddOpen}>
                  <DialogTrigger asChild>
                    <Button
                      size="sm"
                      className="h-9 rounded-xl font-bold text-xs"
                      style={{ background: "#059467", fontFamily: "var(--font-display)" }}
                      data-testid="button-add-cleaner"
                    >
                      <Plus className="w-3.5 h-3.5 mr-1" />Add cleaner
                    </Button>
                  </DialogTrigger>
                  <DialogContent className="rounded-2xl mx-4 max-w-sm">
                    <DialogHeader>
                      <DialogTitle style={{ fontFamily: "var(--font-display)" }}>Add a New Cleaner</DialogTitle>
                    </DialogHeader>
                    <CleanerForm onSuccess={() => setAddOpen(false)} />
                  </DialogContent>
                </Dialog>
              </div>

              {cleanersLoading ? (
                <div className="py-16 flex justify-center"><Loader2 className="w-8 h-8 animate-spin text-primary" /></div>
              ) : (cleanersList?.length ?? 0) === 0 ? (
                <div className="text-center py-16">
                  <div
                    className="w-20 h-20 rounded-full flex items-center justify-center mx-auto mb-4"
                    style={{ background: "#05946718" }}
                  >
                    <User className="w-10 h-10 text-primary" />
                  </div>
                  <h3 className="text-lg font-bold text-foreground mb-2" style={{ fontFamily: "var(--font-display)" }}>
                    No cleaners yet
                  </h3>
                  <p className="text-muted-foreground text-sm mb-6">Add your first cleaner to start assigning jobs.</p>
                  <Button
                    onClick={() => setAddOpen(true)}
                    className="rounded-xl h-12 font-bold"
                    style={{ background: "#059467", fontFamily: "var(--font-display)" }}
                    data-testid="button-add-first-cleaner"
                  >
                    <Plus className="w-4 h-4 mr-2" />Add a cleaner
                  </Button>
                </div>
              ) : (
                <div className="space-y-3">
                  {cleanersList?.map(c => <CleanerCard key={c.id} cleaner={c} />)}
                </div>
              )}
            </TabsContent>

            {/* ─── Analytics Tab ─── */}
            <TabsContent value="analytics" className="outline-none pt-4">
              {!analytics ? (
                <div className="py-16 flex justify-center"><Loader2 className="w-8 h-8 animate-spin text-primary" /></div>
              ) : (
                <div className="space-y-5">
                  {/* Revenue cards */}
                  <div className="grid grid-cols-2 gap-3">
                    {[
                      { label: "Total revenue", value: `£${analytics.revenue.total}`, icon: TrendingUp, color: "#059467" },
                      { label: "This month", value: `£${analytics.revenue.thisMonth}`, icon: BarChart3, color: "#3b82f6" },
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

                  {/* Booking breakdown */}
                  <div className="bg-white border border-border rounded-2xl shadow-sm overflow-hidden">
                    <div className="px-4 py-3 border-b border-border">
                      <D className="font-bold text-sm">Booking breakdown</D>
                    </div>
                    <div className="divide-y divide-border">
                      {[
                        { label: "Total bookings", value: analytics.bookings.total,     color: "text-foreground" },
                        { label: "Pending",         value: analytics.bookings.pending,   color: "text-amber-600" },
                        { label: "Confirmed",       value: analytics.bookings.confirmed, color: "text-blue-600" },
                        { label: "Completed",       value: analytics.bookings.completed, color: "text-green-600" },
                        { label: "Cancelled",       value: analytics.bookings.cancelled, color: "text-gray-400" },
                      ].map(({ label, value, color }) => (
                        <div key={label} className="px-4 py-3 flex items-center justify-between">
                          <span className="text-sm text-muted-foreground">{label}</span>
                          <D className={`font-bold text-sm ${color}`}>{value}</D>
                        </div>
                      ))}
                    </div>
                  </div>

                  {/* Revenue by service */}
                  {Object.keys(analytics.revenue.byService).length > 0 && (
                    <div className="bg-white border border-border rounded-2xl shadow-sm overflow-hidden">
                      <div className="px-4 py-3 border-b border-border">
                        <D className="font-bold text-sm">Revenue by service</D>
                      </div>
                      <div className="divide-y divide-border">
                        {Object.entries(analytics.revenue.byService)
                          .sort((a, b) => b[1] - a[1])
                          .map(([svc, rev]) => (
                            <div key={svc} className="px-4 py-3 flex items-center justify-between">
                              <span className="text-sm text-foreground capitalize">{svc} cleaning</span>
                              <D className="font-bold text-sm text-primary">£{rev}</D>
                            </div>
                          ))}
                      </div>
                    </div>
                  )}

                  {/* Revenue by area */}
                  {analytics.revenueByPostcode.length > 0 && (
                    <div className="bg-white border border-border rounded-2xl shadow-sm overflow-hidden">
                      <div className="px-4 py-3 border-b border-border">
                        <D className="font-bold text-sm">Revenue by postcode area</D>
                      </div>
                      <div className="divide-y divide-border">
                        {analytics.revenueByPostcode.map(({ postcode, revenue }) => (
                          <div key={postcode} className="px-4 py-3 flex items-center justify-between">
                            <span className="text-sm font-semibold text-foreground">{postcode}</span>
                            <D className="font-bold text-sm text-primary">£{revenue}</D>
                          </div>
                        ))}
                      </div>
                    </div>
                  )}

                  {/* Top cleaners */}
                  {analytics.topCleaners.length > 0 && (
                    <div className="bg-white border border-border rounded-2xl shadow-sm overflow-hidden">
                      <div className="px-4 py-3 border-b border-border">
                        <D className="font-bold text-sm">Top cleaners by jobs</D>
                      </div>
                      <div className="divide-y divide-border">
                        {analytics.topCleaners.map((c, i) => (
                          <div key={c.id} className="px-4 py-3 flex items-center gap-3">
                            <span className="text-lg font-bold text-muted-foreground w-5">#{i + 1}</span>
                            <div className="flex-1">
                              <p className="text-sm font-semibold">{c.name}</p>
                              <p className="text-xs text-muted-foreground">{c.jobCount} jobs · {c.avgRating}/5 rating</p>
                            </div>
                            <div className="flex gap-0.5">
                              {[1,2,3,4,5].map(s => (
                                <Star key={s} className={`w-3 h-3 ${s <= c.avgRating ? "fill-yellow-400 text-yellow-400" : "text-muted-foreground/30"}`} />
                              ))}
                            </div>
                          </div>
                        ))}
                      </div>
                    </div>
                  )}
                </div>
              )}
            </TabsContent>

            {/* ─── Reviews Tab ─── */}
            <TabsContent value="reviews" className="outline-none pt-4">
              {!allReviews ? (
                <div className="py-16 flex justify-center"><Loader2 className="w-8 h-8 animate-spin text-primary" /></div>
              ) : allReviews.length === 0 ? (
                <div className="text-center py-16 text-muted-foreground text-sm">No reviews yet.</div>
              ) : (
                <div className="space-y-3">
                  {allReviews.map(r => (
                    <div key={r.id} className="bg-white border border-border rounded-2xl p-4 shadow-sm">
                      <div className="flex items-start justify-between gap-3 mb-2">
                        <div>
                          <div className="flex gap-0.5 mb-1">
                            {[1,2,3,4,5].map(s => (
                              <Star key={s} className={`w-4 h-4 ${s <= r.rating ? "fill-yellow-400 text-yellow-400" : "text-muted-foreground/30"}`} />
                            ))}
                          </div>
                          {r.cleanerName && (
                            <p className="text-xs text-muted-foreground flex items-center gap-1">
                              <User className="w-3 h-3" />{r.cleanerName}
                            </p>
                          )}
                        </div>
                        <span className="text-xs text-muted-foreground shrink-0">
                          {format(new Date(r.createdAt!), "d MMM yyyy")}
                        </span>
                      </div>
                      {r.comment && (
                        <p className="text-sm text-foreground leading-snug">"{r.comment}"</p>
                      )}
                    </div>
                  ))}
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
