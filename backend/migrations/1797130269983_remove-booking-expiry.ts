import type { ColumnDefinitions, MigrationBuilder } from 'node-pg-migrate';

export const shorthands: ColumnDefinitions | undefined = undefined;

export const up = (pgm: MigrationBuilder): void => {
    pgm.dropConstraint(
        "bookings",
        "bookings_pending_expiry_check",
        { ifExists: true },
    );

    pgm.dropColumn("bookings", "expires_at", {
        ifExists: true,
    });
};

export const down = (pgm: MigrationBuilder): void => {
    pgm.addColumn("bookings", {
        expires_at: {
            type: "timestamptz",
            notNull: false,
        },
    });
};