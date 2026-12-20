import type { Role } from "../types";

declare global {
  namespace Express {
    interface Request {
      user?: { id: number; role: Role };
    }
  }
}
