
import { pool } from "./pool.js";

async function seed(): Promise<void> {
  const client = await pool.connect();

  try {
    await client.query("BEGIN");

    //Create the event
    const eventResult = await client.query(
      `
      INSERT INTO events (name, venue, starts_at)
      VALUES ($1, $2, $3)
      RETURNING id
      `,
      [
        "Summer Music Festival",
        "Kathmandu, Nepal",
        "2027-06-15T18:00:00+05:45",
      ],
    );

    const eventId = eventResult.rows[0].id;

    const ticketTiers = [
      { name: "VIP", priceCents: 10000, quantity: 100 },
      { name: "FRONT_ROW", priceCents: 5000, quantity: 200 },
      { name: "GA", priceCents: 1000, quantity: 1000 },
    ];

    //Create ticket tiers and inventory
    for (const tier of ticketTiers) {
      const tierResult = await client.query(
        `
        INSERT INTO ticket_tiers (event_id, name, price_cents)
        VALUES ($1, $2, $3)
        RETURNING id
        `,
        [eventId, tier.name, tier.priceCents],
      );

      const ticketTierId = tierResult.rows[0].id;

      await client.query(
        `
        INSERT INTO ticket_inventory (
          ticket_tier_id,
          total_quantity,
          available_quantity
        )
        VALUES ($1, $2, $2)
        `,
        [ticketTierId, tier.quantity],
      );
    }

    await client.query("COMMIT");

    console.log("Database seeded successfully!");
    console.log("Event ID:", eventId);
  } catch (error) {
    await client.query("ROLLBACK");
    throw error;
  } finally {
    client.release();
    await pool.end();
  }
}

seed().catch((error: unknown) => {
  console.error("Database seeding failed:", error);
  process.exitCode = 1;
});
