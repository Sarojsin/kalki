export async function register() {
  if (process.env.NEXT_RUNTIME !== "nodejs") return;
  if (!process.env.MONGO_URI) return;

  try {
    const { ensureIndexes } = await import("./lib/indexes");
    await ensureIndexes();
  } catch (error) {
    // Never prevent the server from starting because of an index failure.
    console.error(
      JSON.stringify({
        level: "error",
        message: "indexes.startup_failed",
        error: error instanceof Error ? error.message : String(error),
      })
    );
  }
}
