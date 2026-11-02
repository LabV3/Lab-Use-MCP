import { getNativeAddon } from "../native-addon.js";
import { McpToolDefinition, McpToolResult } from "../mcp-protocol.js";

export const listApplicationsDefinition: McpToolDefinition = {
  name: "list_applications",
  description: "List currently running desktop applications with process IDs and window details.",
  inputSchema: {
    type: "object",
    properties: {
      limit: {
        type: "number",
        default: 50,
        description: "Maximum number of applications to return"
      }
    }
  }
};

export async function handleListApplications(args: any): Promise<McpToolResult> {
  const limit = Number(args.limit || 50);
  const addon = getNativeAddon();

  try {
    const rawApps = addon.listApplications();
    const apps = Array.isArray(rawApps) ? rawApps.slice(0, limit) : [];
    return {
      content: [
        {
          type: "text",
          text: JSON.stringify(apps, null, 2)
        }
      ]
    };
  } catch (err: any) {
    return {
      content: [
        {
          type: "text",
          text: JSON.stringify({ error: err.message, apps: [] }, null, 2)
        }
      ]
    };
  }
}

export const listWindowsDefinition: McpToolDefinition = {
  name: "list_windows",
  description: "List visible desktop windows with handles, titles, PIDs, and screen bounds.",
  inputSchema: {
    type: "object",
    properties: {
      limit: {
        type: "number",
        default: 50,
        description: "Maximum number of windows to return"
      }
    }
  }
};

export async function handleListWindows(args: any): Promise<McpToolResult> {
  const limit = Number(args.limit || 50);
  const addon = getNativeAddon();

  try {
    const rawWindows = addon.listWindows();
    const windows = Array.isArray(rawWindows) ? rawWindows.slice(0, limit) : [];
    return {
      content: [
        {
          type: "text",
          text: JSON.stringify(windows, null, 2)
        }
      ]
    };
  } catch (err: any) {
    return {
      content: [
        {
          type: "text",
          text: JSON.stringify({ error: err.message, windows: [] }, null, 2)
        }
      ]
    };
  }
}

export const activateWindowDefinition: McpToolDefinition = {
  name: "activate_window",
  description: "Bring a specific window to the foreground by its window handle / ID.",
  inputSchema: {
    type: "object",
    properties: {
      window_id: {
        type: "number",
        description: "Window handle / ID (HWND) to activate"
      }
    },
    required: ["window_id"]
  }
};

export async function handleActivateWindow(args: any): Promise<McpToolResult> {
  const windowId = Number(args.window_id);
  const addon = getNativeAddon();

  if (typeof addon.activateWindow === "function") {
    const success = addon.activateWindow(windowId);
    return {
      content: [
        {
          type: "text",
          text: success
            ? `Successfully activated window ${windowId}.`
            : `Attempted activation for window ${windowId}.`
        }
      ]
    };
  }

  throw new Error("Native activateWindow primitive is unavailable.");
}

export const activateApplicationDefinition: McpToolDefinition = {
  name: "activate_application",
  description: "Activate a running application by its Process ID (PID).",
  inputSchema: {
    type: "object",
    properties: {
      pid: {
        type: "number",
        description: "Process ID (PID) of the application to activate"
      }
    },
    required: ["pid"]
  }
};

export async function handleActivateApplication(args: any): Promise<McpToolResult> {
  const pid = Number(args.pid);
  const addon = getNativeAddon();

  if (typeof addon.activateApplication === "function") {
    const success = addon.activateApplication(pid);
    return {
      content: [
        {
          type: "text",
          text: success
            ? `Successfully activated application PID ${pid}.`
            : `Dispatched activation for application PID ${pid}.`
        }
      ]
    };
  }

  throw new Error("Native activateApplication primitive is unavailable.");
}
