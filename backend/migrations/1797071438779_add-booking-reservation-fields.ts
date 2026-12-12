
import type { ColumnDefinitions, MigrationBuilder } from 'node-pg-migrate';

export const shorthands: ColumnDefinitions | undefined = undefined;

export async function up(pgm: MigrationBuilder): Promise<void> {
  pgm.addColumn('bookings', {
    expires_at: {
      type: 'timestamptz',
      notNull: false,
    },
    updated_at: {
      type: 'timestamptz',
      notNull: true,
      default: pgm.func('NOW()'),
    },
  });

  pgm.dropConstraint('bookings', 'bookings_status_check');

  pgm.addConstraint('bookings', 'bookings_status_check', {
    check: "status IN ('pending', 'confirmed', 'failed', 'expired')",
  });

  pgm.addConstraint('bookings', 'bookings_pending_expiry_check', {
    check: "status <> 'pending' OR expires_at IS NOT NULL",
  });

  pgm.createIndex('bookings', 'expires_at', {
    name: 'bookings_pending_expires_at_index',
    where: "status = 'pending'",
  });
}

export async function down(pgm: MigrationBuilder): Promise<void> {
  pgm.dropIndex('bookings', 'expires_at', {
    name: 'bookings_pending_expires_at_index',
  });

  pgm.dropConstraint('bookings', 'bookings_pending_expiry_check');
  pgm.dropConstraint('bookings', 'bookings_status_check');

  pgm.addConstraint('bookings', 'bookings_status_check', {
    check: "status IN ('confirmed', 'failed')",
  });

  pgm.dropColumn('bookings', ['expires_at', 'updated_at']);
}
