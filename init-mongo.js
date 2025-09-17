db = db.getSiblingDB("projectmark");

db.createUser({
  user: "appuser",
  pwd: "apppassword",
  roles: [
    {
      role: "readWrite",
      db: "projectmark",
    },
  ],
});

db = db.getSiblingDB("projectmark-test");

db.createUser({
  user: "testuser",
  pwd: "testpassword",
  roles: [
    {
      role: "readWrite",
      db: "projectmark-test",
    },
  ],
});
