import { pgTable, text, serial, integer, boolean, timestamp, varchar } from "drizzle-orm/pg-core";
import { createInsertSchema } from "drizzle-zod";
import { z } from "zod";

export * from "./models/auth";

/* ─── Cleaners ────────────────────────────────────────── */
export const cleaners = pgTable("cleaners", {
  id: serial("id").primaryKey(),
  name: varchar("name", { length: 100 }).notNull(),
  email: varchar("email", { length: 100 }),
  phone: varchar("phone", { length: 30 }),
  status: text("status").notNull().default("available"), // available | on_job | inactive | off
  rating: integer("rating").default(5),                  // 1–5 average
  ratingCount: integer("rating_count").notNull().default(0),
  jobCount: integer("job_count").notNull().default(0),
  notes: text("notes"),
  replitUserId: varchar("replit_user_id"),               // link to Replit Auth user
  createdAt: timestamp("created_at").defaultNow(),
});

export const insertCleanerSchema = createInsertSchema(cleaners).omit({
  id: true, createdAt: true, jobCount: true, ratingCount: true,
});

export type Cleaner = typeof cleaners.$inferSelect;
export type InsertCleaner = z.infer<typeof insertCleanerSchema>;

/* ─── Bookings ────────────────────────────────────────── */
export const bookings = pgTable("bookings", {
  id: serial("id").primaryKey(),
  userId: varchar("user_id").notNull(),
  frequency: text("frequency").notNull().default("one-off"),
  serviceType: text("service_type").notNull().default("regular"),
  bedrooms: integer("bedrooms").notNull().default(2),
  bathrooms: integer("bathrooms").notNull().default(1),
  extraTasks: text("extra_tasks").array().default([]),
  keyHolding: boolean("key_holding").default(false),
  date: timestamp("date").notNull(),
  durationHours: integer("duration_hours").notNull(),
  status: text("status").notNull().default("pending"), // pending|confirmed|completed|cancelled
  address: text("address").notNull(),
  postcode: text("postcode"),
  instructions: text("instructions"),
  price: integer("price"),                               // price in £
  cleanerId: integer("cleaner_id"),
  cleanerName: text("cleaner_name"),
  preferredCleanerId: integer("preferred_cleaner_id"),   // customer preference
  jobAccepted: boolean("job_accepted").default(false),
  checkedInAt: timestamp("checked_in_at"),
  checkedOutAt: timestamp("checked_out_at"),
  createdAt: timestamp("created_at").defaultNow(),
});

export const insertBookingSchema = createInsertSchema(bookings).omit({
  id: true, createdAt: true, userId: true, status: true,
});

export type Booking = typeof bookings.$inferSelect;
export type InsertBooking = z.infer<typeof insertBookingSchema>;
export type CreateBookingRequest = InsertBooking;
export type UpdateBookingRequest = Partial<InsertBooking>;
export type BookingResponse = Booking;
export type BookingsListResponse = Booking[];

/* ─── Reviews ─────────────────────────────────────────── */
export const reviews = pgTable("reviews", {
  id: serial("id").primaryKey(),
  bookingId: integer("booking_id").notNull(),
  cleanerId: integer("cleaner_id"),
  userId: varchar("user_id").notNull(),
  rating: integer("rating").notNull(),   // 1–5
  comment: text("comment"),
  createdAt: timestamp("created_at").defaultNow(),
});

export const insertReviewSchema = createInsertSchema(reviews).omit({
  id: true, createdAt: true, userId: true,
});

export type Review = typeof reviews.$inferSelect;
export type InsertReview = z.infer<typeof insertReviewSchema>;
