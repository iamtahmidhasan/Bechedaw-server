import type { Request, Response } from "express";
import * as orderService from "./order.service.js";
import { createOrderSchema, updateOrderStatusSchema } from "./order.validation.js";

export async function createOrder(req: Request, res: Response) {
  const { listingId, shippingAddress } = createOrderSchema.parse(req.body);
  const order = await orderService.createOrder(
    req.user!.id,
    listingId,
    shippingAddress,
  );
  res.status(201).json({
    success: true,
    message: "Order created",
    data: order,
  });
}

export async function getMyOrders(req: Request, res: Response) {
  const orders = await orderService.getOrdersByBuyer(req.user!.id);
  res.json({ success: true, data: orders });
}

export async function getMySales(req: Request, res: Response) {
  const sales = await orderService.getOrdersBySeller(req.user!.id);
  res.json({ success: true, data: sales });
}

export async function getOrderById(req: Request, res: Response) {
  const order = await orderService.getOrderById(
    String(req.params.id),
    req.user!.id,
    req.user!.role,
  );
  if (!order) {
    res.status(404).json({ success: false, message: "Order not found" });
    return;
  }
  res.json({ success: true, data: order });
}

export async function updateOrderStatus(req: Request, res: Response) {
  const { status } = updateOrderStatusSchema.parse(req.body);
  const updated = await orderService.updateOrderStatus(
    String(req.params.id),
    req.user!.id,
    req.user!.role,
    status,
  );
  if (!updated) {
    res.status(404).json({ success: false, message: "Order not found" });
    return;
  }
  res.json({
    success: true,
    message: `Order status updated to ${status}`,
    data: updated,
  });
}

export async function getAllOrdersAdmin(req: Request, res: Response) {
  const orders = await orderService.getAllOrdersAdmin(
    req.query.status as string | undefined,
    req.query.paymentStatus as string | undefined,
  );
  res.json({ success: true, data: orders });
}
