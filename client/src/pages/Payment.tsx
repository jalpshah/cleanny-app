import { useState, useEffect } from "react";
import { useLocation, useSearch } from "wouter";
import { loadStripe } from "@stripe/stripe-js";
import {
  Elements,
  PaymentElement,
  useStripe,
  useElements,
} from "@stripe/react-stripe-js";
import { useAuth } from "@/hooks/use-auth";
import { AppHeader } from "@/components/layout/AppHeader";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import {
  Loader2, CheckCircle2, Lock, ShieldCheck,
  User, Mail, Phone, MapPin, CreditCard,
} from "lucide-react";
import { useToast } from "@/hooks/use-toast";
import { useQuery } from "@tanstack/react-query";
import type { Booking } from "@shared/schema";
import { format } from "date-fns";
import { apiRequest, queryClient } from "@/lib/queryClient";

const D = (props: React.HTMLAttributes<HTMLSpanElement>) => (
  <span {...props} style={{ fontFamily: "var(--font-display)", ...props.style }} />
);

/* ─── Field component ─── */
function Field({
  label,
  icon: Icon,
  error,
  ...inputProps
}: {
  label: string;
  icon: React.ElementType;
  error?: string;
} & React.InputHTMLAttributes<HTMLInputElement>) {
  return (
    <div className="space-y-1.5">
      <Label className="text-xs font-semibold text-muted-foreground uppercase tracking-wide">
        {label}
      </Label>
      <div className="relative">
        <Icon className="absolute left-3.5 top-1/2 -translate-y-1/2 w-4 h-4 text-muted-foreground pointer-events-none" />
        <Input
          {...inputProps}
          className={`pl-10 h-12 rounded-xl border-border bg-white text-sm ${
            error ? "border-red-400 focus-visible:ring-red-300" : ""
          } ${inputProps.className || ""}`}
        />
      </div>
      {error && <p className="text-xs text-red-500">{error}</p>}
    </div>
  );
}

/* ─── Section header ─── */
function SectionHeader({ icon: Icon, label }: { icon: React.ElementType; label: string }) {
  return (
    <div className="flex items-center gap-2 mb-3">
      <div
        className="w-7 h-7 rounded-lg flex items-center justify-center shrink-0"
        style={{ background: "#05946715" }}
      >
        <Icon className="w-3.5 h-3.5" style={{ color: "#059467" }} />
      </div>
      <D className="text-sm font-bold text-foreground">{label}</D>
    </div>
  );
}

