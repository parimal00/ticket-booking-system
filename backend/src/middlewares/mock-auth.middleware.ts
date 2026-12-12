import type { Request, Response, NextFunction } from "express";

export function mockAuth(
    req: Request,
    res: Response,
    next: NextFunction,
): void {
    req.user = {
        id: "user-123",
    };

    next();
}