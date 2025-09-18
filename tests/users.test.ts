import insertUrlParams from "inserturlparams";
import { beforeEach, describe, expect, it } from "vitest";

import { UserDocument, UserModel, UserRole } from "@src/models/User";
import { TopicModel } from "@src/models/Topic";
import { USER_NOT_FOUND_ERR } from "@src/services/UserService";

import HttpStatusCodes from "@src/common/constants/HttpStatusCodes";

import Paths from "./common/Paths";
import { agent } from "./common/setup";
import { generateAuthToken, getAuthHeaders, createUserTokens } from "./common/auth-helper";

const TEST_USERS = [
  { name: "Sean Maxwell", email: "sean.maxwell@gmail.com", role: UserRole.ADMIN },
  { name: "John Smith", email: "john.smith@gmail.com", role: UserRole.EDITOR },
  { name: "Gordan Freeman", email: "gordan.freeman@gmail.com", role: UserRole.VIEWER },
] as const;

describe("UserRouter", () => {
  let dbUsers: UserDocument[] = [];
  let authToken: string;
  let tokens: { adminToken: string; editorToken: string; viewerToken: string };

  beforeEach(async () => {
    await UserModel.deleteMany({});
    await TopicModel.deleteMany({});
    dbUsers = await UserModel.insertMany(TEST_USERS);
    authToken = generateAuthToken({
      _id: dbUsers[0]._id!.toString(),
      email: dbUsers[0].email,
      role: dbUsers[0].role
    });
    tokens = createUserTokens(dbUsers);
  });

  describe(`"GET:${Paths.Users.List}"`, () => {
    it("should return a JSON object with all users and status 200", async () => {
      const res = await agent.get(Paths.Users.List).set(getAuthHeaders(authToken));

      expect(res.status).toBe(HttpStatusCodes.OK);
      expect(res.body.users).toHaveLength(3);
      expect(res.body.users[0]).toHaveProperty("name");
      expect(res.body.users[0]).toHaveProperty("email");
      expect(res.body.users[0]).toHaveProperty("role");
      expect(res.body.users[0]).toHaveProperty("createdAt");
      expect(res.body.users[0]).toHaveProperty("_id");
    });

    it("should return empty array when no users exist", async () => {
      await UserModel.deleteMany({});
      const res = await agent.get(Paths.Users.List).set(getAuthHeaders(authToken));

      expect(res.status).toBe(HttpStatusCodes.OK);
      expect(res.body.users).toHaveLength(0);
    });

    it("should return 401 when no auth token is provided", async () => {
      const res = await agent.get(Paths.Users.List);
      expect(res.status).toBe(HttpStatusCodes.UNAUTHORIZED);
    });

    it("should return 403 when invalid token is provided", async () => {
      const res = await agent.get(Paths.Users.List).set(getAuthHeaders("invalid-token"));
      expect(res.status).toBe(HttpStatusCodes.FORBIDDEN);
    });
  });

  describe(`"GET:${Paths.Users.Get}"`, () => {
    it("should return a user by ID with status 200", async () => {
      const userId = dbUsers[0]?._id?.toString();
      const res = await agent.get(
        insertUrlParams(Paths.Users.Get, { id: userId }),
      ).set(getAuthHeaders(authToken));

      expect(res.status).toBe(HttpStatusCodes.OK);
      expect(res.body.user.name).toBe(dbUsers[0].name);
      expect(res.body.user.email).toBe(dbUsers[0].email);
      expect(res.body.user.role).toBe(dbUsers[0].role);
      expect(res.body.user).toHaveProperty("createdAt");
    });

    it("should return 404 when user does not exist", async () => {
      const fakeId = "507f1f77bcf86cd799439011";
      const res = await agent.get(
        insertUrlParams(Paths.Users.Get, { id: fakeId }),
      ).set(getAuthHeaders(authToken));

      expect(res.status).toBe(HttpStatusCodes.NOT_FOUND);
      expect(res.body.error).toBe(USER_NOT_FOUND_ERR);
    });

    it("should return 500 when ID format is invalid", async () => {
      const invalidId = "invalid-id";
      const res = await agent.get(
        insertUrlParams(Paths.Users.Get, { id: invalidId }),
      ).set(getAuthHeaders(authToken));

      expect(res.status).toBe(HttpStatusCodes.INTERNAL_SERVER_ERROR);
    });

    it("should return 401 when no auth token is provided", async () => {
      const userId = dbUsers[0]?._id?.toString();
      const res = await agent.get(
        insertUrlParams(Paths.Users.Get, { id: userId }),
      );
      expect(res.status).toBe(HttpStatusCodes.UNAUTHORIZED);
    });
  });

  describe(`"POST:${Paths.Users.Add}"`, () => {
    it("should create a new user and return 201", async () => {
      const newUser = { name: "Jane Doe", email: "jane.doe@example.com", role: UserRole.EDITOR };
      const res = await agent.post(Paths.Users.Add).send(newUser);

      expect(res.status).toBe(HttpStatusCodes.CREATED);
      expect(res.body.user.name).toBe(newUser.name);
      expect(res.body.user.email).toBe(newUser.email);
      expect(res.body.user.role).toBe(newUser.role);
      expect(res.body.user).toHaveProperty("createdAt");
      expect(res.body.user).toHaveProperty("_id");
    });

    it("should return 400 when name is missing", async () => {
      const invalidUser = { email: "test@example.com", role: UserRole.VIEWER };
      const res = await agent.post(Paths.Users.Add).send(invalidUser);

      expect(res.status).toBe(HttpStatusCodes.BAD_REQUEST);
    });

    it("should return 400 when email is missing", async () => {
      const invalidUser = { name: "Test User", role: UserRole.VIEWER };
      const res = await agent.post(Paths.Users.Add).send(invalidUser);

      expect(res.status).toBe(HttpStatusCodes.BAD_REQUEST);
    });

    it("should return 400 when email format is invalid", async () => {
      const invalidUser = { name: "Test User", email: "invalid-email", role: UserRole.VIEWER };
      const res = await agent.post(Paths.Users.Add).send(invalidUser);

      expect(res.status).toBe(HttpStatusCodes.BAD_REQUEST);
    });

    it("should return 400 when email already exists", async () => {
      const duplicateUser = { name: "Another User", email: dbUsers[0].email, role: UserRole.VIEWER };
      const res = await agent.post(Paths.Users.Add).send(duplicateUser);

      expect(res.status).toBe(HttpStatusCodes.BAD_REQUEST);
    });

    it("should return 400 when invalid role is provided", async () => {
      const invalidUser = { name: "Test User", email: "test@example.com", role: "InvalidRole" };
      const res = await agent.post(Paths.Users.Add).send(invalidUser);

      expect(res.status).toBe(HttpStatusCodes.BAD_REQUEST);
    });
  });

  describe(`"PUT:${Paths.Users.Update}"`, () => {
    it("should update a user and return 200", async () => {
      const userId = dbUsers[0]?._id?.toString();
      const updateData = { name: "Updated Name", email: "updated@example.com", role: UserRole.EDITOR };
      const res = await agent.put(
        insertUrlParams(Paths.Users.Update, { id: userId }),
      ).set(getAuthHeaders(authToken)).send(updateData);

      expect(res.status).toBe(HttpStatusCodes.OK);
      expect(res.body.user.name).toBe(updateData.name);
      expect(res.body.user.email).toBe(updateData.email);
      expect(res.body.user.role).toBe(updateData.role);
    });

    it("should partially update a user when only name is provided", async () => {
      const userId = dbUsers[0]?._id?.toString();
      const updateData = { name: "Partially Updated" };
      const res = await agent.put(
        insertUrlParams(Paths.Users.Update, { id: userId }),
      ).set(getAuthHeaders(authToken)).send(updateData);

      expect(res.status).toBe(HttpStatusCodes.OK);
      expect(res.body.user.name).toBe(updateData.name);
      expect(res.body.user.email).toBe(dbUsers[0].email);
    });

    it("should return 404 when updating non-existent user", async () => {
      const fakeId = "507f1f77bcf86cd799439011";
      const updateData = { name: "Updated Name" };
      const res = await agent.put(
        insertUrlParams(Paths.Users.Update, { id: fakeId }),
      ).set(getAuthHeaders(authToken)).send(updateData);

      expect(res.status).toBe(HttpStatusCodes.NOT_FOUND);
      expect(res.body.error).toBe(USER_NOT_FOUND_ERR);
    });

    it("should return 400 when email format is invalid", async () => {
      const userId = dbUsers[0]?._id?.toString();
      const updateData = { email: "invalid-email-format" };
      const res = await agent.put(
        insertUrlParams(Paths.Users.Update, { id: userId }),
      ).set(getAuthHeaders(authToken)).send(updateData);

      expect(res.status).toBe(HttpStatusCodes.BAD_REQUEST);
    });

    it("should return 500 when ID format is invalid", async () => {
      const invalidId = "invalid-id";
      const updateData = { name: "Updated Name" };
      const res = await agent.put(
        insertUrlParams(Paths.Users.Update, { id: invalidId }),
      ).set(getAuthHeaders(authToken)).send(updateData);

      expect(res.status).toBe(HttpStatusCodes.INTERNAL_SERVER_ERROR);
    });

    it("should return 401 when no auth token is provided", async () => {
      const userId = dbUsers[0]?._id?.toString();
      const updateData = { name: "Updated Name" };
      const res = await agent.put(
        insertUrlParams(Paths.Users.Update, { id: userId }),
      ).send(updateData);
      expect(res.status).toBe(HttpStatusCodes.UNAUTHORIZED);
    });
  });

  describe(`"DELETE:${Paths.Users.Delete}"`, () => {
    it("should delete a user and return 200", async () => {
      const userId = dbUsers[0]?._id?.toString();
      const res = await agent.delete(
        insertUrlParams(Paths.Users.Delete, { id: userId }),
      ).set(getAuthHeaders(authToken));

      expect(res.status).toBe(HttpStatusCodes.OK);
      expect(res.body.user._id).toBe(userId);

      const checkRes = await agent.get(
        insertUrlParams(Paths.Users.Get, { id: userId }),
      ).set(getAuthHeaders(authToken));
      expect(checkRes.status).toBe(HttpStatusCodes.NOT_FOUND);
    });

    it("should return 404 when deleting non-existent user", async () => {
      const fakeId = "507f1f77bcf86cd799439011";
      const res = await agent.delete(
        insertUrlParams(Paths.Users.Delete, { id: fakeId }),
      ).set(getAuthHeaders(authToken));

      expect(res.status).toBe(HttpStatusCodes.NOT_FOUND);
      expect(res.body.error).toBe(USER_NOT_FOUND_ERR);
    });

    it("should return 500 when ID format is invalid", async () => {
      const invalidId = "invalid-id";
      const res = await agent.delete(
        insertUrlParams(Paths.Users.Delete, { id: invalidId }),
      ).set(getAuthHeaders(authToken));

      expect(res.status).toBe(HttpStatusCodes.INTERNAL_SERVER_ERROR);
    });

    it("should return 401 when no auth token is provided", async () => {
      const userId = dbUsers[0]?._id?.toString();
      const res = await agent.delete(
        insertUrlParams(Paths.Users.Delete, { id: userId }),
      );
      expect(res.status).toBe(HttpStatusCodes.UNAUTHORIZED);
    });
  });

  describe("Role-based Access Control", () => {
    const userId = () => dbUsers[1]?._id?.toString(); // Use editor user for operations

    describe("Admin Role", () => {
      it("should allow admin to access all endpoints", async () => {
        // GET operations
        const getListRes = await agent.get(Paths.Users.List).set(getAuthHeaders(tokens.adminToken));
        expect(getListRes.status).toBe(HttpStatusCodes.OK);

        const getUserRes = await agent.get(
          insertUrlParams(Paths.Users.Get, { id: userId() }),
        ).set(getAuthHeaders(tokens.adminToken));
        expect(getUserRes.status).toBe(HttpStatusCodes.OK);

        // PUT operations
        const updateRes = await agent.put(
          insertUrlParams(Paths.Users.Update, { id: userId() }),
        ).set(getAuthHeaders(tokens.adminToken)).send({ name: "Updated by Admin" });
        expect(updateRes.status).toBe(HttpStatusCodes.OK);

        // DELETE operations
        const deleteRes = await agent.delete(
          insertUrlParams(Paths.Users.Delete, { id: userId() }),
        ).set(getAuthHeaders(tokens.adminToken));
        expect(deleteRes.status).toBe(HttpStatusCodes.OK);
      });
    });

    describe("Editor Role", () => {
      it("should allow editor to access GET and PUT endpoints", async () => {
        // GET operations should work
        const getListRes = await agent.get(Paths.Users.List).set(getAuthHeaders(tokens.editorToken));
        expect(getListRes.status).toBe(HttpStatusCodes.OK);

        const getUserRes = await agent.get(
          insertUrlParams(Paths.Users.Get, { id: userId() }),
        ).set(getAuthHeaders(tokens.editorToken));
        expect(getUserRes.status).toBe(HttpStatusCodes.OK);

        // PUT operations should work
        const updateRes = await agent.put(
          insertUrlParams(Paths.Users.Update, { id: userId() }),
        ).set(getAuthHeaders(tokens.editorToken)).send({ name: "Updated by Editor" });
        expect(updateRes.status).toBe(HttpStatusCodes.OK);
      });

      it("should deny editor access to DELETE endpoints", async () => {
        const deleteRes = await agent.delete(
          insertUrlParams(Paths.Users.Delete, { id: userId() }),
        ).set(getAuthHeaders(tokens.editorToken));
        expect(deleteRes.status).toBe(HttpStatusCodes.FORBIDDEN);
        expect(deleteRes.body.error).toContain("Editor role cannot perform DELETE operations");
      });
    });

    describe("Viewer Role", () => {
      it("should allow viewer to access only GET endpoints", async () => {
        // GET operations should work
        const getListRes = await agent.get(Paths.Users.List).set(getAuthHeaders(tokens.viewerToken));
        expect(getListRes.status).toBe(HttpStatusCodes.OK);

        const getUserRes = await agent.get(
          insertUrlParams(Paths.Users.Get, { id: userId() }),
        ).set(getAuthHeaders(tokens.viewerToken));
        expect(getUserRes.status).toBe(HttpStatusCodes.OK);
      });

      it("should deny viewer access to PUT endpoints", async () => {
        const updateRes = await agent.put(
          insertUrlParams(Paths.Users.Update, { id: userId() }),
        ).set(getAuthHeaders(tokens.viewerToken)).send({ name: "Updated by Viewer" });
        expect(updateRes.status).toBe(HttpStatusCodes.FORBIDDEN);
        expect(updateRes.body.error).toContain("Viewer role cannot perform PUT operations");
      });

      it("should deny viewer access to DELETE endpoints", async () => {
        const deleteRes = await agent.delete(
          insertUrlParams(Paths.Users.Delete, { id: userId() }),
        ).set(getAuthHeaders(tokens.viewerToken));
        expect(deleteRes.status).toBe(HttpStatusCodes.FORBIDDEN);
        expect(deleteRes.body.error).toContain("Viewer role cannot perform DELETE operations");
      });
    });
  });
});
