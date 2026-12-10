import { Router } from "express";
import User from "../models/User";
import Project from "../models/Project";
import Post from "../models/Post";
import { requireAuth, type AuthRequest } from "./middleware";

const router = Router();

router.get("/search", requireAuth, async (req: AuthRequest, res) => {
  const q = String(req.query.q || "").trim();
  if (!q) return res.json({ success: true, data: { users: [] } });
  try {
    const users = await User.find({ _id: { $ne: req.userId }, $or: [{ name: { $regex: q, $options: "i" } }, { skills: { $regex: q, $options: "i" } }] }).select("name email bio skills").limit(20);
    res.json({ success: true, data: { users: users.map(u => ({ id: u.id, name: u.name, email: u.email, bio: u.bio, skills: u.skills })) } });
  } catch { res.status(500).json({ success: false, message: "Search failed." }); }
});

router.get("/suggested", requireAuth, async (req: AuthRequest, res) => {
  const users = await User.find({ _id: { $ne: req.userId } }).select("name bio skills").limit(5);
  res.json({ success: true, data: { users: users.map(u => ({ id: u.id, name: u.name, bio: u.bio, skills: u.skills })) } });
});

router.get("/:id", requireAuth, async (req: AuthRequest, res) => {
  try {
    const user = await User.findById(req.params.id).select("-passwordHash");
    if (!user) return res.status(404).json({ success: false, message: "User not found." });
    const [projects, posts] = await Promise.all([Project.find({ owner: user._id }).sort({ createdAt: -1 }), Post.find({ author: user._id }).sort({ createdAt: -1 }).limit(10).populate("author", "name")]);
    res.json({ success: true, data: { user: { id: user.id, name: user.name, email: user.email, bio: user.bio, skills: user.skills, followersCount: user.followers.length, followingCount: user.following.length, isFollowing: user.followers.some((x: any) => x.toString() === req.userId) }, projects, posts } });
  } catch { res.status(500).json({ success: false, message: "Could not load profile." }); }
});

router.put("/profile/me", requireAuth, async (req: AuthRequest, res) => {
  const { name, bio, skills } = req.body || {};
  try {
    const user = await User.findByIdAndUpdate(req.userId, { $set: { name: String(name || "").trim().slice(0, 60), bio: String(bio || "").trim().slice(0, 240), skills: Array.isArray(skills) ? skills.map((s: unknown) => String(s).trim()).filter(Boolean).slice(0, 12) : [] } }, { new: true, runValidators: true }).select("-passwordHash");
    res.json({ success: true, data: { user } });
  } catch { res.status(400).json({ success: false, message: "Could not update profile." }); }
});

router.post("/:id/follow", requireAuth, async (req: AuthRequest, res) => {
  if (req.params.id === req.userId) return res.status(400).json({ success: false, message: "You cannot follow yourself." });
  try {
    const [me, target] = await Promise.all([User.findById(req.userId), User.findById(req.params.id)]);
    if (!me || !target) return res.status(404).json({ success: false, message: "User not found." });
    const following = me.following.some((x: any) => x.toString() === target.id);
    if (following) {
      me.following = me.following.filter((x: any) => x.toString() !== target.id) as any;
      target.followers = target.followers.filter((x: any) => x.toString() !== me.id) as any;
    } else {
      me.following.push(target._id as any);
      target.followers.push(me._id as any);
    }
    await Promise.all([me.save(), target.save()]);
    res.json({ success: true, data: { following: !following, followersCount: target.followers.length } });
  } catch { res.status(500).json({ success: false, message: "Could not update follow." }); }
});

export default router;