/* ─── Checkout form (inside Elements) ─── */
function CheckoutForm({
  bookingId,
  amount,
  onSuccess,
}: {
  bookingId: number;
  amount: number;
  onSuccess: () => void;
}) {
  const stripe = useStripe();
  const elements = useElements();
  const { toast } = useToast();

  const [isProcessing, setIsProcessing] = useState(false);
  const [stripeReady, setStripeReady] = useState(false);
  const [errorMsg, setErrorMsg] = useState("");

  /* Contact + address state */
  const [name, setName] = useState("");
  const [email, setEmail] = useState("");
  const [phone, setPhone] = useState("");
  const [line1, setLine1] = useState("");
  const [line2, setLine2] = useState("");
  const [city, setCity] = useState("");
  const [postcode, setPostcode] = useState("");

  /* Validation errors */
  const [errs, setErrs] = useState<Record<string, string>>({});

  const validate = () => {
    const e: Record<string, string> = {};
    if (!name.trim()) e.name = "Full name is required";
    if (!email.trim()) e.email = "Email address is required";
    else if (!/\S+@\S+\.\S+/.test(email)) e.email = "Enter a valid email";
    if (!phone.trim()) e.phone = "Phone number is required";
    if (!line1.trim()) e.line1 = "Address line 1 is required";
    if (!city.trim()) e.city = "City is required";
    if (!postcode.trim()) e.postcode = "Postcode is required";
    setErrs(e);
    return Object.keys(e).length === 0;
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!stripe || !elements) return;
    if (!validate()) return;

    setIsProcessing(true);
    setErrorMsg("");

    const { error, paymentIntent } = await stripe.confirmPayment({
      elements,
      redirect: "if_required",
      confirmParams: {
        payment_method_data: {
          billing_details: {
            name,
            email,
            phone,
            address: {
              line1,
              line2: line2 || undefined,
              city,
              postal_code: postcode,
              country: "GB",
            },
          },
        },
      },
    });

    if (error) {
      setErrorMsg(error.message || "Payment failed. Please try again.");
      setIsProcessing(false);
      return;
    }

    if (paymentIntent?.status === "succeeded") {
      try {
        await apiRequest("POST", "/api/stripe/confirm-payment", {
          paymentIntentId: paymentIntent.id,
          bookingId,
        });
        queryClient.invalidateQueries({ queryKey: ["/api/bookings"] });
        onSuccess();
      } catch (err: any) {
        toast({
          title: "Error confirming payment",
          description: err.message,
          variant: "destructive",
        });
      }
    } else {
      setErrorMsg("Payment was not completed. Please try again.");
    }

    setIsProcessing(false);
  };

  return (
    <form onSubmit={handleSubmit} className="space-y-5 pb-10">
      {/* ── Contact details ── */}
      <div className="bg-white border border-border rounded-2xl p-5 shadow-sm">
        <SectionHeader icon={User} label="Your details" />
        <div className="space-y-3">
          <Field
            label="Full name"
            icon={User}
            type="text"
            placeholder="Jane Smith"
            value={name}
            onChange={e => setName(e.target.value)}
            error={errs.name}
            autoComplete="name"
            data-testid="input-name"
          />
          <Field
            label="Email address"
            icon={Mail}
            type="email"
            placeholder="jane@example.com"
            value={email}
            onChange={e => setEmail(e.target.value)}
            error={errs.email}
            autoComplete="email"
            data-testid="input-email"
          />
          <Field
            label="Phone number"
            icon={Phone}
            type="tel"
            placeholder="+44 7700 900000"
            value={phone}
            onChange={e => setPhone(e.target.value)}
            error={errs.phone}
            autoComplete="tel"
            data-testid="input-phone"
          />
        </div>
      </div>

      {/* ── Billing address ── */}
      <div className="bg-white border border-border rounded-2xl p-5 shadow-sm">
        <SectionHeader icon={MapPin} label="Billing address" />
        <div className="space-y-3">
          <Field
            label="Address line 1"
            icon={MapPin}
            type="text"
            placeholder="123 High Street"
            value={line1}
            onChange={e => setLine1(e.target.value)}
            error={errs.line1}
            autoComplete="address-line1"
            data-testid="input-address-line1"
          />
          <div className="space-y-1.5">
            <Label className="text-xs font-semibold text-muted-foreground uppercase tracking-wide">
              Address line 2 <span className="normal-case font-normal">(optional)</span>
            </Label>
            <Input
              type="text"
              placeholder="Flat, apartment, etc."
              value={line2}
              onChange={e => setLine2(e.target.value)}
              autoComplete="address-line2"
              className="h-12 rounded-xl border-border bg-white text-sm"
              data-testid="input-address-line2"
            />
          </div>
          <div className="grid grid-cols-2 gap-3">
            <Field
              label="City"
              icon={MapPin}
              type="text"
              placeholder="London"
              value={city}
              onChange={e => setCity(e.target.value)}
              error={errs.city}
              autoComplete="address-level2"
              data-testid="input-city"
            />
            <Field
              label="Postcode"
              icon={MapPin}
              type="text"
              placeholder="SW1A 1AA"
              value={postcode}
              onChange={e => setPostcode(e.target.value.toUpperCase())}
              error={errs.postcode}
              autoComplete="postal-code"
              data-testid="input-postcode"
            />
          </div>
        </div>
      </div>

      {/* ── Payment ── */}
      <div className="bg-white border border-border rounded-2xl p-5 shadow-sm">
        <SectionHeader icon={CreditCard} label="Card payment" />
        <div
          className={`transition-opacity duration-300 ${stripeReady ? "opacity-100" : "opacity-0"}`}
        >
          <PaymentElement
            onReady={() => setStripeReady(true)}
            options={{
              layout: "tabs",
              fields: {
                billingDetails: "never",
              },
            }}
          />
        </div>
        {!stripeReady && (
          <div className="flex justify-center py-6">
            <Loader2 className="w-5 h-5 animate-spin text-muted-foreground" />
          </div>
        )}
      </div>

      {errorMsg && (
        <div className="bg-red-50 border border-red-200 rounded-xl px-4 py-3">
          <p className="text-red-600 text-sm">{errorMsg}</p>
        </div>
      )}

      <div className="flex items-center gap-2 text-xs text-muted-foreground">
        <Lock className="w-3.5 h-3.5 shrink-0" />
        <span>Your payment details are encrypted and secured by Stripe</span>
      </div>

      <Button
        type="submit"
        disabled={!stripe || isProcessing}
        className="w-full h-14 rounded-xl font-bold text-base text-white"
        style={{ background: "#059467", fontFamily: "var(--font-display)" }}
        data-testid="button-pay"
      >
        {isProcessing ? (
          <Loader2 className="w-5 h-5 animate-spin" />
        ) : (
          `Pay £${amount}`
        )}
      </Button>
    </form>
  );
}

