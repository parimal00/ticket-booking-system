import { z } from "zod";

export const createBookingSchema = z.object({
  eventId: z.number().int().positive(),

  items: z
    .array(
      z.object({
        ticketTierId: z.number().int().positive(),
        quantity: z.number().int().positive(),
      }),
    )
    .min(1, "At least one ticket must be selected")
    .max(3, "Too many ticket tiers"),
}).superRefine((booking, ctx) => {
  const ticketTierIds = booking.items.map(
    (item) => item.ticketTierId,
  );

  if (new Set(ticketTierIds).size !== ticketTierIds.length) {
    ctx.addIssue({
      code: "custom",
      message: "Duplicate ticket tiers are not allowed",
      path: ["items"],
    });
  }
});

export type CreateBookingInput = z.infer<typeof createBookingSchema>;