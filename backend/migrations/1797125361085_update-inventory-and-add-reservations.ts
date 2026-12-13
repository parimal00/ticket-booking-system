
import type { ColumnDefinitions, MigrationBuilder } from 'node-pg-migrate';

export const shorthands: ColumnDefinitions | undefined = undefined;

export async function up(pgm: MigrationBuilder): Promise<void> {
  pgm.dropColumn('ticket_inventory', 'available_quantity');

  pgm.dropConstraint('bookings', 'bookings_status_check');

  pgm.addConstraint('bookings', 'bookings_status_check', {
    check: "status IN ('pending', 'processing', 'confirmed', 'failed', 'expired')",
  });

  pgm.createTable('ticket_reservations', {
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
      references: 'ticket_inventory(ticket_tier_id)',
      onDelete: 'RESTRICT',
    },
    reserved_quantity: {
      type: 'integer',
      notNull: true,
    },
    expires_at: {
      type: 'timestamptz',
      notNull: true,
    },
    status: {
      type: 'varchar(20)',
      notNull: true,
      default: 'active',
    },
    created_at: {
      type: 'timestamptz',
      notNull: true,
      default: pgm.func('NOW()'),
    },
    updated_at: {
      type: 'timestamptz',
      notNull: true,
      default: pgm.func('NOW()'),
    },
  });

  pgm.addConstraint('ticket_reservations', 'ticket_reservations_quantity_check', {
    check: 'reserved_quantity > 0',
  });

  pgm.addConstraint('ticket_reservations', 'ticket_reservations_status_check', {
    check: "status IN ('active', 'confirmed', 'released')",
  });

  pgm.addConstraint('ticket_reservations', 'ticket_reservations_booking_tier_unique', {
    unique: ['booking_id', 'ticket_tier_id'],
  });

  pgm.createIndex('ticket_reservations', ['ticket_tier_id', 'expires_at'], {
    name: 'ticket_reservations_availability_idx',
    where: "status = 'active'",
  });

  pgm.createIndex('ticket_reservations', ['booking_id'], {
    name: 'ticket_reservations_booking_id_idx',
  });
}

export async function down(pgm: MigrationBuilder): Promise<void> {
  pgm.dropTable('ticket_reservations');

  pgm.dropColumn('bookings', 'updated_at');

  pgm.dropConstraint('bookings', 'bookings_status_check');

  pgm.addConstraint('bookings', 'bookings_status_check', {
    check: "status IN ('confirmed', 'failed')",
  });

  pgm.addColumn('ticket_inventory', {
    available_quantity: {
      type: 'integer',
      notNull: true,
      default: 0,
    },
  });
}
