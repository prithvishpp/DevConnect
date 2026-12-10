import mongoose, { Schema } from "mongoose";

const commentSchema = new Schema({
  author: { type: Schema.Types.ObjectId, ref: "User", required: true },
  text: { type: String, required: true, trim: true, maxlength: 500 }
}, { timestamps: true });

const postSchema = new Schema({
  author: { type: Schema.Types.ObjectId, ref: "User", required: true },
  content: { type: String, required: true, trim: true, maxlength: 3000 },
  tags: { type: [String], default: [] },
  likes: [{ type: Schema.Types.ObjectId, ref: "User" }],
  comments: { type: [commentSchema], default: [] }
}, { timestamps: true });

export default mongoose.models.Post || mongoose.model("Post", postSchema);
