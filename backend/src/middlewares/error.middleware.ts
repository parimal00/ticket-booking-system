import type { Request, Response, NextFunction } from "express";
import { AppError } from "../utils/app-error.js";

export function errorMiddleware(
  error: unknown,
  _req: Request,
  res: Response,
  _next: NextFunction,
): void {
  if (error instanceof AppError) {
    res.status(error.statusCode).json({
      status: "error",
      message: error.message,
    });

    return;
  }

  console.error("Unexpected application error:", error);

  res.status(500).json({
    status: "error",
    message: "Internal server error",
  });
}