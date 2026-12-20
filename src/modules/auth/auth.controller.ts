import type { Request, Response } from "express";
import sendResponse from "../../utils/sendResponse";
import { validateLogin, validateSignup } from "../../utils/validation";
import { authService } from "./auth.service";

const signupUser = async (req: Request, res: Response) => {
  validateSignup(req.body);
  const result = await authService.signupUserIntoDB(req.body);
  sendResponse(res, 201, "User registered successfully", result);
};

const loginUser = async (req: Request, res: Response) => {
  validateLogin(req.body);
  const result = await authService.loginUserIntoDB(req.body);
  sendResponse(res, 200, "Login successful", result);
};

export const authController = {
  signupUser,
  loginUser,
};
