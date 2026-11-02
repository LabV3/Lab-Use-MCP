#!/usr/bin/env node

import { McpStdioServer } from "./mcp-protocol.js";
import { registerAllTools } from "./tools-registry.js";

const SERVER_NAME = "Lab-Use-MCP";
const SERVER_VERSION = "1.0.0";

async function main() {
  process.title = "Lab-Use-MCP";

  // Handle uncaught errors cleanly so server doesn't crash silently
  process.on("uncaughtException", (err) => {
    process.stderr.write(`[Lab-Use-MCP] Uncaught exception: ${err.message}\n${err.stack}\n`);
  });

  process.on("unhandledRejection", (reason) => {
    process.stderr.write(`[Lab-Use-MCP] Unhandled rejection: ${reason}\n`);
  });

  const server = new McpStdioServer(SERVER_NAME, SERVER_VERSION);
  registerAllTools(server);

  server.start();
}

main().catch((err) => {
  process.stderr.write(`[Lab-Use-MCP] Fatal error: ${err.message}\n`);
  process.exit(1);
});
