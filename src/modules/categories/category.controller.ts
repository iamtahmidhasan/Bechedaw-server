import type { Request, Response } from "express";
import * as categoryService from "./category.service.js";
import {
  createCategorySchema,
  updateCategorySchema,
} from "./category.validation.js";

export async function getCategories(req: Request, res: Response) {
  const includeInactive = req.query.all === "true";
  const categories = await categoryService.getCategories(includeInactive);
  res.json({ success: true, data: categories });
}

export async function createCategory(req: Request, res: Response) {
  const parsed = createCategorySchema.parse(req.body);
  const category = await categoryService.createCategory(parsed);
  res.status(201).json({
    success: true,
    message: "Category created",
    data: category,
  });
}

export async function updateCategory(req: Request, res: Response) {
  const parsed = updateCategorySchema.parse(req.body);
  const updated = await categoryService.updateCategory(
    String(req.params.id),
    parsed,
  );
  if (!updated) {
    res.status(404).json({ success: false, message: "Category not found" });
    return;
  }
  res.json({ success: true, message: "Category updated", data: updated });
}

export async function deleteCategory(req: Request, res: Response) {
  const deleted = await categoryService.deleteCategory(String(req.params.id));
  if (!deleted) {
    res.status(404).json({ success: false, message: "Category not found" });
    return;
  }
  res.json({ success: true, message: "Category deleted" });
}
