import { Router } from "express";
import Project from "../models/Project";
import { requireAuth, type AuthRequest } from "./middleware";

const router = Router();
router.get("/mine", requireAuth, async (req: AuthRequest, res) => {
  const projects = await Project.find({ owner: req.userId }).sort({ createdAt: -1 });
  res.json({ success: true, data: { projects } });
});
router.get("/", async (_req, res) => {
  const projects = await Project.find().sort({ createdAt: -1 }).limit(30).populate("owner", "name");
  res.json({ success: true, data: { projects } });
});
router.post("/", requireAuth, async (req: AuthRequest, res) => {
  const { title, description, techStack, repositoryUrl, liveUrl } = req.body || {};
  if (!String(title || "").trim()) return res.status(400).json({ success: false, message: "Project title is required." });
  try {
    const project = await Project.create({ owner: req.userId, title: String(title).trim(), description: String(description || "").trim(), techStack: Array.isArray(techStack) ? techStack.map((x: unknown) => String(x).trim()).filter(Boolean).slice(0, 10) : [], repositoryUrl: String(repositoryUrl || "").trim(), liveUrl: String(liveUrl || "").trim() });
    await project.populate("owner", "name");
    res.status(201).json({ success: true, data: { project } });
  } catch { res.status(500).json({ success: false, message: "Could not save project." }); }
});
router.delete("/:id", requireAuth, async (req: AuthRequest, res) => {
  const project = await Project.findById(req.params.id);
  if (!project) return res.status(404).json({ success: false, message: "Project not found." });
  if (project.owner.toString() !== req.userId) return res.status(403).json({ success: false, message: "You can only delete your own projects." });
  await project.deleteOne();
  res.json({ success: true, message: "Project deleted." });
});
export default router;
