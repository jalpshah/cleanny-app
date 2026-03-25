import type { Express } from "express";
import type { Server } from "http";
import { storage } from "./storage";
import { api } from "@shared/routes";
import { z } from "zod";
import { setupAuth, registerAuthRoutes, isAuthenticated } from "./replit_integrations/auth";
import { insertCleanerSchema, insertReviewSchema } from "@shared/schema";
import { stripe } from "./stripe";

export async function registerRoutes(httpServer: Server, app: Express): Promise<Server> {
  await setupAuth(app);
  registerAuthRoutes(app);

  /* ══════════════════════════════════════════════════════
     Customer — Bookings
  ══════════════════════════════════════════════════════ */

  app.get(api.bookings.list.path, isAuthenticated, async (req: any, res) => {
    const items = await storage.getBookings(req.user.claims.sub);
    res.json(items);
  });

  app.get(api.bookings.get.path, isAuthenticated, async (req: any, res) => {
    const b = await storage.getBooking(Number(req.params.id));
    if (!b || b.userId !== req.user.claims.sub) return res.status(404).json({ message: 'Booking not found' });
    res.json(b);
  });

  app.post(api.bookings.create.path, isAuthenticated, async (req: any, res) => {
    try {
      const input = api.bookings.create.input.parse(req.body);
      const b = await storage.createBooking(req.user.claims.sub, input);
      res.status(201).json(b);
    } catch (err) {
      if (err instanceof z.ZodError) return res.status(400).json({ message: err.errors[0].message });
      throw err;
    }
  });

  app.patch(api.bookings.update.path, isAuthenticated, async (req: any, res) => {
    try {
      const b = await storage.getBooking(Number(req.params.id));
      if (!b || b.userId !== req.user.claims.sub) return res.status(404).json({ message: 'Not found' });
      const input = api.bookings.update.input.parse(req.body);
      res.json(await storage.updateBooking(b.id, input));
    } catch (err) {
      if (err instanceof z.ZodError) return res.status(400).json({ message: err.errors[0].message });
      throw err;
    }
  });

  app.post(api.bookings.cancel.path, isAuthenticated, async (req: any, res) => {
    const b = await storage.getBooking(Number(req.params.id));
    if (!b || b.userId !== req.user.claims.sub) return res.status(404).json({ message: 'Not found' });
    res.json(await storage.cancelBooking(b.id));
  });

  // Reschedule
  app.get('/api/bookings/:id', isAuthenticated, async (req: any, res) => {
    const id = Number(req.params.id);
    const booking = await storage.getBooking(id);
    if (!booking || booking.userId !== req.user.claims.sub) {
      return res.status(404).json({ message: 'Booking not found' });
    }
    res.json(booking);
  });

  app.post('/api/bookings/:id/reschedule', isAuthenticated, async (req: any, res) => {
    try {
      const b = await storage.getBooking(Number(req.params.id));
      if (!b || b.userId !== req.user.claims.sub) return res.status(404).json({ message: 'Not found' });
      if (!['pending', 'confirmed'].includes(b.status)) {
        return res.status(400).json({ message: 'Cannot reschedule this booking' });
      }
      const { date } = z.object({ date: z.string() }).parse(req.body);
      res.json(await storage.rescheduleBooking(b.id, new Date(date)));
    } catch (err) {
      if (err instanceof z.ZodError) return res.status(400).json({ message: err.errors[0].message });
      throw err;
    }
  });

  // Submit review
  app.post('/api/bookings/:id/review', isAuthenticated, async (req: any, res) => {
    try {
      const b = await storage.getBooking(Number(req.params.id));
      if (!b || b.userId !== req.user.claims.sub) return res.status(404).json({ message: 'Not found' });
      const existing = await storage.getBookingReview(b.id);
      if (existing) return res.status(409).json({ message: 'Already reviewed' });
      const data = insertReviewSchema.parse({ ...req.body, bookingId: b.id, cleanerId: b.cleanerId });
      res.status(201).json(await storage.createReview(req.user.claims.sub, data));
    } catch (err) {
      if (err instanceof z.ZodError) return res.status(400).json({ message: err.errors[0].message });
      throw err;
    }
  });

  // Get review for booking
  app.get('/api/bookings/:id/review', isAuthenticated, async (req: any, res) => {
    const b = await storage.getBooking(Number(req.params.id));
    if (!b || b.userId !== req.user.claims.sub) return res.status(404).json({ message: 'Not found' });
    const r = await storage.getBookingReview(b.id);
    if (!r) return res.status(404).json({ message: 'No review' });
    res.json(r);
  });

  /* ══════════════════════════════════════════════════════
     Cleaner Portal
  ══════════════════════════════════════════════════════ */

  // Who am I as a cleaner?
  app.get('/api/cleaner/me', isAuthenticated, async (req: any, res) => {
    const c = await storage.getCleanerByReplitUserId(req.user.claims.sub);
    if (!c) return res.status(404).json({ message: 'Not a cleaner account' });
    res.json(c);
  });

  // Cleaner's jobs
  app.get('/api/cleaner/jobs', isAuthenticated, async (req: any, res) => {
    const c = await storage.getCleanerByReplitUserId(req.user.claims.sub);
    if (!c) return res.status(404).json({ message: 'Not a cleaner account' });
    res.json(await storage.getCleanerJobs(c.id));
  });

  // Cleaner's reviews
  app.get('/api/cleaner/reviews', isAuthenticated, async (req: any, res) => {
    const c = await storage.getCleanerByReplitUserId(req.user.claims.sub);
    if (!c) return res.status(404).json({ message: 'Not a cleaner account' });
    res.json(await storage.getCleanerReviews(c.id));
  });

  // Accept job
  app.post('/api/cleaner/jobs/:id/accept', isAuthenticated, async (req: any, res) => {
    try {
      const c = await storage.getCleanerByReplitUserId(req.user.claims.sub);
      if (!c) return res.status(403).json({ message: 'Not a cleaner account' });
      res.json(await storage.acceptJob(c.id, Number(req.params.id)));
    } catch (err) {
      res.status(400).json({ message: (err as Error).message });
    }
  });

  // Decline job
  app.post('/api/cleaner/jobs/:id/decline', isAuthenticated, async (req: any, res) => {
    try {
      const c = await storage.getCleanerByReplitUserId(req.user.claims.sub);
      if (!c) return res.status(403).json({ message: 'Not a cleaner account' });
      res.json(await storage.declineJob(c.id, Number(req.params.id)));
    } catch (err) {
      res.status(400).json({ message: (err as Error).message });
    }
  });

  // Check in
  app.post('/api/cleaner/jobs/:id/checkin', isAuthenticated, async (req: any, res) => {
    try {
      const c = await storage.getCleanerByReplitUserId(req.user.claims.sub);
      if (!c) return res.status(403).json({ message: 'Not a cleaner account' });
      res.json(await storage.checkIn(c.id, Number(req.params.id)));
    } catch (err) {
      res.status(400).json({ message: (err as Error).message });
    }
  });

  // Check out
  app.post('/api/cleaner/jobs/:id/checkout', isAuthenticated, async (req: any, res) => {
    try {
      const c = await storage.getCleanerByReplitUserId(req.user.claims.sub);
      if (!c) return res.status(403).json({ message: 'Not a cleaner account' });
      res.json(await storage.checkOut(c.id, Number(req.params.id)));
    } catch (err) {
      res.status(400).json({ message: (err as Error).message });
    }
  });

  /* ══════════════════════════════════════════════════════
     Admin — Bookings
  ══════════════════════════════════════════════════════ */

  app.get('/api/admin/bookings', isAuthenticated, async (_req, res) => {
    res.json(await storage.getAllBookings());
  });

  app.post('/api/admin/bookings/:id/assign', isAuthenticated, async (req, res) => {
    try {
      const { cleanerId } = z.object({ cleanerId: z.number() }).parse(req.body);
      res.json(await storage.assignCleaner(Number(req.params.id), cleanerId));
    } catch (err) {
      if (err instanceof z.ZodError) return res.status(400).json({ message: err.errors[0].message });
      res.status(400).json({ message: (err as Error).message });
    }
  });

  app.patch('/api/admin/bookings/:id/status', isAuthenticated, async (req, res) => {
    try {
      const { status } = z.object({
        status: z.enum(['pending', 'confirmed', 'completed', 'cancelled']),
      }).parse(req.body);
      res.json(await storage.updateBookingStatus(Number(req.params.id), status));
    } catch (err) {
      if (err instanceof z.ZodError) return res.status(400).json({ message: err.errors[0].message });
      throw err;
    }
  });

  /* ══════════════════════════════════════════════════════
     Admin — Cleaners
  ══════════════════════════════════════════════════════ */

  app.get('/api/cleaners', isAuthenticated, async (_req, res) => {
    res.json(await storage.getCleaners());
  });

  app.get('/api/cleaners/:id', isAuthenticated, async (req, res) => {
    const c = await storage.getCleaner(Number(req.params.id));
    if (!c) return res.status(404).json({ message: 'Not found' });
    res.json(c);
  });

  app.get('/api/cleaners/:id/bookings', isAuthenticated, async (req, res) => {
    res.json(await storage.getCleanerBookings(Number(req.params.id)));
  });

  app.post('/api/cleaners', isAuthenticated, async (req, res) => {
    try {
      res.status(201).json(await storage.createCleaner(insertCleanerSchema.parse(req.body)));
    } catch (err) {
      if (err instanceof z.ZodError) return res.status(400).json({ message: err.errors[0].message });
      throw err;
    }
  });

  app.patch('/api/cleaners/:id', isAuthenticated, async (req, res) => {
    try {
      res.json(await storage.updateCleaner(Number(req.params.id), insertCleanerSchema.partial().parse(req.body)));
    } catch (err) {
      if (err instanceof z.ZodError) return res.status(400).json({ message: err.errors[0].message });
      throw err;
    }
  });

  app.delete('/api/cleaners/:id', isAuthenticated, async (req, res) => {
    await storage.deleteCleaner(Number(req.params.id));
    res.status(204).send();
  });

  /* ══════════════════════════════════════════════════════
     Admin — Analytics + Reviews
  ══════════════════════════════════════════════════════ */

  app.get('/api/admin/analytics', isAuthenticated, async (_req, res) => {
    res.json(await storage.getAnalytics());
  });

  app.get('/api/admin/reviews', isAuthenticated, async (_req, res) => {
    res.json(await storage.getAllReviews());
  });

  /* ══════════════════════════════════════════════════════
     Stripe Payments
  ══════════════════════════════════════════════════════ */

  // Return publishable key to frontend
  app.get('/api/stripe/config', (_req, res) => {
    res.json({ publishableKey: process.env.VITE_STRIPE_PUBLISHABLE_KEY || "" });
  });

  // Create a PaymentIntent for a booking
  app.post('/api/stripe/create-payment-intent', isAuthenticated, async (req: any, res) => {
    try {
      const { bookingId } = z.object({ bookingId: z.number() }).parse(req.body);
      const booking = await storage.getBooking(bookingId);
      if (!booking || booking.userId !== req.user.claims.sub) {
        return res.status(404).json({ message: 'Booking not found' });
      }
      if (!booking.price || booking.price <= 0) {
        return res.status(400).json({ message: 'Booking has no price set' });
      }

      const paymentIntent = await stripe.paymentIntents.create({
        amount: booking.price * 100, // pence
        currency: 'gbp',
        metadata: {
          bookingId: String(booking.id),
          userId: req.user.claims.sub,
          serviceType: booking.serviceType,
        },
        description: `Cleanny – ${booking.serviceType} clean on ${new Date(booking.date).toLocaleDateString('en-GB')}`,
      });

      res.json({ clientSecret: paymentIntent.client_secret });
    } catch (err) {
      if (err instanceof z.ZodError) return res.status(400).json({ message: err.errors[0].message });
      throw err;
    }
  });

  // Confirm payment was successful (called after Stripe redirects)
  app.post('/api/stripe/confirm-payment', isAuthenticated, async (req: any, res) => {
    try {
      const { paymentIntentId, bookingId } = z.object({
        paymentIntentId: z.string(),
        bookingId: z.number(),
      }).parse(req.body);

      const booking = await storage.getBooking(bookingId);
      if (!booking || booking.userId !== req.user.claims.sub) {
        return res.status(404).json({ message: 'Booking not found' });
      }

      const pi = await stripe.paymentIntents.retrieve(paymentIntentId);
      if (pi.status !== 'succeeded') {
        return res.status(400).json({ message: `Payment not completed: ${pi.status}` });
      }

      // Mark booking as paid (confirmed)
      const updated = await storage.updateBookingStatus(bookingId, 'confirmed');
      res.json({ booking: updated });
    } catch (err) {
      if (err instanceof z.ZodError) return res.status(400).json({ message: err.errors[0].message });
      throw err;
    }
  });

  return httpServer;
}
