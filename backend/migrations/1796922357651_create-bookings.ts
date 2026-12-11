import type { ColumnDefinitions, MigrationBuilder } from 'node-pg-migrate';

export const shorthands: ColumnDefinitions | undefined = undefined;

export async function up(pgm: MigrationBuilder): Promise<void> {
  pgm.createTable('bookings', {
    id: 'id',
    user_id: {
      type: 'varchar(100)',
      notNull: true,
    },
    idempotency_key: {
      type: 'varchar(100)',
      notNull: true,
    },
    status: {
      type: 'varchar(20)',
      notNull: true,
    },
    total_amount_cents: {
      type: 'integer',
      notNull: true,
    },
    created_at: {
      type: 'timestamptz',
      notNull: true,
      default: pgm.func('NOW()'),
    },
  });

  pgm.addConstraint('bookings', 'bookings_status_check', {
    check: "status IN ('confirmed', 'failed')",
  });

  pgm.addConstraint('bookings', 'bookings_amount_check', {
    check: 'total_amount_cents >= 0',
  });

  pgm.addConstraint('bookings', 'bookings_user_idempotency_unique', {
    unique: ['user_id', 'idempotency_key'],
  });
}

export async function down(pgm: MigrationBuilder): Promise<void> {
  pgm.dropTable('bookings');
}