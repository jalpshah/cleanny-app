import { db } from "./db";
import { eq, desc, sql, and } from "drizzle-orm";
import {
  bookings, cleaners, reviews,
  type BookingResponse, type CreateBookingRequest, type UpdateBookingRequest,
  type Cleaner, type InsertCleaner,
  type Review, type InsertReview,
} from "@shared/schema";

export interface IStorage {
  /* ── Customer Bookings ── */
  getBookings(userId: string): Promise<BookingResponse[]>;
  getBooking(id: number): Promise<BookingResponse | undefined>;
  createBooking(userId: string, booking: CreateBookingRequest): Promise<BookingResponse>;
  updateBooking(id: number, updates: UpdateBookingRequest): Promise<BookingResponse>;
  cancelBooking(id: number): Promise<BookingResponse>;
  rescheduleBooking(id: number, date: Date): Promise<BookingResponse>;

  /* ── Admin Bookings ── */
  getAllBookings(): Promise<BookingResponse[]>;
  assignCleaner(bookingId: number, cleanerId: number): Promise<BookingResponse>;
  updateBookingStatus(bookingId: number, status: string): Promise<BookingResponse>;

  /* ── Cleaner Portal ── */
  getCleanerByReplitUserId(userId: string): Promise<Cleaner | undefined>;
  getCleanerJobs(cleanerId: number): Promise<BookingResponse[]>;
  acceptJob(cleanerId: number, bookingId: number): Promise<BookingResponse>;
  declineJob(cleanerId: number, bookingId: number): Promise<BookingResponse>;
  checkIn(cleanerId: number, bookingId: number): Promise<BookingResponse>;
  checkOut(cleanerId: number, bookingId: number): Promise<BookingResponse>;

  /* ── Cleaners ── */
  getCleaners(): Promise<Cleaner[]>;
  getCleaner(id: number): Promise<Cleaner | undefined>;
  createCleaner(data: InsertCleaner): Promise<Cleaner>;
  updateCleaner(id: number, data: Partial<InsertCleaner>): Promise<Cleaner>;
  deleteCleaner(id: number): Promise<void>;
  getCleanerBookings(cleanerId: number): Promise<BookingResponse[]>;

  /* ── Reviews ── */
  createReview(userId: string, data: InsertReview): Promise<Review>;
  getBookingReview(bookingId: number): Promise<Review | undefined>;
  getAllReviews(): Promise<(Review & { cleanerName?: string | null })[]>;
  getCleanerReviews(cleanerId: number): Promise<Review[]>;

  /* ── Analytics ── */
  getAnalytics(): Promise<AdminAnalytics>;
}

export interface AdminAnalytics {
  revenue: { total: number; thisMonth: number; byService: Record<string, number> };
  bookings: { total: number; pending: number; confirmed: number; completed: number; cancelled: number };
  cleaners: { total: number; active: number; onJob: number };
  topCleaners: (Cleaner & { avgRating: number })[];
  revenueByPostcode: { postcode: string; revenue: number }[];
}

/* ═══════════════════════════════════════════════════════ */

export class DatabaseStorage implements IStorage {

  /* ── Customer Bookings ─────────────────────────────── */

  async getBookings(userId: string) {
    return db.select().from(bookings).where(eq(bookings.userId, userId)).orderBy(desc(bookings.date));
  }

  async getBooking(id: number) {
    const [b] = await db.select().from(bookings).where(eq(bookings.id, id));
    return b;
  }

  async createBooking(userId: string, booking: CreateBookingRequest) {
    const [b] = await db.insert(bookings).values({ ...booking, userId, status: 'pending' }).returning();
    return b;
  }

  async updateBooking(id: number, updates: UpdateBookingRequest) {
    const [b] = await db.update(bookings).set(updates).where(eq(bookings.id, id)).returning();
    return b;
  }

  async cancelBooking(id: number) {
    const [b] = await db.update(bookings).set({ status: 'cancelled' }).where(eq(bookings.id, id)).returning();
    return b;
  }

  async rescheduleBooking(id: number, date: Date) {
    const [b] = await db.update(bookings).set({ date }).where(eq(bookings.id, id)).returning();
    return b;
  }

  /* ── Admin Bookings ────────────────────────────────── */

