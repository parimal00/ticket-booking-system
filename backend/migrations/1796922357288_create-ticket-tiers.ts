import type { ColumnDefinitions, MigrationBuilder } from 'node-pg-migrate';

export const shorthands: ColumnDefinitions | undefined = undefined;

export async function up(pgm: MigrationBuilder): Promise<void> {
  pgm.createTable('ticket_tiers', {
    id: 'id',
    event_id: {
      type: 'bigint',
      notNull: true,
      references: 'events(id)',
      onDelete: 'CASCADE',
    },
    name: {
      type: 'varchar(30)',
      notNull: true,
    },
    price_cents: {
      type: 'integer',
      notNull: true,
    },
    created_at: {
      type: 'timestamptz',
      notNull: true,
      default: pgm.func('NOW()'),
    },
  });

  pgm.addConstraint('ticket_tiers', 'ticket_tiers_name_check', {
    check: "name IN ('VIP', 'FRONT_ROW', 'GA')",
  });

  pgm.addConstraint('ticket_tiers', 'ticket_tiers_price_check', {
    check: 'price_cents >= 0',
  });

  pgm.addConstraint('ticket_tiers', 'ticket_tiers_event_name_unique', {
    unique: ['event_id', 'name'],
  });
}

export async function down(pgm: MigrationBuilder): Promise<void> {
  pgm.dropTable('ticket_tiers');
}