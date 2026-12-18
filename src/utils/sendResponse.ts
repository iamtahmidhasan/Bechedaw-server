import type { Response } from "express";

interface ApiResponse<T> {
  success: boolean;
  statusCode: number;
  message: string;
  meta?: {
    page: number;
    limit: number;
    total: number;
    totalPages: number;
  };
  data?: T;
}

export function sendResponse<T>(res: Response, payload: ApiResponse<T>): void {
  res.status(payload.statusCode).json({
    success: payload.success,
    message: payload.message,
    ...(payload.meta ? { meta: payload.meta } : {}),
    ...(payload.data !== undefined ? { data: payload.data } : {}),
  });
}
