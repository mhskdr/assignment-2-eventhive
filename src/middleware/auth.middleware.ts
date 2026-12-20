import type { NextFunction, Request, Response } from "express";
import jwt from "jsonwebtoken";
import config from "../config";
import type { Role } from "../types";
import { AppError } from "../utils/AppError";


const auth = (...roles: Role[]) => {
  return (req: Request, res: Response, next: NextFunction) => {
    
    const header = req.headers.authorization;
    if (!header) {
      throw new AppError(401, "Unauthorized: token is missing");
    }

    const token = header.replace(/^Bearer\s+/i, "").trim();

    let decoded: { id: number; role: Role };
    try {
      decoded = jwt.verify(token, config.jwt_secret) as { id: number; role: Role };
    } catch {
      throw new AppError(401, "Unauthorized: invalid or expired token");
    }

    if (roles.length > 0 && !roles.includes(decoded.role)) {
      throw new AppError(403, "Forbidden: you do not have permission");
    }

    req.user = { id: decoded.id, role: decoded.role };
    next();
  };
};

export default auth;
