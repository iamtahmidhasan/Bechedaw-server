export type UserRole = "admin" | "user" | "seller";
export type SellerStatus = "pending" | "approved" | "rejected";

export interface AuthenticatedUser {
  id: string;
  email: string;
  name: string;
  role: UserRole;
  sellerStatus?: SellerStatus | null;
  isBanned: boolean;
}

declare global {
  namespace Express {
    interface Request {
      user?: AuthenticatedUser;
    }
  }
}
