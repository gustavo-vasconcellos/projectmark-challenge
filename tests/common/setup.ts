
import { beforeAll, afterAll, beforeEach, afterEach } from 'vitest';
import supertest, { Test } from 'supertest';
import TestAgent from 'supertest/lib/agent';
import mongoose from 'mongoose';

import app from '@src/server';
import { UserModel } from '@src/models/User';


/******************************************************************************
                                    Run
******************************************************************************/

let agent: TestAgent<Test>;

beforeAll(async () => {
  // Use a test database
  const testDbUri = process.env.MONGO_TEST_URI || 'mongodb://localhost:27017/projectmark-challenge-test';

  // Connect to test database
  if (mongoose.connection.readyState === 0) {
    await mongoose.connect(testDbUri);
  }

  agent = supertest.agent(app);
});

afterEach(async () => {
  // Clear the database after each test
  await UserModel.deleteMany({});
});

afterAll(async () => {
  // Close database connection after all tests
  await mongoose.connection.close();
});


/******************************************************************************
                                    Export
******************************************************************************/

export { agent };
