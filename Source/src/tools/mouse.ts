import { getNativeAddon } from "../native-addon.js";
import { McpToolDefinition, McpToolResult } from "../mcp-protocol.js";

export const mouseClickDefinition: McpToolDefinition = {
  name: "mouse_click",
  description: "Click at specific screen coordinates (x, y) using native Windows mouse events.",
  inputSchema: {
    type: "object",
    properties: {
      x: { type: "number", description: "X coordinate on screen" },
      y: { type: "number", description: "Y coordinate on screen" },
      button: {
        type: "string",
        enum: ["left", "right", "middle"],
        default: "left",
        description: "Mouse button to click"
      },
      click_count: {
        type: "number",
        default: 1,
        description: "Number of clicks: 1 for single click, 2 for double click"
      }
    },
    required: ["x", "y"]
  }
};

export async function handleMouseClick(args: any): Promise<McpToolResult> {
  const x = Number(args.x);
  const y = Number(args.y);
  const button = (args.button || "left").toLowerCase();
  const clickCount = Number(args.click_count || 1);

  const addon = getNativeAddon();
  if (typeof addon.clickAtPoint === "function") {
    addon.clickAtPoint(x, y, button, clickCount);
    return {
      content: [
        {
          type: "text",
          text: `Successfully clicked at (${x}, ${y}) with ${button} button (${clickCount}x).`
        }
      ]
    };
  }

  // Fallback to moveTo + mouseDown + mouseUp
  if (typeof addon.moveTo === "function") {
    addon.moveTo(x, y);
    for (let i = 0; i < clickCount; i++) {
      addon.mouseDown?.(button);
      addon.mouseUp?.(button);
    }
    return {
      content: [
        {
          type: "text",
          text: `Moved and clicked at (${x}, ${y}) via fallback mouse events.`
        }
      ]
    };
  }

  throw new Error("Native mouse click primitive is unavailable.");
}

export const mouseMoveDefinition: McpToolDefinition = {
  name: "mouse_move",
  description: "Move the mouse cursor to specific screen coordinates (x, y).",
  inputSchema: {
    type: "object",
    properties: {
      x: { type: "number", description: "Target X coordinate" },
      y: { type: "number", description: "Target Y coordinate" }
    },
    required: ["x", "y"]
  }
};

export async function handleMouseMove(args: any): Promise<McpToolResult> {
  const x = Number(args.x);
  const y = Number(args.y);

  const addon = getNativeAddon();
  if (typeof addon.moveTo === "function") {
    addon.moveTo(x, y);
    return {
      content: [
        {
          type: "text",
          text: `Moved cursor to (${x}, ${y}).`
        }
      ]
    };
  }

  throw new Error("Native mouse move primitive is unavailable.");
}

export const mouseDragDefinition: McpToolDefinition = {
  name: "mouse_drag",
  description: "Drag mouse cursor from start coordinates to end coordinates.",
  inputSchema: {
    type: "object",
    properties: {
      from_x: { type: "number", description: "Start X coordinate" },
      from_y: { type: "number", description: "Start Y coordinate" },
      to_x: { type: "number", description: "End X coordinate" },
      to_y: { type: "number", description: "End Y coordinate" }
    },
    required: ["from_x", "from_y", "to_x", "to_y"]
  }
};

export async function handleMouseDrag(args: any): Promise<McpToolResult> {
  const fromX = Number(args.from_x);
  const fromY = Number(args.from_y);
  const toX = Number(args.to_x);
  const toY = Number(args.to_y);

  const addon = getNativeAddon();
  if (typeof addon.drag === "function") {
    addon.drag(fromX, fromY, toX, toY);
    return {
      content: [
        {
          type: "text",
          text: `Dragged mouse from (${fromX}, ${fromY}) to (${toX}, ${toY}).`
        }
      ]
    };
  }

  throw new Error("Native mouse drag primitive is unavailable.");
}

export const mouseScrollDefinition: McpToolDefinition = {
  name: "mouse_scroll",
  description: "Scroll the mouse wheel at specific coordinates.",
  inputSchema: {
    type: "object",
    properties: {
      x: { type: "number", description: "X coordinate to scroll at" },
      y: { type: "number", description: "Y coordinate to scroll at" },
      direction: {
        type: "string",
        enum: ["up", "down", "left", "right"],
        default: "down",
        description: "Direction to scroll"
      },
      amount: {
        type: "number",
        default: 120,
        description: "Scroll delta amount (default: 120 standard wheel notch)"
      }
    },
    required: ["x", "y"]
  }
};

export async function handleMouseScroll(args: any): Promise<McpToolResult> {
  const x = Number(args.x);
  const y = Number(args.y);
  const direction = (args.direction || "down").toLowerCase();
  const rawAmount = Number(args.amount || 120);

  const isHorizontal = direction === "left" || direction === "right";
  const factor = direction === "up" || direction === "left" ? 1 : -1;
  const delta = Math.abs(rawAmount) * factor;

  const addon = getNativeAddon();
  if (typeof addon.scrollAt === "function") {
    addon.scrollAt(x, y, delta, isHorizontal);
    return {
      content: [
        {
          type: "text",
          text: `Scrolled ${direction} by delta ${delta} at (${x}, ${y}).`
        }
      ]
    };
  }

  throw new Error("Native mouse scroll primitive is unavailable.");
}

export const cursorPositionDefinition: McpToolDefinition = {
  name: "cursor_position",
  description: "Get the current (x, y) coordinates of the mouse cursor on screen.",
  inputSchema: {
    type: "object",
    properties: {}
  }
};

export async function handleCursorPosition(_args: any): Promise<McpToolResult> {
  const addon = getNativeAddon();
  const pt = addon.cursorPoint?.();
  if (pt) {
    return {
      content: [
        {
          type: "text",
          text: JSON.stringify({ x: pt.x, y: pt.y }, null, 2)
        }
      ]
    };
  }
  return {
    content: [
      {
        type: "text",
        text: JSON.stringify({ x: null, y: null, note: "Cursor position unavailable in this session." }, null, 2)
      }
    ]
  };
}
