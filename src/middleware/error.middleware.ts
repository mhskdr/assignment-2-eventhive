import type { NextFunction, Request, Response } from "express";

const globalErrorHandler = (
  error: any,
  req: Request,
  res: Response,
  next: NextFunction,
) => {
  console.error(error.stack);

  const statusCode = error.statusCode || 500;
  res.status(statusCode).json({
    success: false,
    message: error.statusCode ? error.message : "Internal Server Error",
    errors: error.errors,
  });
};

export default globalErrorHandler;
