import type { ColumnDefinitions, MigrationBuilder } from 'node-pg-migrate';

export const shorthands: ColumnDefinitions | undefined = undefined;

export async function up(pgm: MigrationBuilder): Promise<void> {
  pgm.createTable('booking_items', {
    id: 'id',
    booking_id: {
      type: 'bigint',
      notNull: true,
      references: 'bookings(id)',
      onDelete: 'CASCADE',
    },
    ticket_tier_id: {
      type: 'bigint',
      notNull: true,
      references: 'ticket_tiers(id)',
    },
    quantity: {
      type: 'integer',
      notNull: true,
    },
    unit_price_cents: {
      type: 'integer',
      notNull: true,
    },
  });

  pgm.addConstraint('booking_items', 'booking_items_quantity_check', {
    check: 'quantity > 0',
  });

  pgm.addConstraint('booking_items', 'booking_items_price_check', {
    check: 'unit_price_cents >= 0',
  });

  pgm.addConstraint('booking_items', 'booking_items_booking_tier_unique', {
    unique: ['booking_id', 'ticket_tier_id'],
  });
}

export async function down(pgm: MigrationBuilder): Promise<void> {
  pgm.dropTable('booking_items');
}