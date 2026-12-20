import bcrypt from "bcryptjs";
import jwt from "jsonwebtoken";
import config from "../../config";
import { pool } from "../../db";
import { AppError } from "../../utils/AppError";

const signupUserIntoDB = async (body: any) => {
  const name = body.name.trim();
  const email = body.email.trim().toLowerCase();
  const role = body.role || "attendee";
  const password = body.password;

  const hashedPassword = await bcrypt.hash(password, config.salt_rounds);

  try {
    const result = await pool.query(
      `INSERT INTO users (name, email, password, role)
       VALUES ($1, $2, $3, $4)
       RETURNING id, name, email, role, created_at, updated_at`,
      [name, email, hashedPassword, role],
    );
    return result.rows[0];
  } catch (error: any) {
    // 23505 = the email already exists (UNIQUE constraint)
    if (error.code === "23505") {
      throw new AppError(409, "Email is already registered");
    }
    throw error;
  }
};

const loginUserIntoDB = async (body: any) => {
  const email = body.email.trim().toLowerCase();

  const result = await pool.query("SELECT * FROM users WHERE email = $1", [email]);
  const user = result.rows[0];

  // same message for "no user" and "wrong password"
  if (!user) {
    throw new AppError(401, "Invalid email or password");
  }
  const isMatch = await bcrypt.compare(body.password, user.password);
  if (!isMatch) {
    throw new AppError(401, "Invalid email or password");
  }

  const token = jwt.sign({ id: user.id, role: user.role }, config.jwt_secret, {
    expiresIn: config.jwt_expires_in as any,
  });

  return {
    token,
    user: {
      id: user.id,
      name: user.name,
      email: user.email,
      role: user.role,
    },
  };
};

export const authService = {
  signupUserIntoDB,
  loginUserIntoDB,
};
