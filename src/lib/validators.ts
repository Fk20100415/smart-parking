// Shared Zod schemas — used by both client forms and server route handlers.

import { z } from "zod";

export const registerSchema = z.object({
  universityId: z
    .string()
    .trim()
    .min(3, "University ID must be at least 3 characters")
    .max(20),
  name: z.string().trim().min(1, "Name is required").max(50),
  password: z.string().min(6, "Password must be at least 6 characters").max(100),
  role: z.enum(["STUDENT", "PROFESSOR"]).default("STUDENT"),
});
export type RegisterInput = z.infer<typeof registerSchema>;

export const loginSchema = z.object({
  universityId: z.string().trim().min(1),
  password: z.string().min(1),
});
export type LoginInput = z.infer<typeof loginSchema>;

export const vehicleSchema = z.object({
  vehicleNumber: z
    .string()
    .trim()
    .min(2, "Vehicle number is too short")
    .max(20, "Vehicle number is too long"),
});
export type VehicleInput = z.infer<typeof vehicleSchema>;

export const createReservationSchema = z.object({
  parkingId: z
    .string()
    .regex(/^P\d+$/i, "Invalid parking ID")
    .transform((s) => s.toUpperCase()),
  startTime: z.string().datetime({ offset: true }).or(
    // Also accept a plain ISO-like value from <input type="datetime-local">
    z
      .string()
      .regex(/^\d{4}-\d{2}-\d{2}T\d{2}:\d{2}(?::\d{2})?$/),
  ),
});
export type CreateReservationInput = z.infer<typeof createReservationSchema>;
