import { spawn } from "node:child_process";
import { McpToolDefinition, McpToolResult } from "../mcp-protocol.js";

export const shellOpenDefinition: McpToolDefinition = {
  name: "shell_open",
  description: "Open any file with its default Windows application, launch a URL/protocol URI, or reveal a file in Explorer.",
  inputSchema: {
    type: "object",
    properties: {
      target: {
        type: "string",
        description: "File path, directory path, web URL (https://...), or Windows protocol URI (ms-settings:...)"
      },
      reveal_in_explorer: {
        type: "boolean",
        default: false,
        description: "If true, opens File Explorer and highlights the specified file"
      }
    },
    required: ["target"]
  }
};

export async function handleShellOpen(args: any): Promise<McpToolResult> {
  const target = String(args.target || "").trim();
  const reveal = Boolean(args.reveal_in_explorer);

  if (!target) {
    throw new Error("Must provide 'target' to open.");
  }

  if (reveal) {
    const child = spawn("explorer.exe", [`/select,${target}`], {
      detached: true,
      stdio: "ignore"
    });
    child.unref();

    return {
      content: [
        {
          type: "text",
          text: `Revealed file in Explorer: "${target}"`
        }
      ]
    };
  }

  // Use cmd.exe /c start "" "target" to open with associated program / default browser
  const child = spawn("cmd.exe", ["/c", "start", "", target], {
    detached: true,
    stdio: "ignore",
    windowsHide: true
  });
  child.unref();

  return {
    content: [
      {
        type: "text",
        text: `Launched target via Windows Shell: "${target}"`
      }
    ]
  };
}
