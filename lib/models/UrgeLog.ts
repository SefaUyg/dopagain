import mongoose, { Schema, Model, models } from "mongoose";

export interface IUrgeLog {
  _id: mongoose.Types.ObjectId;
  userId: mongoose.Types.ObjectId;
  mood: string;
  intensity?: number;
  aiTaskSummary?: string;
  taskId?: mongoose.Types.ObjectId;
  resolved: boolean;
  createdAt: Date;
  updatedAt: Date;
}

const urgeLogSchema = new Schema<IUrgeLog>(
  {
    userId: {
      type: Schema.Types.ObjectId,
      ref: "User",
      required: true,
      index: true,
    },
    mood: { type: String, required: true, trim: true, maxlength: 500 },
    intensity: { type: Number, min: 1, max: 10 },
    aiTaskSummary: { type: String, trim: true, maxlength: 2000 },
    taskId: { type: Schema.Types.ObjectId, ref: "Task" },
    resolved: { type: Boolean, default: false },
  },
  { timestamps: true }
);

export const UrgeLog: Model<IUrgeLog> =
  models.UrgeLog ?? mongoose.model<IUrgeLog>("UrgeLog", urgeLogSchema);