/* ─── Success screen ─── */
function PaymentSuccess({ booking }: { booking: Booking }) {
  const [, setLocation] = useLocation();
  return (
    <div className="flex-1 flex flex-col items-center justify-center px-6 text-center py-10">
      <div
        className="w-28 h-28 rounded-full flex items-center justify-center mx-auto mb-6"
        style={{ background: "#05946720" }}
      >
        <CheckCircle2 className="w-16 h-16" style={{ color: "#059467" }} />
      </div>
      <D className="text-2xl font-bold text-foreground block mb-2">Payment Confirmed!</D>
      <p className="text-muted-foreground text-sm mb-2">
        Your {booking.serviceType} clean on{" "}
        <strong>{format(new Date(booking.date), "EEE d MMM")}</strong> is booked.
      </p>
      <p className="text-muted-foreground text-sm mb-8">
        We'll be in touch shortly to confirm your cleaner.
      </p>
      <div className="flex items-center gap-3 bg-green-50 border border-green-200 rounded-2xl px-5 py-4 mb-8 w-full max-w-xs">
        <ShieldCheck className="w-6 h-6 text-green-600 shrink-0" />
        <div className="text-left">
          <p className="text-sm font-semibold text-green-800">Cashless, hassle-free</p>
          <p className="text-xs text-green-700">No cash needed. Billed automatically.</p>
        </div>
      </div>
      <Button
        className="w-full h-14 rounded-xl font-bold text-base text-white"
        style={{ background: "#059467", fontFamily: "var(--font-display)" }}
        onClick={() => setLocation("/dashboard")}
        data-testid="button-view-bookings"
      >
        View my bookings
      </Button>
    </div>
  );
}

