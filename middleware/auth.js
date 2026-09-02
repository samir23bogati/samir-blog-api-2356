import jwt from "jsonwebtoken";
import Admin from "../models/Admin.js";

/**
 * Protect admin routes — expects `Authorization: Bearer <token>`.
 */
export const protect = async (req, res, next) => {
  try {
    const header = req.headers.authorization;
    if (!header?.startsWith("Bearer ")) {
      return res.status(401).json({ message: "Not authorized — no token" });
    }

    const token = header.split(" ")[1];
    const decoded = jwt.verify(token, process.env.JWT_SECRET);
    const admin = await Admin.findById(decoded.id).select("-password");

    if (!admin) {
      return res.status(401).json({ message: "Not authorized — user not found" });
    }

    req.admin = admin;
    next();
  } catch {
    return res.status(401).json({ message: "Not authorized — invalid token" });
  }
};

export const signToken = (adminId) =>
  jwt.sign({ id: adminId }, process.env.JWT_SECRET, {
    expiresIn: process.env.JWT_EXPIRES_IN || "7d",
  });
