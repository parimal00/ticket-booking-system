import type { ColumnDefinitions, MigrationBuilder } from 'node-pg-migrate';

export const shorthands: ColumnDefinitions | undefined = undefined;

export async function up(pgm: MigrationBuilder): Promise<void> {
  pgm.createIndex('ticket_tiers', 'event_id', {
    name: 'idx_ticket_tiers_event_id',
  });

  pgm.createIndex('bookings', ['user_id', 'created_at'], {
    name: 'idx_bookings_user_id_created_at',
  });

  pgm.createIndex('booking_items', 'booking_id', {
    name: 'idx_booking_items_booking_id',
  });
}

export async function down(pgm: MigrationBuilder): Promise<void> {
  pgm.dropIndex('booking_items', 'booking_id', {
    name: 'idx_booking_items_booking_id',
  });

  pgm.dropIndex('bookings', ['user_id', 'created_at'], {
    name: 'idx_bookings_user_id_created_at',
  });

  pgm.dropIndex('ticket_tiers', 'event_id', {
    name: 'idx_ticket_tiers_event_id',
  });
}