
import { beforeAll, afterAll, afterEach } from 'vitest';
import supertest, { Test } from 'supertest';
import TestAgent from 'supertest/lib/agent';
import mongoose from 'mongoose';

import app from '@src/server';


/******************************************************************************
                                    Run
******************************************************************************/

let agent: TestAgent<Test>;

beforeAll(async () => {
  // Create unique database name for this test run
  const timestamp = Date.now();
  const random = Math.random().toString(36).substring(7);
  const testDbName = `projectmark-test-${timestamp}-${random}`;
  const testDbUri = process.env.MONGO_TEST_URI || `mongodb://localhost:27017/${testDbName}`;

  // Disconnect from any existing connection
  if (mongoose.connection.readyState !== 0) {
    await mongoose.disconnect();
  }

  // Connect to unique test database
  await mongoose.connect(testDbUri);

  agent = supertest.agent(app);
});


afterEach(async () => {
  // Clear all collections after each test to ensure isolation
  if (mongoose.connection.readyState === 1) {
    const collections = await mongoose.connection.db.collections();
    await Promise.all(collections.map(collection => collection.deleteMany({})));
  }
});

afterAll(async () => {
  // Clear all collections and close connection
  if (mongoose.connection.readyState === 1) {
    const collections = await mongoose.connection.db.collections();
    await Promise.all(collections.map(collection => collection.deleteMany({})));
    await mongoose.connection.close();
  }
});


/******************************************************************************
                                    Export
******************************************************************************/

export { agent };
