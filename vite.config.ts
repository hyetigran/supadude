import { resolve } from "node:path";
import { defineConfig, type Plugin } from "vite";

/** Lets the Level Creator save into the repo. It exists only in the dev server, never in a build. */
const creatorServer: Plugin = {
  name: "supa-dude-level-creator",
  apply: "serve",
  configureServer(server) {
    server.middlewares.use("/__creator", async (request, response, next) => {
      try {
        const [{ createCreatorHandler }, { LevelStore }] = await Promise.all([
          server.ssrLoadModule("/tools/creatorServer.ts"), server.ssrLoadModule("/tools/levelStore.ts"),
        ]);
        await createCreatorHandler(new LevelStore(resolve(server.config.root, "src/levels")))(request, response);
      } catch (error) { next(error); }
    });
  },
};

export default defineConfig({
  plugins: [creatorServer],
  test: {
    environment: "node",
    include: ["src/**/*.test.ts", "tools/**/*.test.ts"],
  },
});
