import type { Request, Response } from "express";
import * as paymentService from "./payment.service.js";
import { initPaymentSchema, verifyPaymentSchema } from "./payment.validation.js";

export async function initPayment(req: Request, res: Response) {
  const { orderId } = initPaymentSchema.parse(req.body);
  const result = await paymentService.initStripePayment(orderId, req.user!.id);
  res.json({
    success: true,
    message: "Payment session created",
    data: result,
  });
}

export async function verifyPayment(req: Request, res: Response) {
  const { sessionId } = verifyPaymentSchema.parse(req.body);
  const payment = await paymentService.verifyStripePayment(
    sessionId,
    req.user!.id,
  );
  res.json({
    success: true,
    message: "Payment verified successfully",
    data: payment,
  });
}

export async function getMyPayments(req: Request, res: Response) {
  const payments = await paymentService.getMyPayments(req.user!.id);
  res.json({ success: true, data: payments });
}

export async function getAllPaymentsAdmin(_req: Request, res: Response) {
  const payments = await paymentService.getAllPaymentsAdmin();
  res.json({ success: true, data: payments });
}
