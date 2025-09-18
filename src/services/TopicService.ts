import { RouteError } from '@src/common/util/route-errors';
import HttpStatusCodes from '@src/common/constants/HttpStatusCodes';

import TopicRepo from '@src/repos/Topic';
import { TopicDocument } from '@src/models/Topic';

export const TOPIC_NOT_FOUND_ERR = 'Topic not found';
export const PARENT_TOPIC_NOT_FOUND_ERR = 'Parent topic not found';
export const CIRCULAR_REFERENCE_ERR = 'Circular reference detected';

interface TopicWithChildren extends TopicDocument {
  children?: TopicWithChildren[];
}

function getAll(): Promise<TopicDocument[]> {
  return TopicRepo.getAll();
}

async function getOne(id: string): Promise<TopicDocument> {
  const topic = await TopicRepo.getOne(id);

  if (!topic) {
    throw new RouteError(
      HttpStatusCodes.NOT_FOUND,
      TOPIC_NOT_FOUND_ERR,
    );
  }
  return topic;
}

async function getLatest(originalId: string): Promise<TopicDocument> {
  const topic = await TopicRepo.getLatestByOriginalId(originalId);

  if (!topic) {
    throw new RouteError(
      HttpStatusCodes.NOT_FOUND,
      TOPIC_NOT_FOUND_ERR,
    );
  }
  return topic;
}

async function getVersion(originalId: string, version: number): Promise<TopicDocument> {
  const topic = await TopicRepo.getByVersion(originalId, version);

  if (!topic) {
    throw new RouteError(
      HttpStatusCodes.NOT_FOUND,
      TOPIC_NOT_FOUND_ERR,
    );
  }
  return topic;
}

async function getAllVersions(originalId: string): Promise<TopicDocument[]> {
  const versions = await TopicRepo.getAllVersions(originalId);

  if (versions.length === 0) {
    throw new RouteError(
      HttpStatusCodes.NOT_FOUND,
      TOPIC_NOT_FOUND_ERR,
    );
  }
  return versions;
}

async function addOne(topicData: {
  name: string;
  content: string;
  parentTopicId?: string;
}): Promise<TopicDocument> {
  if (topicData.parentTopicId) {
    const parentExists = await TopicRepo.getLatestByOriginalId(topicData.parentTopicId);
    if (!parentExists) {
      throw new RouteError(
        HttpStatusCodes.BAD_REQUEST,
        PARENT_TOPIC_NOT_FOUND_ERR,
      );
    }
  }

  return TopicRepo.add(topicData);
}

async function updateOne(
  originalId: string,
  topicData: {
    name?: string;
    content?: string;
    parentTopicId?: string;
  }
): Promise<TopicDocument> {
  const existingTopic = await TopicRepo.getLatestByOriginalId(originalId);
  if (!existingTopic) {
    throw new RouteError(
      HttpStatusCodes.NOT_FOUND,
      TOPIC_NOT_FOUND_ERR,
    );
  }

  if (topicData.parentTopicId) {
    if (topicData.parentTopicId === originalId) {
      throw new RouteError(
        HttpStatusCodes.BAD_REQUEST,
        CIRCULAR_REFERENCE_ERR,
      );
    }

    const parentExists = await TopicRepo.getLatestByOriginalId(topicData.parentTopicId);
    if (!parentExists) {
      throw new RouteError(
        HttpStatusCodes.BAD_REQUEST,
        PARENT_TOPIC_NOT_FOUND_ERR,
      );
    }

    const wouldCreateCycle = await checkForCircularReference(
      topicData.parentTopicId,
      originalId
    );
    if (wouldCreateCycle) {
      throw new RouteError(
        HttpStatusCodes.BAD_REQUEST,
        CIRCULAR_REFERENCE_ERR,
      );
    }
  }

  return TopicRepo.createNewVersion(originalId, topicData);
}