  async getAllBookings() {
    return db.select().from(bookings).orderBy(desc(bookings.date));
  }

  async assignCleaner(bookingId: number, cleanerId: number) {
    const [cleaner] = await db.select().from(cleaners).where(eq(cleaners.id, cleanerId));
    if (!cleaner) throw new Error("Cleaner not found");
    const [b] = await db.update(bookings)
      .set({ cleanerId, cleanerName: cleaner.name, status: 'confirmed', jobAccepted: false })
      .where(eq(bookings.id, bookingId)).returning();
    await db.update(cleaners).set({ status: 'on_job' }).where(eq(cleaners.id, cleanerId));
    return b;
  }

  async updateBookingStatus(bookingId: number, status: string) {
    const booking = await this.getBooking(bookingId);
    const [b] = await db.update(bookings).set({ status }).where(eq(bookings.id, bookingId)).returning();
    if (status === 'completed' && booking?.cleanerId) {
      const [cl] = await db.select().from(cleaners).where(eq(cleaners.id, booking.cleanerId));
      if (cl) {
        await db.update(cleaners)
          .set({ status: 'available', jobCount: cl.jobCount + 1 })
          .where(eq(cleaners.id, booking.cleanerId));
      }
    }
    return b;
  }

  /* ── Cleaner Portal ────────────────────────────────── */

  async getCleanerByReplitUserId(userId: string) {
    const [c] = await db.select().from(cleaners).where(eq(cleaners.replitUserId, userId));
    return c;
  }

  async getCleanerJobs(cleanerId: number) {
    return db.select().from(bookings)
      .where(and(eq(bookings.cleanerId, cleanerId)))
      .orderBy(desc(bookings.date));
  }

  async acceptJob(cleanerId: number, bookingId: number) {
    const booking = await this.getBooking(bookingId);
    if (!booking || booking.cleanerId !== cleanerId) throw new Error("Job not found");
    const [b] = await db.update(bookings).set({ jobAccepted: true }).where(eq(bookings.id, bookingId)).returning();
    return b;
  }

  async declineJob(cleanerId: number, bookingId: number) {
    const booking = await this.getBooking(bookingId);
    if (!booking || booking.cleanerId !== cleanerId) throw new Error("Job not found");
    const [b] = await db.update(bookings)
      .set({ cleanerId: null, cleanerName: null, status: 'pending', jobAccepted: false })
      .where(eq(bookings.id, bookingId)).returning();
    await db.update(cleaners).set({ status: 'available' }).where(eq(cleaners.id, cleanerId));
    return b;
  }

  async checkIn(cleanerId: number, bookingId: number) {
    const booking = await this.getBooking(bookingId);
    if (!booking || booking.cleanerId !== cleanerId) throw new Error("Job not found");
    const [b] = await db.update(bookings)
      .set({ checkedInAt: new Date() })
      .where(eq(bookings.id, bookingId)).returning();
    return b;
  }

  async checkOut(cleanerId: number, bookingId: number) {
    const booking = await this.getBooking(bookingId);
    if (!booking || booking.cleanerId !== cleanerId) throw new Error("Job not found");
    const [b] = await db.update(bookings)
      .set({ checkedOutAt: new Date(), status: 'completed' })
      .where(eq(bookings.id, bookingId)).returning();
    // Bump job count, set available
    const [cl] = await db.select().from(cleaners).where(eq(cleaners.id, cleanerId));
    if (cl) {
      await db.update(cleaners)
        .set({ status: 'available', jobCount: cl.jobCount + 1 })
        .where(eq(cleaners.id, cleanerId));
    }
    return b;
  }

  /* ── Cleaners ──────────────────────────────────────── */

  async getCleaners() {
    return db.select().from(cleaners).orderBy(cleaners.name);
  }

  async getCleaner(id: number) {
    const [c] = await db.select().from(cleaners).where(eq(cleaners.id, id));
    return c;
  }

  async createCleaner(data: InsertCleaner) {
    const [c] = await db.insert(cleaners).values(data).returning();
    return c;
  }

  async updateCleaner(id: number, data: Partial<InsertCleaner>) {
    const [c] = await db.update(cleaners).set(data).where(eq(cleaners.id, id)).returning();
    return c;
  }

