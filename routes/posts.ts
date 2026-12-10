import { Router, type Response } from "express";
import Post from "../models/Post";
import { requireAuth, type AuthRequest } from "./middleware";

const router = Router();

router.get("/", async (_req, res) => {
  try {
    const posts = await Post.find().sort({ createdAt: -1 }).limit(60).populate("author", "name email bio skills").populate("comments.author", "name");
    res.json({ success: true, data: { posts } });
  } catch { res.status(500).json({ success: false, message: "Could not load posts." }); }
});

router.post("/", requireAuth, async (req: AuthRequest, res: Response) => {
  const content = String(req.body?.content || "").trim();
  if (!content) return res.status(400).json({ success: false, message: "Write something before publishing." });
  try {
    const tags = Array.isArray(req.body?.tags) ? req.body.tags.map((x: unknown) => String(x).replace(/^#/, "").trim().toLowerCase()).filter(Boolean).slice(0, 8) : [];
    const post = await Post.create({ author: req.userId, content, tags });
    await post.populate("author", "name email");
    res.status(201).json({ success: true, data: { post } });
  } catch { res.status(500).json({ success: false, message: "Could not publish post." }); }
});

router.post("/:id/like", requireAuth, async (req: AuthRequest, res) => {
  try {
    const post = await Post.findById(req.params.id);
    if (!post) return res.status(404).json({ success: false, message: "Post not found." });
    const alreadyLiked = post.likes.some((id: any) => id.toString() === req.userId);
    if (alreadyLiked) post.likes = post.likes.filter((id: any) => id.toString() !== req.userId) as any;
    else post.likes.push(req.userId as any);
    await post.save();
    res.json({ success: true, data: { liked: !alreadyLiked, likesCount: post.likes.length } });
  } catch { res.status(500).json({ success: false, message: "Could not update like." }); }
});

router.post("/:id/comments", requireAuth, async (req: AuthRequest, res) => {
  const text = String(req.body?.text || "").trim();
  if (!text) return res.status(400).json({ success: false, message: "Comment cannot be empty." });
  try {
    const post = await Post.findById(req.params.id);
    if (!post) return res.status(404).json({ success: false, message: "Post not found." });
    post.comments.push({ author: req.userId as any, text } as any);
    await post.save();
    await post.populate("comments.author", "name");
    res.status(201).json({ success: true, data: { comments: post.comments } });
  } catch { res.status(500).json({ success: false, message: "Could not add comment." }); }
});

router.delete("/:id", requireAuth, async (req: AuthRequest, res) => {
  try {
    const post = await Post.findById(req.params.id);
    if (!post) return res.status(404).json({ success: false, message: "Post not found." });
    if (post.author.toString() !== req.userId) return res.status(403).json({ success: false, message: "You can only delete your own posts." });
    await post.deleteOne();
    res.json({ success: true, message: "Post deleted." });
  } catch { res.status(500).json({ success: false, message: "Could not delete post." }); }
});

export default router;