/* ─── Main page ─── */
export default function Payment() {
  const { isAuthenticated, isLoading: authLoading } = useAuth();
  const searchString = useSearch();
  const [, setLocation] = useLocation();
  const params = new URLSearchParams(searchString);
  const bookingId = Number(params.get("bookingId"));

  const [clientSecret, setClientSecret] = useState<string | null>(null);
  const [stripePromise, setStripePromise] = useState<any>(null);
  const [loading, setLoading] = useState(true);
  const [success, setSuccess] = useState(false);
  const [error, setError] = useState("");

  useEffect(() => {
    if (!authLoading && !isAuthenticated) window.location.href = "/login";
  }, [authLoading, isAuthenticated]);

  const { data: booking } = useQuery<Booking>({
    queryKey: ["/api/bookings", bookingId],
    queryFn: () =>
      fetch(`/api/bookings/${bookingId}`, { credentials: "include" }).then(r => r.json()),
    enabled: !!bookingId && isAuthenticated,
  });

  useEffect(() => {
    if (!isAuthenticated || !bookingId) return;
    const pk = import.meta.env.VITE_STRIPE_PUBLISHABLE_KEY as string;
    if (!pk) {
      setError("Stripe is not configured. Please contact support.");
      setLoading(false);
      return;
    }
    setStripePromise(loadStripe(pk));

    const init = async () => {
      try {
        const piRes = await fetch("/api/stripe/create-payment-intent", {
          method: "POST",
          headers: { "Content-Type": "application/json" },
          credentials: "include",
          body: JSON.stringify({ bookingId }),
        });
        if (!piRes.ok) {
          const err = await piRes.json();
          throw new Error(err.message);
        }
        const { clientSecret: secret } = await piRes.json();
        setClientSecret(secret);
      } catch (err: any) {
        setError(err.message || "Failed to set up payment");
      } finally {
        setLoading(false);
      }
    };
    init();
  }, [isAuthenticated, bookingId]);

  if (authLoading || !isAuthenticated) {
    return (
      <div className="min-h-screen flex items-center justify-center bg-background">
        <Loader2 className="w-8 h-8 animate-spin text-primary" />
      </div>
    );
  }

  if (!bookingId) {
    return (
      <div className="min-h-screen bg-background flex flex-col items-center justify-center px-6 text-center">
        <D className="text-xl font-bold mb-2">No booking selected</D>
        <Button
          onClick={() => setLocation("/dashboard")}
          className="mt-4 rounded-xl text-white"
          style={{ background: "#059467" }}
        >
          Go to my bookings
        </Button>
      </div>
    );
  }

  return (
    <div className="min-h-screen bg-background flex flex-col">
      <AppHeader title="Secure checkout" />

      <main className="flex-1 flex flex-col px-5 pt-5">
        {success && booking ? (
          <PaymentSuccess booking={booking} />
        ) : loading ? (
          <div className="flex-1 flex items-center justify-center">
            <Loader2 className="w-8 h-8 animate-spin text-primary" />
          </div>
        ) : error ? (
          <div className="flex-1 flex flex-col items-center justify-center text-center px-4">
            <D className="text-lg font-bold text-foreground mb-2">Payment unavailable</D>
            <p className="text-muted-foreground text-sm mb-6">{error}</p>
            <Button
              onClick={() => setLocation("/dashboard")}
              className="rounded-xl h-12 font-bold text-white"
              style={{ background: "#059467" }}
            >
              Back to bookings
            </Button>
          </div>
        ) : clientSecret && stripePromise && booking ? (
          <div className="space-y-5">
            {/* Booking summary */}
            <div
              className="rounded-2xl p-5 shadow-sm"
              style={{ background: "#05946710", border: "1px solid #05946730" }}
            >
              <div className="flex items-start justify-between">
                <div>
                  <D className="font-bold text-foreground text-base block capitalize">
                    {booking.serviceType} Cleaning
                  </D>
                  <p className="text-sm text-muted-foreground mt-0.5">
                    {format(new Date(booking.date), "EEE d MMM yyyy")} at{" "}
                    {format(new Date(booking.date), "h:mm a")}
                  </p>
                </div>
                <div className="text-right">
                  <D className="text-2xl font-bold" style={{ color: "#059467" }}>
                    £{booking.price}
                  </D>
                  <p className="text-xs text-muted-foreground">total due</p>
                </div>
              </div>
            </div>

            {/* Checkout form */}
            <Elements
              stripe={stripePromise}
              options={{
                clientSecret,
                appearance: {
                  theme: "stripe",
                  variables: {
                    colorPrimary: "#059467",
                    borderRadius: "10px",
                    fontFamily: "Inter, sans-serif",
                    colorBackground: "#ffffff",
                  },
                },
              }}
            >
              <CheckoutForm
                bookingId={bookingId}
                amount={booking.price!}
                onSuccess={() => setSuccess(true)}
              />
            </Elements>
          </div>
        ) : null}
      </main>
    </div>
  );
}
