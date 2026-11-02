import { getNativeAddon } from "../native-addon.js";
import { McpToolDefinition, McpToolResult } from "../mcp-protocol.js";

export const waitForUiDefinition: McpToolDefinition = {
  name: "wait_for_ui",
  description: "Poll and wait until a window, title, or application appears or disappears (kills race conditions).",
  inputSchema: {
    type: "object",
    properties: {
      type: {
        type: "string",
        enum: ["window_title", "app_name"],
        default: "window_title",
        description: "What to look for: window_title or app_name"
      },
      pattern: {
        type: "string",
        description: "Substring of the window title or app process name to match"
      },
      state: {
        type: "string",
        enum: ["appear", "disappear"],
        default: "appear",
        description: "Whether to wait for the target to appear or disappear"
      },
      timeout_ms: {
        type: "number",
        default: 10000,
        description: "Maximum time in milliseconds to wait (default: 10000ms)"
      },
      interval_ms: {
        type: "number",
        default: 400,
        description: "Polling check interval in milliseconds (default: 400ms)"
      }
    },
    required: ["pattern"]
  }
};

export async function handleWaitForUi(args: any): Promise<McpToolResult> {
  const type = args.type || "window_title";
  const pattern = String(args.pattern || "").trim().toLowerCase();
  const state = args.state || "appear";
  const timeoutMs = Number(args.timeout_ms || 10000);
  const intervalMs = Math.max(100, Number(args.interval_ms || 400));

  const addon = getNativeAddon();
  const startTime = Date.now();

  while (Date.now() - startTime < timeoutMs) {
    let matched = false;
    let matchDetails: any = null;

    if (type === "window_title") {
      const windows = addon.listWindows?.() ?? [];
      const found = windows.find((w: any) =>
        typeof w.title === "string" && w.title.toLowerCase().includes(pattern)
      );
      if (found) {
        matched = true;
        matchDetails = found;
      }
    } else {
      const apps = addon.listApplications?.() ?? [];
      const found = apps.find((a: any) =>
        typeof a.name === "string" && a.name.toLowerCase().includes(pattern)
      );
      if (found) {
        matched = true;
        matchDetails = found;
      }
    }

    if (state === "appear" && matched) {
      return {
        content: [
          {
            type: "text",
            text: JSON.stringify({
              status: "appeared",
              elapsed_ms: Date.now() - startTime,
              match: matchDetails
            }, null, 2)
          }
        ]
      };
    }

    if (state === "disappear" && !matched) {
      return {
        content: [
          {
            type: "text",
            text: JSON.stringify({
              status: "disappeared",
              elapsed_ms: Date.now() - startTime
            }, null, 2)
          }
        ]
      };
    }

    await new Promise((r) => setTimeout(r, intervalMs));
  }

  return {
    isError: true,
    content: [
      {
        type: "text",
        text: JSON.stringify({
          status: "timed_out",
          elapsed_ms: Date.now() - startTime,
          pattern,
          expected_state: state
        }, null, 2)
      }
    ]
  };
}
