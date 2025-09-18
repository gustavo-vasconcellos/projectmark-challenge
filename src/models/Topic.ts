import mongoose, { Document, Schema } from "mongoose";

export interface TopicDocument extends Document {
  name: string;
  content: string;
  version: number;
  parentTopicId?: string;
  originalTopicId: string;
  createdAt: Date;
  updatedAt: Date;
}

const topicSchema = new Schema<TopicDocument>({
  name: {
    type: String,
    required: [true, "Name is required"],
    trim: true,
    minlength: [2, "Name must be at least 2 characters long"],
    maxlength: [100, "Name must be less than 100 characters long"],
  },
  content: {
    type: String,
    required: [true, "Content is required"],
    trim: true,
    minlength: [10, "Content must be at least 10 characters long"],
  },
  version: {
    type: Number,
    required: true,
    default: 1,
    min: [1, "Version must be at least 1"],
  },
  parentTopicId: {
    type: String,
    ref: "Topic",
  },
  originalTopicId: {
    type: String,
    required: true,
  },
  createdAt: {
    type: Date,
    default: Date.now,
  },
  updatedAt: {
    type: Date,
    default: Date.now,
  },
}, {
  timestamps: true,
});

topicSchema.index({ originalTopicId: 1, version: -1 });

export const TopicModel = mongoose.model<TopicDocument>("Topic", topicSchema);
