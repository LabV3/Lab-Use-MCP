import { getNativeAddon } from "../native-addon.js";
import { McpToolDefinition, McpToolResult } from "../mcp-protocol.js";

export const getElementAtPointDefinition: McpToolDefinition = {
  name: "get_element_at_point",
  description: "Inspect the native UI accessibility element at screen coordinates (x, y).",
  inputSchema: {
    type: "object",
    properties: {
      x: { type: "number", description: "Screen X coordinate" },
      y: { type: "number", description: "Screen Y coordinate" }
    },
    required: ["x", "y"]
  }
};

export async function handleGetElementAtPoint(args: any): Promise<McpToolResult> {
  const x = Number(args.x);
  const y = Number(args.y);
  const addon = getNativeAddon();

  if (typeof addon.elementAtPoint === "function") {
    try {
      const element = await Promise.resolve(addon.elementAtPoint(x, y));
      return {
        content: [
          {
            type: "text",
            text: JSON.stringify(element ?? { note: "No accessibility element found at point" }, null, 2)
          }
        ]
      };
    } catch (err: any) {
      return {
        content: [
          {
            type: "text",
            text: JSON.stringify({ error: err.message }, null, 2)
          }
        ]
      };
    }
  }

  throw new Error("Native elementAtPoint primitive is unavailable.");
}

export const readElementDefinition: McpToolDefinition = {
  name: "read_element",
  description: "Read details, states, and supported actions for an accessibility element reference.",
  inputSchema: {
    type: "object",
    properties: {
      ref: {
        type: "object",
        description: "Element reference object previously returned by get_element_at_point or window capture"
      }
    },
    required: ["ref"]
  }
};

export async function handleReadElement(args: any): Promise<McpToolResult> {
  const ref = args.ref;
  const addon = getNativeAddon();

  if (typeof addon.readElement === "function") {
    try {
      const result = await Promise.resolve(addon.readElement(ref));
      return {
        content: [
          {
            type: "text",
            text: JSON.stringify(result ?? { note: "Element could not be read or is stale." }, null, 2)
          }
        ]
      };
    } catch (err: any) {
      return {
        content: [
          {
            type: "text",
            text: JSON.stringify({ error: err.message }, null, 2)
          }
        ]
      };
    }
  }

  throw new Error("Native readElement primitive is unavailable.");
}

export const setElementValueDefinition: McpToolDefinition = {
  name: "set_element_value",
  description: "Directly set the text value of an input element using Windows UI Automation without typing.",
  inputSchema: {
    type: "object",
    properties: {
      ref: {
        type: "object",
        description: "Element reference object"
      },
      value: {
        type: "string",
        description: "New text value to set"
      }
    },
    required: ["ref", "value"]
  }
};

export async function handleSetElementValue(args: any): Promise<McpToolResult> {
  const ref = args.ref;
  const value = String(args.value ?? "");
  const addon = getNativeAddon();

  if (typeof addon.setValue === "function") {
    try {
      const res = await Promise.resolve(addon.setValue(ref, value));
      return {
        content: [
          {
            type: "text",
            text: `Successfully set element value. Result: ${JSON.stringify(res)}`
          }
        ]
      };
    } catch (err: any) {
      throw new Error(`Failed to set element value: ${err.message}`);
    }
  }

  throw new Error("Native setValue primitive is unavailable.");
}

export const performElementActionDefinition: McpToolDefinition = {
  name: "perform_element_action",
  description: "Invoke a semantic accessibility action on a UI element (e.g. 'invoke', 'toggle', 'expand', 'collapse', 'select').",
  inputSchema: {
    type: "object",
    properties: {
      ref: {
        type: "object",
        description: "Element reference object"
      },
      action: {
        type: "string",
        enum: ["invoke", "toggle", "expand", "collapse", "select"],
        description: "Action name to perform"
      }
    },
    required: ["ref", "action"]
  }
};

export async function handlePerformElementAction(args: any): Promise<McpToolResult> {
  const ref = args.ref;
  const action = String(args.action ?? "invoke").toLowerCase();
  const addon = getNativeAddon();

  if (typeof addon.performAction === "function") {
    try {
      const res = await Promise.resolve(addon.performAction(ref, action));
      return {
        content: [
          {
            type: "text",
            text: `Performed action "${action}" on element. Result: ${JSON.stringify(res)}`
          }
        ]
      };
    } catch (err: any) {
      throw new Error(`Failed to perform action "${action}": ${err.message}`);
    }
  }

  throw new Error("Native performAction primitive is unavailable.");
}
