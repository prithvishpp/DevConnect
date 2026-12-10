import { Router, type Request, type Response } from "express";
import bcrypt from "bcryptjs";
import jwt from "jsonwebtoken";
import User from "../models/User";

const router = Router();
const secret = () => process.env.JWT_SECRET || "development-only-change-this-secret";

router.post("/register", async (req: Request, res: Response) => {
  try {
    const { name, email, password } = req.body || {};
    if (!name?.trim() || !email?.trim() || !password) return res.status(400).json({ success: false, message: "Name, email and password are required." });
    if (password.length < 8) return res.status(400).json({ success: false, message: "Password must contain at least 8 characters." });
    const normalizedEmail = String(email).toLowerCase().trim();
    if (await User.findOne({ email: normalizedEmail })) return res.status(409).json({ success: false, message: "An account with this email already exists." });
    const passwordHash = await bcrypt.hash(password, 12);
    const user = await User.create({ name: name.trim(), email: normalizedEmail, passwordHash });
    const token = jwt.sign({ id: user.id }, secret(), { expiresIn: "7d" });
    res.status(201).json({ success: true, message: "Account created successfully.", data: { token, user: publicUser(user) } });
  } catch (error: any) {
    res.status(500).json({ success: false, message: "Unable to create account." });
  }
});

router.post("/login", async (req: Request, res: Response) => {
  try {
    const { email, password } = req.body || {};
    const user = await User.findOne({ email: String(email || "").toLowerCase().trim() });
    if (!user || !password || !(await bcrypt.compare(password, user.passwordHash))) return res.status(401).json({ success: false, message: "Invalid email or password." });
    const token = jwt.sign({ id: user.id }, secret(), { expiresIn: "7d" });
    res.json({ success: true, message: "Welcome back!", data: { token, user: publicUser(user) } });
  } catch {
    res.status(500).json({ success: false, message: "Unable to log in." });
  }
});

router.get("/me", async (req: Request, res: Response) => {
  try {
    const token = String(req.headers.authorization || "").replace(/^Bearer\s+/i, "");
    if (!token) return res.status(401).json({ success: false, message: "Please log in." });
    const payload = jwt.verify(token, secret()) as { id: string };
    const user = await User.findById(payload.id);
    if (!user) return res.status(404).json({ success: false, message: "User not found." });
    res.json({ success: true, data: { user: publicUser(user) } });
  } catch {
    res.status(401).json({ success: false, message: "Session expired. Please log in again." });
  }
});

function publicUser(user: any) {
  return { id: user.id, name: user.name, email: user.email, bio: user.bio, skills: user.skills, avatarUrl: user.avatarUrl, role: user.role, followersCount: user.followers?.length || 0, followingCount: user.following?.length || 0 };
}
export default router;
