import { Request, Response } from "express";
import { isOptionalString, isString } from "jet-validators";

import HttpStatusCodes from "@src/common/constants/HttpStatusCodes";
import TopicService from "@src/services/TopicService";

import { parseReq } from "./util";

const Validators = {
  add: parseReq({
    name: isString,
    content: isString,
    parentTopicId: isOptionalString,
  }),
  update: parseReq({
    name: isOptionalString,
    content: isOptionalString,
    parentTopicId: isOptionalString,
  }),
  findPath: parseReq({
    to: isString,
  }),
} as const;

async function getAll(_: Request, res: Response) {
  const topics = await TopicService.getAll();
  res.status(HttpStatusCodes.OK).json({ topics });
}

async function getOne(req: Request, res: Response) {
  const { id } = req.params;
  const topic = await TopicService.getOne(id);
  res.status(HttpStatusCodes.OK).json({ topic });
}

async function getLatest(req: Request, res: Response) {
  const { originalId } = req.params;
  const topic = await TopicService.getLatest(originalId);
  res.status(HttpStatusCodes.OK).json({ topic });
}

async function getVersion(req: Request, res: Response) {
  const { originalId } = req.params;
  const versionStr = req.query.version as string;
  const version = parseInt(versionStr, 10);

  if (isNaN(version)) {
    return res.status(HttpStatusCodes.BAD_REQUEST).json({ error: 'Version must be a valid number' });
  }

  const topic = await TopicService.getVersion(originalId, version);
  res.status(HttpStatusCodes.OK).json({ topic });
}

async function getAllVersions(req: Request, res: Response) {
  const { originalId } = req.params;
  const versions = await TopicService.getAllVersions(originalId);
  res.status(HttpStatusCodes.OK).json({ versions });
}

async function add(req: Request, res: Response) {
  const topicData = Validators.add(req.body);
  const topic = await TopicService.addOne(topicData);
  res.status(HttpStatusCodes.CREATED).json({ topic });
}

async function update(req: Request, res: Response) {
  const { originalId } = req.params;
  const topicData = Validators.update(req.body);
  const topic = await TopicService.updateOne(originalId, topicData);
  res.status(HttpStatusCodes.OK).json({ topic });
}

async function remove(req: Request, res: Response) {
  const { originalId } = req.params;
  const result = await TopicService.delete(originalId);
  res.status(HttpStatusCodes.OK).json({ message: 'Topic deleted successfully', deletedCount: result.deletedCount });
}

async function getWithSubtopics(req: Request, res: Response) {
  const { originalId } = req.params;
  const topic = await TopicService.getTopicWithSubtopics(originalId);
  res.status(HttpStatusCodes.OK).json({ topic });
}

async function findShortestPath(req: Request, res: Response) {
  const { originalId } = req.params;
  const { to } = Validators.findPath(req.query);
  const path = await TopicService.findShortestPath(originalId, to);
  res.status(HttpStatusCodes.OK).json({ path });
}

export default {
  getAll,
  getOne,
  getLatest,
  getVersion,
  getAllVersions,
  add,
  update,
  delete: remove,
  getWithSubtopics,
  findShortestPath,
} as const;