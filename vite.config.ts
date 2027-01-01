import { resolve } from "node:path";
import { defineConfig, type Plugin } from "vite";

/** Published files the Level Creator just wrote, and when. */
const published = new Map<string, number>();
const RECENT_MS = 3_000;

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
        const store = new LevelStore(resolve(server.config.root, "src/levels"), (path: string) => published.set(path, Date.now()));
        await createCreatorHandler(store)(request, response);
      } catch (error) { next(error); }
    });
  },
  /** Publishing must not reload the page and lose the undo history. Leaving the Creator reloads it instead. */
  hotUpdate: {
    order: "post",
    handler({ file, modules }) {
      if (Date.now() - (published.get(resolve(file)) ?? 0) > RECENT_MS) return;
      for (const module of modules) this.environment.moduleGraph.invalidateModule(module);
      return [];
    },
  },
};

export default defineConfig({
  plugins: [creatorServer],
  test: {
    environment: "node",
    include: ["src/**/*.test.ts", "tools/**/*.test.ts"],
  },
});
