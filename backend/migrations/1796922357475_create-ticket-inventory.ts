import type { ColumnDefinitions, MigrationBuilder } from 'node-pg-migrate';

export const shorthands: ColumnDefinitions | undefined = undefined;

export async function up(pgm: MigrationBuilder): Promise<void> {
  pgm.createTable('ticket_inventory', {
    ticket_tier_id: {
      type: 'bigint',
      primaryKey: true,
      notNull: true,
      references: 'ticket_tiers(id)',
      onDelete: 'CASCADE',
    },
    total_quantity: {
      type: 'integer',
      notNull: true,
    },
    available_quantity: {
      type: 'integer',
      notNull: true,
    },
    updated_at: {
      type: 'timestamptz',
      notNull: true,
      default: pgm.func('NOW()'),
    },
  });

  pgm.addConstraint('ticket_inventory', 'ticket_inventory_total_check', {
    check: 'total_quantity >= 0',
  });

  pgm.addConstraint('ticket_inventory', 'ticket_inventory_available_check', {
    check: 'available_quantity >= 0 AND available_quantity <= total_quantity',
  });
}

export async function down(pgm: MigrationBuilder): Promise<void> {
  pgm.dropTable('ticket_inventory');
}