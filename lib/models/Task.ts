import mongoose, { Schema, Model, models } from "mongoose";

export type TaskStatus = "pending" | "completed" | "skipped";
export type TaskSource = "gemini" | "system";

export interface ITask {
  _id: mongoose.Types.ObjectId;
  userId: mongoose.Types.ObjectId;
  title: string;
  description: string;
  verificationCode: string;
  durationMinutes: number;
  status: TaskStatus;
  source: TaskSource;
  createdAt: Date;
  updatedAt: Date;
}

const taskSchema = new Schema<ITask>(
  {
    userId: {
      type: Schema.Types.ObjectId,
      ref: "User",
      required: true,
      index: true,
    },
    title: { type: String, required: true, trim: true, maxlength: 200 },
    description: { type: String, required: true, trim: true, maxlength: 4000 },
    verificationCode: {
      type: String,
      required: true,
      trim: true,
      uppercase: true,
      maxlength: 12,
    },
    durationMinutes: { type: Number, default: 5, min: 1, max: 120 },
    status: {
      type: String,
      enum: ["pending", "completed", "skipped"],
      default: "pending",
      index: true,
    },
    source: {
      type: String,
      enum: ["gemini", "system"],
      default: "gemini",
    },
  },
  { timestamps: true }
);

taskSchema.index({ userId: 1, status: 1, createdAt: -1 });

export const Task: Model<ITask> =
  models.Task ?? mongoose.model<ITask>("Task", taskSchema);
