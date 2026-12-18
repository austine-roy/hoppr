import { auth } from "./auth-server.js";
import { loadEnv } from "vite";
import { demo } from "./demo-server.js";
function setup(server) {
  server.middlewares.use(
    "/api",
    auth(
      { ...loadEnv(server.config.mode, process.cwd(), ""), ...process.env },
      server.config.mode === "offline" &&
        server.config.command === "serve" &&
        !server.config.isProduction,
    ),
  );

  server.middlewares.use("/api/demo", demo);
}
export default {
  server: {
    allowedHosts: ["hoppr-dhs4.onrender.com"],
    fs: {
      deny: [".env", ".env.*", "*.{crt,pem}", "**/.git/**", "**/*.sqlite*"],
    },
  },
  plugins: [
    { name: "demo", configureServer: setup, configurePreviewServer: setup },
  ],
};
