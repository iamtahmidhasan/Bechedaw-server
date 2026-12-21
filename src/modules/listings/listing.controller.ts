import type { Request, Response } from "express";
import * as listingService from "./listing.service.js";
import {
  createListingSchema,
  toggleFeatureSchema,
  updateListingSchema,
  updateListingStatusSchema,
} from "./listing.validation.js";

export async function createListing(req: Request, res: Response) {
  const parsed = createListingSchema.parse(req.body);
  const listing = await listingService.createListing(req.user!.id, parsed);
  res.status(201).json({
    success: true,
    message: "Listing created and pending admin approval",
    data: listing,
  });
}

export async function getPublicListings(req: Request, res: Response) {
  const result = await listingService.getPublicListings({
    search: req.query.search as string | undefined,
    category: req.query.category as string | undefined,
    minPrice: req.query.minPrice ? Number(req.query.minPrice) : undefined,
    maxPrice: req.query.maxPrice ? Number(req.query.maxPrice) : undefined,
    condition: req.query.condition as string | undefined,
    location: req.query.location as string | undefined,
    featured: req.query.featured === "true",
    sort: req.query.sort as string | undefined,
    page: req.query.page ? Number(req.query.page) : undefined,
    limit: req.query.limit ? Number(req.query.limit) : undefined,
  });

  res.json({
    success: true,
    meta: result.meta,
    data: result.listings,
  });
}

export async function getListingById(req: Request, res: Response) {
  const listing = await listingService.getListingById(String(req.params.id));
  if (!listing) {
    res.status(404).json({ success: false, message: "Listing not found" });
    return;
  }
  res.json({ success: true, data: listing });
}

export async function getMyListings(req: Request, res: Response) {
  const listings = await listingService.getSellerListings(req.user!.id);
  res.json({ success: true, data: listings });
}

export async function updateListing(req: Request, res: Response) {
  const parsed = updateListingSchema.parse(req.body);
  const updated = await listingService.updateListing(
    String(req.params.id),
    req.user!.id,
    req.user!.role,
    parsed,
  );
  if (!updated) {
    res.status(404).json({ success: false, message: "Listing not found" });
    return;
  }
  res.json({ success: true, message: "Listing updated", data: updated });
}

export async function deleteListing(req: Request, res: Response) {
  const result = await listingService.deleteListing(
    String(req.params.id),
    req.user!.id,
    req.user!.role,
  );
  if (!result) {
    res.status(404).json({ success: false, message: "Listing not found" });
    return;
  }
  res.json({
    success: true,
    message: result.archived
      ? "Listing archived to preserve order history"
      : "Listing deleted",
  });
}

export async function getAllListingsAdmin(req: Request, res: Response) {
  const result = await listingService.getAllListingsAdmin(
    req.query.status as string | undefined,
    req.query.search as string | undefined,
    req.query.page ? Number(req.query.page) : 1,
    req.query.limit ? Number(req.query.limit) : 20,
  );
  res.json({ success: true, meta: result.meta, data: result.listings });
}

export async function updateListingStatus(req: Request, res: Response) {
  const { status } = updateListingStatusSchema.parse(req.body);
  const updated = await listingService.updateListingStatus(
    String(req.params.id),
    status,
  );
  if (!updated) {
    res.status(404).json({ success: false, message: "Listing not found" });
    return;
  }
  res.json({
    success: true,
    message: `Listing status updated to ${status}`,
    data: updated,
  });
}

export async function toggleFeatureListing(req: Request, res: Response) {
  const { isFeatured } = toggleFeatureSchema.parse(req.body);
  const updated = await listingService.toggleFeatureListing(
    String(req.params.id),
    isFeatured,
  );
  if (!updated) {
    res.status(404).json({ success: false, message: "Listing not found" });
    return;
  }
  res.json({
    success: true,
    message: isFeatured ? "Listing featured" : "Listing unfeatured",
    data: updated,
  });
}
