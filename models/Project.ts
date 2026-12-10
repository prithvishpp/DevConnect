import mongoose, { Schema } from "mongoose";

const projectSchema = new Schema({
  owner: { type: Schema.Types.ObjectId, ref: "User", required: true },
  title: { type: String, required: true, trim: true, maxlength: 100 },
  description: { type: String, default: "", maxlength: 1000 },
  techStack: { type: [String], default: [] },
  repositoryUrl: { type: String, default: "" },
  liveUrl: { type: String, default: "" }
}, { timestamps: true });

export default mongoose.models.Project || mongoose.model("Project", projectSchema);
