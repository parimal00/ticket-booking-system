import type { ColumnDefinitions, MigrationBuilder } from 'node-pg-migrate';

export const shorthands: ColumnDefinitions | undefined = undefined;

export const up = (pgm: MigrationBuilder): void => {
    pgm.dropConstraint("bookings", "bookings_status_check");

    pgm.addConstraint("bookings", "bookings_status_check", {
        check: "status IN ('pending', 'processing', 'confirmed', 'failed', 'expired')",
    });
};

export const down = (pgm: MigrationBuilder): void => {
    pgm.dropConstraint("bookings", "bookings_status_check");

    pgm.addConstraint("bookings", "bookings_status_check", {
        check: "status IN ('pending', 'confirmed', 'failed', 'expired')",
    });
};