import { TopicDocument, TopicModel } from "@src/models/Topic";
import mongoose from "mongoose";

async function getOne(id: string): Promise<TopicDocument | null> {
  return await TopicModel.findById(id).exec();
}

async function getLatestByOriginalId(originalId: string): Promise<TopicDocument | null> {
  return await TopicModel.findOne({ originalTopicId: originalId })
    .sort({ version: -1 })
    .exec();
}

async function getByVersion(originalId: string, version: number): Promise<TopicDocument | null> {
  return await TopicModel.findOne({
    originalTopicId: originalId,
    version: version
  }).exec();
}

async function getAllVersions(originalId: string): Promise<TopicDocument[]> {
  return await TopicModel.find({ originalTopicId: originalId })
    .sort({ version: -1 })
    .exec();
}

async function getAll(): Promise<TopicDocument[]> {
  const pipeline = [
    {
      $sort: { originalTopicId: 1 as 1, version: -1 as -1 }
    },
    {
      $group: {
        _id: "$originalTopicId",
        latestVersion: { $first: "$$ROOT" }
      }
    },
    {
      $replaceRoot: { newRoot: "$latestVersion" }
    },
    {
      $sort: { createdAt: -1 as -1 }
    }
  ];

  return await TopicModel.aggregate(pipeline).exec();
}

async function getChildren(parentId: string): Promise<TopicDocument[]> {
  const pipeline = [
    {
      $match: { parentTopicId: parentId }
    },
    {
      $sort: { originalTopicId: 1 as 1, version: -1 as -1 }
    },
    {
      $group: {
        _id: "$originalTopicId",
        latestVersion: { $first: "$$ROOT" }
      }
    },
    {
      $replaceRoot: { newRoot: "$latestVersion" }
    },
    {
      $sort: { name: 1 as 1 }
    }
  ];

  return await TopicModel.aggregate(pipeline).exec();
}

async function add(topicData: Partial<TopicDocument>): Promise<TopicDocument> {
  const originalTopicId = new mongoose.Types.ObjectId().toString();

  const topic = new TopicModel({
    ...topicData,
    version: 1,
    originalTopicId: originalTopicId
  });

  return await topic.save();
}

async function createNewVersion(
  originalId: string,
  topicData: Partial<TopicDocument>
): Promise<TopicDocument> {
  const latestTopic = await getLatestByOriginalId(originalId);

  if (!latestTopic) {
    throw new Error('Original topic not found');
  }

  const newVersion = new TopicModel({
    name: topicData.name ?? latestTopic.name,
    content: topicData.content ?? latestTopic.content,
    parentTopicId: topicData.parentTopicId ?? latestTopic.parentTopicId,
    version: latestTopic.version + 1,
    originalTopicId: originalId
  });

  return await newVersion.save();
}

async function remove(id: string): Promise<TopicDocument | null> {
  return await TopicModel.findByIdAndDelete(id).exec();
}

async function removeAllVersions(originalId: string): Promise<{ deletedCount: number }> {
  const result = await TopicModel.deleteMany({ originalTopicId: originalId }).exec();
  return { deletedCount: result.deletedCount || 0 };
}

export default {
  getOne,
  getLatestByOriginalId,
  getByVersion,
  getAllVersions,
  getAll,
  getChildren,
  add,
  createNewVersion,
  delete: remove,
  deleteAllVersions: removeAllVersions,
} as const;