  async deleteCleaner(id: number) {
    await db.update(cleaners).set({ status: 'inactive' }).where(eq(cleaners.id, id));
  }

  async getCleanerBookings(cleanerId: number) {
    return db.select().from(bookings)
      .where(eq(bookings.cleanerId, cleanerId))
      .orderBy(desc(bookings.date));
  }

  /* ── Reviews ───────────────────────────────────────── */

  async createReview(userId: string, data: InsertReview) {
    const [r] = await db.insert(reviews).values({ ...data, userId }).returning();
    // Update cleaner's average rating
    if (data.cleanerId) {
      const clReviews = await this.getCleanerReviews(data.cleanerId);
      const allRatings = [...clReviews.map(rv => rv.rating), data.rating];
      const avg = Math.round(allRatings.reduce((a, b) => a + b, 0) / allRatings.length);
      await db.update(cleaners)
        .set({ rating: avg, ratingCount: allRatings.length })
        .where(eq(cleaners.id, data.cleanerId));
    }
    return r;
  }

  async getBookingReview(bookingId: number) {
    const [r] = await db.select().from(reviews).where(eq(reviews.bookingId, bookingId));
    return r;
  }

  async getAllReviews() {
    const allReviews = await db.select().from(reviews).orderBy(desc(reviews.createdAt));
    const allCleaners = await db.select().from(cleaners);
    return allReviews.map(r => ({
      ...r,
      cleanerName: allCleaners.find(c => c.id === r.cleanerId)?.name,
    }));
  }

  async getCleanerReviews(cleanerId: number) {
    return db.select().from(reviews).where(eq(reviews.cleanerId, cleanerId)).orderBy(desc(reviews.createdAt));
  }

  /* ── Analytics ─────────────────────────────────────── */

  async getAnalytics(): Promise<AdminAnalytics> {
    const allBookings = await db.select().from(bookings);
    const allCleaners = await db.select().from(cleaners);

    const now = new Date();
    const startOfMonth = new Date(now.getFullYear(), now.getMonth(), 1);

    const completedBookings = allBookings.filter(b => b.status === 'completed' && b.price);

    const revenue = {
      total: completedBookings.reduce((s, b) => s + (b.price ?? 0), 0),
      thisMonth: completedBookings
        .filter(b => new Date(b.date) >= startOfMonth)
        .reduce((s, b) => s + (b.price ?? 0), 0),
      byService: completedBookings.reduce<Record<string, number>>((acc, b) => {
        acc[b.serviceType] = (acc[b.serviceType] ?? 0) + (b.price ?? 0);
        return acc;
      }, {}),
    };

    const bookingStats = {
      total:     allBookings.length,
      pending:   allBookings.filter(b => b.status === 'pending').length,
      confirmed: allBookings.filter(b => b.status === 'confirmed').length,
      completed: allBookings.filter(b => b.status === 'completed').length,
      cancelled: allBookings.filter(b => b.status === 'cancelled').length,
    };

    const cleanerStats = {
      total:  allCleaners.length,
      active: allCleaners.filter(c => c.status !== 'inactive').length,
      onJob:  allCleaners.filter(c => c.status === 'on_job').length,
    };

    const topCleaners = allCleaners
      .filter(c => c.status !== 'inactive')
      .sort((a, b) => b.jobCount - a.jobCount)
      .slice(0, 5)
      .map(c => ({ ...c, avgRating: c.rating ?? 5 }));

    // Revenue by postcode area (first half of postcode)
    const postcodeMap = new Map<string, number>();
    completedBookings.forEach(b => {
      if (!b.postcode) return;
      const area = b.postcode.trim().split(' ')[0] || b.postcode.slice(0, 3);
      postcodeMap.set(area, (postcodeMap.get(area) ?? 0) + (b.price ?? 0));
    });
    const revenueByPostcode = Array.from(postcodeMap.entries())
      .map(([postcode, revenue]) => ({ postcode, revenue }))
      .sort((a, b) => b.revenue - a.revenue)
      .slice(0, 8);

    return { revenue, bookings: bookingStats, cleaners: cleanerStats, topCleaners, revenueByPostcode };
  }
}

export const storage = new DatabaseStorage();
