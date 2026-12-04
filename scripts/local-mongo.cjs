const { MongoMemoryServer } = require("mongodb-memory-server");

(async () => {
  const mongod = await MongoMemoryServer.create({
    instance: { port: 27017, dbName: "kalki-store" },
  });
  console.log("LOCAL_MONGO_URI=" + mongod.getUri("kalki-store"));
  // Keep the process alive while serving.
  setInterval(() => {}, 60_000);
})().catch((error) => {
  console.error("LOCAL_MONGO_FAILED", error);
  process.exit(1);
});