async function _delete(originalId: string): Promise<{ deletedCount: number }> {
  const topic = await TopicRepo.getLatestByOriginalId(originalId);
  if (!topic) {
    throw new RouteError(
      HttpStatusCodes.NOT_FOUND,
      TOPIC_NOT_FOUND_ERR,
    );
  }

  const children = await TopicRepo.getChildren(originalId);
  if (children.length > 0) {
    throw new RouteError(
      HttpStatusCodes.BAD_REQUEST,
      'Cannot delete topic with children. Delete children first.',
    );
  }

  return TopicRepo.deleteAllVersions(originalId);
}

async function getTopicWithSubtopics(originalId: string): Promise<TopicWithChildren> {
  const topic = await getLatest(originalId);
  const topicWithChildren = topic.toObject() as TopicWithChildren;

  const children = await TopicRepo.getChildren(originalId);

  if (children.length > 0) {
    topicWithChildren.children = await Promise.all(
      children.map(child => getTopicWithSubtopics(child.originalTopicId))
    );
  }

  return topicWithChildren;
}

async function findShortestPath(
  fromOriginalId: string,
  toOriginalId: string
): Promise<string[]> {
  // Validate that both topics exist before starting BFS
  const fromTopic = await TopicRepo.getLatestByOriginalId(fromOriginalId);
  const toTopic = await TopicRepo.getLatestByOriginalId(toOriginalId);

  if (!fromTopic) {
    throw new RouteError(
      HttpStatusCodes.NOT_FOUND,
      `Source topic with originalId '${fromOriginalId}' not found`,
    );
  }

  if (!toTopic) {
    throw new RouteError(
      HttpStatusCodes.NOT_FOUND,
      `Target topic with originalId '${toOriginalId}' not found`,
    );
  }

  // If source and destination are the same, return path with single element
  if (fromOriginalId === toOriginalId) {
    return [fromOriginalId];
  }

  // Breadth-First Search (BFS) to find shortest path
  const visited = new Set<string>();
  const queue: Array<{ originalId: string; path: string[] }> = [
    { originalId: fromOriginalId, path: [fromOriginalId] }
  ];

  while (queue.length > 0) {
    const current = queue.shift()!;

    if (current.originalId === toOriginalId) {
      return current.path;
    }

    if (visited.has(current.originalId)) {
      continue;
    }

    visited.add(current.originalId);

    // Get all connected topics (children and parent)
    const children = await TopicRepo.getChildren(current.originalId);
    const currentTopic = await TopicRepo.getLatestByOriginalId(current.originalId);

    const neighbors: string[] = [];

    // Add child topics as neighbors
    children.forEach(child => {
      neighbors.push(child.originalTopicId);
    });

    // Add parent topic as neighbor (bidirectional navigation)
    if (currentTopic?.parentTopicId) {
      neighbors.push(currentTopic.parentTopicId);
    }

    // Add all unvisited neighbors to the queue
    for (const neighborId of neighbors) {
      if (!visited.has(neighborId)) {
        queue.push({
          originalId: neighborId,
          path: [...current.path, neighborId]
        });
      }
    }
  }

  // Return empty array if no path exists between the topics
  // (both topics exist but are not connected in the hierarchy)
  return [];
}

async function checkForCircularReference(
  parentId: string,
  childId: string
): Promise<boolean> {
  const visited = new Set<string>();
  const stack = [parentId];

  while (stack.length > 0) {
    const currentId = stack.pop()!;

    if (currentId === childId) {
      return true;
    }

    if (visited.has(currentId)) {
      continue;
    }

    visited.add(currentId);

    const currentTopic = await TopicRepo.getLatestByOriginalId(currentId);
    if (currentTopic?.parentTopicId) {
      stack.push(currentTopic.parentTopicId);
    }
  }

  return false;
}

export default {
  getAll,
  getOne,
  getLatest,
  getVersion,
  getAllVersions,
  addOne,
  updateOne,
  delete: _delete,
  getTopicWithSubtopics,
  findShortestPath,
} as const;