import insertUrlParams from "inserturlparams";
import { beforeEach, describe, expect, it } from "vitest";
import mongoose from "mongoose";

import { TopicDocument, TopicModel } from "@src/models/Topic";
import { UserDocument, UserModel, UserRole } from "@src/models/User";
import { TOPIC_NOT_FOUND_ERR, PARENT_TOPIC_NOT_FOUND_ERR, CIRCULAR_REFERENCE_ERR } from "@src/services/TopicService";

import HttpStatusCodes from "@src/common/constants/HttpStatusCodes";

import Paths from "./common/Paths";
import { agent } from "./common/setup";
import { generateAuthToken, getAuthHeaders, createUserTokens } from "./common/auth-helper";

const TEST_USERS = [
  { name: "Admin User", email: "admin@example.com", role: UserRole.ADMIN },
  { name: "Editor User", email: "editor@example.com", role: UserRole.EDITOR },
  { name: "Viewer User", email: "viewer@example.com", role: UserRole.VIEWER },
] as const;

const TEST_TOPICS = [
  { name: "Programming", content: "A comprehensive guide to programming concepts and practices." },
  { name: "JavaScript", content: "JavaScript programming language fundamentals and advanced topics." },
  { name: "Node.js", content: "Server-side JavaScript runtime environment for building scalable applications." },
] as const;

