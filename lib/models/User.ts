import mongoose, { Schema, Model, models, type HydratedDocument } from "mongoose";

export interface IUser {
  _id: mongoose.Types.ObjectId;
  guestId: string;
  displayName?: string;
  xp: number;
  level: number;
  streakDays: number;
  lastStreakDate?: Date;
  moneyNotBetTotal: number;
  dailyAvoidedAmount: number;
  createdAt: Date;
  updatedAt: Date;
}

export type UserDocument = HydratedDocument<IUser>;

const userSchema = new Schema<IUser>(
  {
    guestId: { type: String, required: true, unique: true, index: true },
    displayName: { type: String, trim: true, maxlength: 80 },
    xp: { type: Number, default: 0, min: 0 },
    level: { type: Number, default: 1, min: 1 },
    streakDays: { type: Number, default: 0, min: 0 },
    lastStreakDate: { type: Date },
    moneyNotBetTotal: { type: Number, default: 0, min: 0 },
    dailyAvoidedAmount: { type: Number, default: 0, min: 0 },
  },
  { timestamps: true }
);

export const User: Model<IUser, object, object, object, UserDocument> =
  (models.User as Model<IUser, object, object, object, UserDocument>) ??
  mongoose.model<IUser, Model<IUser, object, object, object, UserDocument>>(
    "User",
    userSchema
  );