describe("TopicRouter", () => {
  let dbUsers: UserDocument[] = [];
  let dbTopics: TopicDocument[] = [];
  let authToken: string;
  let tokens: { adminToken: string; editorToken: string; viewerToken: string };

  beforeEach(async () => {
    await UserModel.deleteMany({});
    await TopicModel.deleteMany({});

    dbUsers = await UserModel.insertMany(TEST_USERS);

    const createdTopics = [];
    for (const topicData of TEST_TOPICS) {
      const originalTopicId = new mongoose.Types.ObjectId().toString();
      const topic = new TopicModel({
        ...topicData,
        version: 1,
        originalTopicId: originalTopicId
      });
      const savedTopic = await topic.save();
      createdTopics.push(savedTopic);
    }
    dbTopics = createdTopics;

    authToken = generateAuthToken({
      _id: dbUsers[0]._id!.toString(),
      email: dbUsers[0].email,
      role: dbUsers[0].role
    });
    tokens = createUserTokens(dbUsers);
  });

  describe(`"GET:${Paths.Topics.List}"`, () => {
    it("should return a JSON object with all topics and status 200", async () => {
      const res = await agent.get(Paths.Topics.List).set(getAuthHeaders(authToken));

      expect(res.status).toBe(HttpStatusCodes.OK);
      expect(res.body.topics).toHaveLength(3);
      expect(res.body.topics[0]).toHaveProperty("name");
      expect(res.body.topics[0]).toHaveProperty("content");
      expect(res.body.topics[0]).toHaveProperty("version");
      expect(res.body.topics[0]).toHaveProperty("originalTopicId");
      expect(res.body.topics[0]).toHaveProperty("createdAt");
      expect(res.body.topics[0]).toHaveProperty("_id");
    });

    it("should return empty array when no topics exist", async () => {
      await TopicModel.deleteMany({});
      const res = await agent.get(Paths.Topics.List).set(getAuthHeaders(authToken));

      expect(res.status).toBe(HttpStatusCodes.OK);
      expect(res.body.topics).toHaveLength(0);
    });

    it("should return 401 when no auth token is provided", async () => {
      const res = await agent.get(Paths.Topics.List);
      expect(res.status).toBe(HttpStatusCodes.UNAUTHORIZED);
    });
  });

  describe(`"GET:${Paths.Topics.Get}"`, () => {
    it("should return a topic by ID with status 200", async () => {
      const topicId = dbTopics[0]?._id?.toString();
      const res = await agent.get(
        insertUrlParams(Paths.Topics.Get, { id: topicId }),
      ).set(getAuthHeaders(authToken));

      expect(res.status).toBe(HttpStatusCodes.OK);
      expect(res.body.topic.name).toBe(dbTopics[0].name);
      expect(res.body.topic.content).toBe(dbTopics[0].content);
      expect(res.body.topic.version).toBe(1);
    });

    it("should return 404 when topic does not exist", async () => {
      const fakeId = "507f1f77bcf86cd799439011";
      const res = await agent.get(
        insertUrlParams(Paths.Topics.Get, { id: fakeId }),
      ).set(getAuthHeaders(authToken));

      expect(res.status).toBe(HttpStatusCodes.NOT_FOUND);
      expect(res.body.error).toBe(TOPIC_NOT_FOUND_ERR);
    });
  });

  describe(`"GET:${Paths.Topics.GetLatest}"`, () => {
    it("should return the latest version of a topic", async () => {
      const originalId = dbTopics[0].originalTopicId;
      const res = await agent.get(
        insertUrlParams(Paths.Topics.GetLatest, { originalId }),
      ).set(getAuthHeaders(authToken));

      expect(res.status).toBe(HttpStatusCodes.OK);
      expect(res.body.topic.originalTopicId).toBe(originalId);
      expect(res.body.topic.version).toBe(1);
    });

    it("should return 404 when original topic does not exist", async () => {
      const fakeOriginalId = "nonexistent-original-id";
      const res = await agent.get(
        insertUrlParams(Paths.Topics.GetLatest, { originalId: fakeOriginalId }),
      ).set(getAuthHeaders(authToken));

      expect(res.status).toBe(HttpStatusCodes.NOT_FOUND);
      expect(res.body.error).toBe(TOPIC_NOT_FOUND_ERR);
    });
  });

  describe(`"POST:${Paths.Topics.Add}"`, () => {
    it("should create a new topic and return 201", async () => {
      const newTopic = {
        name: "React",
        content: "A JavaScript library for building user interfaces."
      };
      const res = await agent.post(Paths.Topics.Add)
        .set(getAuthHeaders(tokens.editorToken))
        .send(newTopic);

      expect(res.status).toBe(HttpStatusCodes.CREATED);
      expect(res.body.topic.name).toBe(newTopic.name);
      expect(res.body.topic.content).toBe(newTopic.content);
      expect(res.body.topic.version).toBe(1);
      expect(res.body.topic).toHaveProperty("originalTopicId");
      expect(res.body.topic).toHaveProperty("createdAt");
      expect(res.body.topic).toHaveProperty("_id");
    });

    it("should create a topic with parent relationship", async () => {
      const parentOriginalId = dbTopics[0].originalTopicId;
      const newTopic = {
        name: "Child Topic",
        content: "A child topic under programming.",
        parentTopicId: parentOriginalId
      };
      const res = await agent.post(Paths.Topics.Add)
        .set(getAuthHeaders(tokens.editorToken))
        .send(newTopic);

      expect(res.status).toBe(HttpStatusCodes.CREATED);
      expect(res.body.topic.name).toBe(newTopic.name);
      expect(res.body.topic.parentTopicId).toBe(parentOriginalId);
    });

    it("should return 400 when parent topic does not exist", async () => {
      const newTopic = {
        name: "Child Topic",
        content: "A child topic.",
        parentTopicId: "nonexistent-parent-id"
      };
      const res = await agent.post(Paths.Topics.Add)
        .set(getAuthHeaders(tokens.editorToken))
        .send(newTopic);

      expect(res.status).toBe(HttpStatusCodes.BAD_REQUEST);
      expect(res.body.error).toBe(PARENT_TOPIC_NOT_FOUND_ERR);
    });

    it("should return 400 when name is missing", async () => {
      const invalidTopic = { content: "Content without name" };
      const res = await agent.post(Paths.Topics.Add)
        .set(getAuthHeaders(tokens.editorToken))
        .send(invalidTopic);

      expect(res.status).toBe(HttpStatusCodes.BAD_REQUEST);
    });

    it("should return 400 when content is missing", async () => {
      const invalidTopic = { name: "Name without content" };
      const res = await agent.post(Paths.Topics.Add)
        .set(getAuthHeaders(tokens.editorToken))
        .send(invalidTopic);

      expect(res.status).toBe(HttpStatusCodes.BAD_REQUEST);
    });

    it("should return 403 when viewer tries to create topic", async () => {
      const newTopic = { name: "Test Topic", content: "Test content" };
      const res = await agent.post(Paths.Topics.Add)
        .set(getAuthHeaders(tokens.viewerToken))
        .send(newTopic);

      expect(res.status).toBe(HttpStatusCodes.FORBIDDEN);
    });
  });

  describe(`"PUT:${Paths.Topics.Update}"`, () => {
    it("should create a new version when updating a topic", async () => {
      const originalId = dbTopics[0].originalTopicId;
      const updateData = {
        name: "Updated Programming",
        content: "Updated comprehensive guide to programming."
      };
      const res = await agent.put(
        insertUrlParams(Paths.Topics.Update, { originalId }),
      ).set(getAuthHeaders(tokens.editorToken)).send(updateData);

      expect(res.status).toBe(HttpStatusCodes.OK);
      expect(res.body.topic.name).toBe(updateData.name);
      expect(res.body.topic.content).toBe(updateData.content);
      expect(res.body.topic.version).toBe(2);
      expect(res.body.topic.originalTopicId).toBe(originalId);
    });

    it("should partially update a topic when only name is provided", async () => {
      const originalId = dbTopics[0].originalTopicId;
      const updateData = { name: "Partially Updated Programming" };
      const res = await agent.put(
        insertUrlParams(Paths.Topics.Update, { originalId }),
      ).set(getAuthHeaders(tokens.editorToken)).send(updateData);

      expect(res.status).toBe(HttpStatusCodes.OK);
      expect(res.body.topic.name).toBe(updateData.name);
      expect(res.body.topic.content).toBe(dbTopics[0].content);
      expect(res.body.topic.version).toBe(2);
    });

    it("should return 404 when updating non-existent topic", async () => {
      const fakeOriginalId = "nonexistent-original-id";
      const updateData = { name: "Updated Name" };
      const res = await agent.put(
        insertUrlParams(Paths.Topics.Update, { originalId: fakeOriginalId }),
      ).set(getAuthHeaders(tokens.editorToken)).send(updateData);

      expect(res.status).toBe(HttpStatusCodes.NOT_FOUND);
      expect(res.body.error).toBe(TOPIC_NOT_FOUND_ERR);
    });

    it("should return 400 when trying to set parent to itself", async () => {
      const originalId = dbTopics[0].originalTopicId;
      const updateData = { parentTopicId: originalId };
      const res = await agent.put(
        insertUrlParams(Paths.Topics.Update, { originalId }),
      ).set(getAuthHeaders(tokens.editorToken)).send(updateData);

      expect(res.status).toBe(HttpStatusCodes.BAD_REQUEST);
      expect(res.body.error).toBe(CIRCULAR_REFERENCE_ERR);
    });

    it("should return 403 when viewer tries to update topic", async () => {
      const originalId = dbTopics[0].originalTopicId;
      const updateData = { name: "Updated by Viewer" };
      const res = await agent.put(
        insertUrlParams(Paths.Topics.Update, { originalId }),
      ).set(getAuthHeaders(tokens.viewerToken)).send(updateData);

      expect(res.status).toBe(HttpStatusCodes.FORBIDDEN);
    });
  });

  describe(`"GET:${Paths.Topics.GetVersion}"`, () => {
    it("should return a specific version of a topic", async () => {
      const originalId = dbTopics[0].originalTopicId;

      // Create a new version first
      await agent.put(
        insertUrlParams(Paths.Topics.Update, { originalId }),
      ).set(getAuthHeaders(tokens.editorToken)).send({ name: "Updated Version" });

      // Get version 1
      const res = await agent.get(
        insertUrlParams(Paths.Topics.GetVersion, { originalId }),
      ).query({ version: 1 }).set(getAuthHeaders(authToken));

      expect(res.status).toBe(HttpStatusCodes.OK);
      expect(res.body.topic.version).toBe(1);
      expect(res.body.topic.name).toBe(dbTopics[0].name);
    });

    it("should return 404 when version does not exist", async () => {
      const originalId = dbTopics[0].originalTopicId;
      const res = await agent.get(
        insertUrlParams(Paths.Topics.GetVersion, { originalId }),
      ).query({ version: 999 }).set(getAuthHeaders(authToken));

      expect(res.status).toBe(HttpStatusCodes.NOT_FOUND);
      expect(res.body.error).toBe(TOPIC_NOT_FOUND_ERR);
    });
  });

  describe(`"GET:${Paths.Topics.GetAllVersions}"`, () => {
    it("should return all versions of a topic", async () => {
      const originalId = dbTopics[0].originalTopicId;

      // Create additional versions
      await agent.put(
        insertUrlParams(Paths.Topics.Update, { originalId }),
      ).set(getAuthHeaders(tokens.editorToken)).send({ name: "Version 2" });

      await agent.put(
        insertUrlParams(Paths.Topics.Update, { originalId }),
      ).set(getAuthHeaders(tokens.editorToken)).send({ name: "Version 3" });

      const res = await agent.get(
        insertUrlParams(Paths.Topics.GetAllVersions, { originalId }),
      ).set(getAuthHeaders(authToken));

      expect(res.status).toBe(HttpStatusCodes.OK);
      expect(res.body.versions).toHaveLength(3);
      expect(res.body.versions[0].version).toBe(3); // Latest first
      expect(res.body.versions[1].version).toBe(2);
      expect(res.body.versions[2].version).toBe(1);
    });

    it("should return 404 when topic does not exist", async () => {
      const fakeOriginalId = "nonexistent-original-id";
      const res = await agent.get(
        insertUrlParams(Paths.Topics.GetAllVersions, { originalId: fakeOriginalId }),
      ).set(getAuthHeaders(authToken));

      expect(res.status).toBe(HttpStatusCodes.NOT_FOUND);
      expect(res.body.error).toBe(TOPIC_NOT_FOUND_ERR);
    });
  });

  describe(`"DELETE:${Paths.Topics.Delete}"`, () => {
    it("should delete all versions of a topic and return 200", async () => {
      const originalId = dbTopics[0].originalTopicId;

      // Create additional version first
      await agent.put(
        insertUrlParams(Paths.Topics.Update, { originalId }),
      ).set(getAuthHeaders(tokens.editorToken)).send({ name: "Version 2" });

      const res = await agent.delete(
        insertUrlParams(Paths.Topics.Delete, { originalId }),
      ).set(getAuthHeaders(tokens.adminToken));

      expect(res.status).toBe(HttpStatusCodes.OK);
      expect(res.body.deletedCount).toBe(2);

      // Verify topic is deleted
      const checkRes = await agent.get(
        insertUrlParams(Paths.Topics.GetLatest, { originalId }),
      ).set(getAuthHeaders(authToken));
      expect(checkRes.status).toBe(HttpStatusCodes.NOT_FOUND);
    });

    it("should return 404 when deleting non-existent topic", async () => {
      const fakeOriginalId = "nonexistent-original-id";
      const res = await agent.delete(
        insertUrlParams(Paths.Topics.Delete, { originalId: fakeOriginalId }),
      ).set(getAuthHeaders(tokens.adminToken));

      expect(res.status).toBe(HttpStatusCodes.NOT_FOUND);
      expect(res.body.error).toBe(TOPIC_NOT_FOUND_ERR);
    });

    it("should return 403 when editor tries to delete topic", async () => {
      const originalId = dbTopics[0].originalTopicId;
      const res = await agent.delete(
        insertUrlParams(Paths.Topics.Delete, { originalId }),
      ).set(getAuthHeaders(tokens.editorToken));

      expect(res.status).toBe(HttpStatusCodes.FORBIDDEN);
    });

    it("should return 403 when viewer tries to delete topic", async () => {
      const originalId = dbTopics[0].originalTopicId;
      const res = await agent.delete(
        insertUrlParams(Paths.Topics.Delete, { originalId }),
      ).set(getAuthHeaders(tokens.viewerToken));

      expect(res.status).toBe(HttpStatusCodes.FORBIDDEN);
    });
  });

  describe(`"GET:${Paths.Topics.GetWithSubtopics}"`, () => {
    it("should return topic with its subtopics recursively", async () => {
      const parentOriginalId = dbTopics[0].originalTopicId;

      // Create child topic
      const childRes = await agent.post(Paths.Topics.Add)
        .set(getAuthHeaders(tokens.editorToken))
        .send({
          name: "Child Topic",
          content: "Child content",
          parentTopicId: parentOriginalId
        });

      const childOriginalId = childRes.body.topic.originalTopicId;

      // Create grandchild topic
      await agent.post(Paths.Topics.Add)
        .set(getAuthHeaders(tokens.editorToken))
        .send({
          name: "Grandchild Topic",
          content: "Grandchild content",
          parentTopicId: childOriginalId
        });

      const res = await agent.get(
        insertUrlParams(Paths.Topics.GetWithSubtopics, { originalId: parentOriginalId }),
      ).set(getAuthHeaders(authToken));

      expect(res.status).toBe(HttpStatusCodes.OK);
      expect(res.body.topic.name).toBe(dbTopics[0].name);
      expect(res.body.topic.children).toHaveLength(1);
      expect(res.body.topic.children[0].name).toBe("Child Topic");
      expect(res.body.topic.children[0].children).toHaveLength(1);
      expect(res.body.topic.children[0].children[0].name).toBe("Grandchild Topic");
    });

    it("should return topic without children if none exist", async () => {
      const originalId = dbTopics[1].originalTopicId; // Topic without children
      const res = await agent.get(
        insertUrlParams(Paths.Topics.GetWithSubtopics, { originalId }),
      ).set(getAuthHeaders(authToken));

      expect(res.status).toBe(HttpStatusCodes.OK);
      expect(res.body.topic.name).toBe(dbTopics[1].name);
      expect(res.body.topic.children).toBeUndefined();
    });
  });

  describe(`"GET:${Paths.Topics.FindPath}"`, () => {
    it("should find the shortest path between two connected topics", async () => {
      const parentOriginalId = dbTopics[0].originalTopicId;

      // Create a hierarchy: Parent -> Child -> Grandchild
      const childRes = await agent.post(Paths.Topics.Add)
        .set(getAuthHeaders(tokens.editorToken))
        .send({
          name: "Child Topic",
          content: "Child content",
          parentTopicId: parentOriginalId
        });

      const childOriginalId = childRes.body.topic.originalTopicId;

      const grandchildRes = await agent.post(Paths.Topics.Add)
        .set(getAuthHeaders(tokens.editorToken))
        .send({
          name: "Grandchild Topic",
          content: "Grandchild content",
          parentTopicId: childOriginalId
        });

      const grandchildOriginalId = grandchildRes.body.topic.originalTopicId;

      const res = await agent.get(
        insertUrlParams(Paths.Topics.FindPath, { originalId: parentOriginalId }),
      ).query({ to: grandchildOriginalId }).set(getAuthHeaders(authToken));

      expect(res.status).toBe(HttpStatusCodes.OK);
      expect(res.body.path).toEqual([parentOriginalId, childOriginalId, grandchildOriginalId]);
    });

    it("should return empty path when no connection exists", async () => {
      const fromId = dbTopics[0].originalTopicId;
      const toId = dbTopics[1].originalTopicId; // Unconnected topic

      const res = await agent.get(
        insertUrlParams(Paths.Topics.FindPath, { originalId: fromId }),
      ).query({ to: toId }).set(getAuthHeaders(authToken));

      expect(res.status).toBe(HttpStatusCodes.OK);
      expect(res.body.path).toEqual([]);
    });

    it("should return single element path when from and to are the same", async () => {
      const originalId = dbTopics[0].originalTopicId;

      const res = await agent.get(
        insertUrlParams(Paths.Topics.FindPath, { originalId }),
      ).query({ to: originalId }).set(getAuthHeaders(authToken));

      expect(res.status).toBe(HttpStatusCodes.OK);
      expect(res.body.path).toEqual([originalId]);
    });
  });
});