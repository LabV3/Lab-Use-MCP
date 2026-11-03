#!/usr/bin/env node

// src/mcp-protocol.ts
import { createInterface } from "node:readline";
var McpStdioServer = class {
  serverName;
  serverVersion;
  tools = /* @__PURE__ */ new Map();
  readlineInterface = null;
  constructor(serverName, serverVersion) {
    this.serverName = serverName;
    this.serverVersion = serverVersion;
  }
  registerTool(definition, handler) {
    this.tools.set(definition.name, { definition, handler });
  }
  start() {
    this.readlineInterface = createInterface({
      input: process.stdin,
      output: process.stdout,
      terminal: false
    });
    this.readlineInterface.on("line", async (line) => {
      const trimmed = line.trim();
      if (!trimmed) return;
      try {
        const request = JSON.parse(trimmed);
        await this.handleRequest(request);
      } catch (err) {
        this.sendError(null, -32700, "Parse error: " + (err?.message || String(err)));
      }
    });
    process.on("SIGINT", () => this.stop());
    process.on("SIGTERM", () => this.stop());
    process.stderr.write(`[Lab-Use-MCP] Server "${this.serverName}" v${this.serverVersion} started on stdio.
`);
  }
  stop() {
    if (this.readlineInterface) {
      this.readlineInterface.close();
      this.readlineInterface = null;
    }
    process.stderr.write(`[Lab-Use-MCP] Server stopped.
`);
    process.exit(0);
  }
  async handleRequest(request) {
    const { id, method, params } = request;
    if (method === "notifications/initialized") {
      return;
    }
    if (method === "ping") {
      this.sendResponse(id, {});
      return;
    }
    if (method === "initialize") {
      this.sendResponse(id, {
        protocolVersion: "2024-11-05",
        capabilities: {
          tools: {
            listChanged: false
          }
        },
        serverInfo: {
          name: this.serverName,
          version: this.serverVersion
        },
        instructions: `Lab-Use-MCP: High-Performance Native Windows Computer Use MCP Server (35 Tools)

Available Tool Categories & Required Parameters:
1. Mouse Navigation & Interaction:
   - cursor_position: Get current cursor coordinates {}.
   - mouse_move: Move cursor to screen coordinates { x: number, y: number }.
   - mouse_click: Click at coordinates { x: number, y: number, button?: "left"|"right"|"middle", click_count?: 1|2 }.
   - mouse_drag: Drag between coordinates { from_x: number, from_y: number, to_x: number, to_y: number }.
   - mouse_scroll: Scroll at point { x: number, y: number, direction?: "up"|"down"|"left"|"right", amount?: number }.

2. Keyboard Input:
   - type_text: Type text into active window { text: string }.
   - press_key: Press single key { key: string } (e.g. "Enter", "Tab", "Escape", "Space", "Backspace", "F1"-"F12").
   - key_shortcut: Execute combination { shortcut: string } (e.g. "ctrl+c", "ctrl+v", "alt+tab", "win+d", "ctrl+shift+esc").

3. Window & Application Management:
   - list_applications: List running desktop apps with PIDs {}.
   - list_windows: List visible desktop windows with handles (HWND), titles, PIDs, and bounds {}.
   - activate_window: Bring window to foreground { window_id: number }.
   - activate_application: Activate app by PID { pid: number }.
   - window_layout: Position/state control { action: "maximize"|"minimize"|"restore"|"snap_left"|"snap_right"|"center"|"set_bounds"|"close", window_id?: number, title?: string, bounds?: { x, y, width, height } }.

4. Accessibility (UI Automation):
   - get_element_at_point: Inspect native UI element at coordinates { x: number, y: number }.
   - read_element: Read details/states of UI element { ref: object }.
   - set_element_value: Directly set text value of input element without typing { ref: object, value: string }.
   - perform_element_action: Invoke action on element { ref: object, action: "invoke"|"toggle"|"expand"|"collapse"|"select" }.

5. Vision, Screen & OCR:
   - locate_text_on_screen: Search text on screen using OCR { text: string, case_sensitive?: boolean } -> returns center (x, y) coordinates for clicking.
   - capture_screen: Full desktop screenshot { display_id?: number } -> returns image/png base64 data.
   - capture_window: Capture specific window { window_id?: number, title?: string } -> returns image/png base64 data.
   - inspect_pixel_color: Inspect exact color { x: number, y: number } -> returns RGB, Hex, and luminance.

6. Synchronization & Race Condition Control:
   - wait_for_ui: Poll until window/app appears or disappears { pattern: string, type?: "window_title"|"app_name", state?: "appear"|"disappear", timeout_ms?: number, interval_ms?: number }.

7. Clipboard:
   - get_clipboard: Read text from Windows clipboard {}.
   - set_clipboard: Write text to Windows clipboard { text: string }.

8. System, Shell & Audio:
   - system_info: Displays, resolutions, scaling, OS and node info {}.
   - shell_open: Open file, directory, web URL or protocol URI { target: string, reveal_in_explorer?: boolean }.
   - audio_media_control: Control system volume or play task alerts { action: "play_alert"|"get_volume"|"set_volume"|"mute"|"unmute", volume_percent?: number, alert_sound?: "asterisk"|"beep"|"exclamation"|"hand"|"question" }.

9. Process & Command Execution:
   - powershell_exec: Execute PowerShell command { command: string, background?: boolean, wait_ms?: number }.
   - terminal_exec: Execute Command Prompt cmd.exe command { command: string, background?: boolean, wait_ms?: number }.
   - process_list: List running processes with PIDs and memory {}.
   - process_kill: Terminate process { pid?: number, name?: string, force?: boolean }.

10. Registry & Desktop Notifications:
   - registry_read: Read registry value or list keys { path: string, name?: string }.
   - registry_write: Write registry value { path: string, name: string, value: any, value_type?: "REG_SZ"|"REG_DWORD"|"REG_QWORD"|"REG_BINARY"|"REG_MULTI_SZ" }.
   - registry_delete: Delete registry value or key { path: string, name?: string }.
   - show_notification: Display Windows desktop notification toast/balloon { message: string, title?: string }.`
      });
      return;
    }
    if (method === "tools/list") {
      const toolList = Array.from(this.tools.values()).map((t) => t.definition);
      this.sendResponse(id, { tools: toolList });
      return;
    }
    if (method === "tools/call") {
      const toolName = params?.name;
      const toolArgs = params?.arguments || {};
      const toolEntry = this.tools.get(toolName);
      if (!toolEntry) {
        this.sendError(id, -32601, `Tool not found: "${toolName}"`);
        return;
      }
      try {
        const result = await toolEntry.handler(toolArgs);
        this.sendResponse(id, result);
      } catch (err) {
        this.sendResponse(id, {
          isError: true,
          content: [
            {
              type: "text",
              text: `Error executing tool "${toolName}": ${err?.message || String(err)}`
            }
          ]
        });
      }
      return;
    }
    if (id !== void 0 && id !== null) {
      this.sendError(id, -32601, `Method not implemented: ${method}`);
    }
  }
  sendResponse(id, result) {
    if (id === void 0 || id === null) return;
    const response = {
      jsonrpc: "2.0",
      id,
      result
    };
    process.stdout.write(JSON.stringify(response) + "\n");
  }
  sendError(id, code, message, data) {
    const response = {
      jsonrpc: "2.0",
      id: id ?? null,
      error: { code, message, data }
    };
    process.stdout.write(JSON.stringify(response) + "\n");
  }
};

// src/native-addon.ts
import { createRequire } from "node:module";
import { existsSync } from "node:fs";
import { join, dirname } from "node:path";
import { fileURLToPath } from "node:url";
var require2 = createRequire(import.meta.url);
var __filename = fileURLToPath(import.meta.url);
var __dirname = dirname(__filename);
function resolveAddonPath() {
  const candidatePaths = [
    join(__dirname, "ax_native.node"),
    join(__dirname, "..", "native", "ax_native.node"),
    join(__dirname, "native", "ax_native.node"),
    join(process.cwd(), "ax_native.node"),
    join(process.cwd(), "Release", "ax_native.node"),
    "C:\\Program Files\\ZCode\\resources\\tools\\cua-helper\\build\\Release\\ax_native.node"
  ];
  for (const p of candidatePaths) {
    if (existsSync(p)) {
      return p;
    }
  }
  throw new Error(
    "Could not locate ax_native.node. Ensure ax_native.node is placed alongside index.js in Release/ or Source/native/."
  );
}
var loadedAddon = null;
function getNativeAddon() {
  if (loadedAddon) return loadedAddon;
  const path = resolveAddonPath();
  try {
    loadedAddon = require2(path);
    return loadedAddon;
  } catch (err) {
    throw new Error(`Failed to load native C++ addon at "${path}": ${err.message}`);
  }
}

// src/tools/mouse.ts
var mouseClickDefinition = {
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
async function handleMouseClick(args) {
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
var mouseMoveDefinition = {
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
async function handleMouseMove(args) {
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
var mouseDragDefinition = {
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
async function handleMouseDrag(args) {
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
var mouseScrollDefinition = {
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
async function handleMouseScroll(args) {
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
var cursorPositionDefinition = {
  name: "cursor_position",
  description: "Get the current (x, y) coordinates of the mouse cursor on screen.",
  inputSchema: {
    type: "object",
    properties: {}
  }
};
async function handleCursorPosition(_args) {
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

// src/tools/keyboard.ts
var typeTextDefinition = {
  name: "type_text",
  description: "Type text into the currently active/focused window.",
  inputSchema: {
    type: "object",
    properties: {
      text: { type: "string", description: "Text string to type" }
    },
    required: ["text"]
  }
};
async function handleTypeText(args) {
  const text = String(args.text ?? "");
  const addon = getNativeAddon();
  if (typeof addon.typeTextGlobal === "function") {
    const success = addon.typeTextGlobal(text);
    return {
      content: [
        {
          type: "text",
          text: success ? `Successfully typed ${text.length} characters.` : `Typed text dispatch completed.`
        }
      ]
    };
  }
  throw new Error("Native typeTextGlobal primitive is unavailable.");
}
var pressKeyDefinition = {
  name: "press_key",
  description: "Press a specific key on the keyboard (e.g. Enter, Tab, Escape, Backspace, Space, Up, Down, Left, Right).",
  inputSchema: {
    type: "object",
    properties: {
      key: {
        type: "string",
        description: "Name of the key to press (e.g. 'Enter', 'Tab', 'Escape', 'Backspace', 'Space', 'Up', 'Down', 'F1-F12')"
      }
    },
    required: ["key"]
  }
};
async function handlePressKey(args) {
  const key = String(args.key ?? "").trim();
  const addon = getNativeAddon();
  if (typeof addon.pressKeyGlobal === "function") {
    const success = addon.pressKeyGlobal(key);
    return {
      content: [
        {
          type: "text",
          text: success ? `Pressed key "${key}".` : `Dispatched key "${key}".`
        }
      ]
    };
  }
  throw new Error("Native pressKeyGlobal primitive is unavailable.");
}
var keyShortcutDefinition = {
  name: "key_shortcut",
  description: "Execute a keyboard shortcut combination (e.g. 'ctrl+c', 'ctrl+v', 'alt+tab', 'win+d', 'ctrl+shift+esc').",
  inputSchema: {
    type: "object",
    properties: {
      shortcut: {
        type: "string",
        description: "Shortcut string, e.g. 'ctrl+c', 'ctrl+v', 'alt+tab', 'ctrl+shift+s'"
      }
    },
    required: ["shortcut"]
  }
};
async function handleKeyShortcut(args) {
  const shortcut = String(args.shortcut ?? "").trim().toLowerCase();
  const parts = shortcut.split("+").map((s) => s.trim());
  const addon = getNativeAddon();
  const modifierMap = {
    ctrl: "control",
    control: "control",
    alt: "alt",
    shift: "shift",
    win: "meta",
    meta: "meta",
    cmd: "meta",
    command: "meta"
  };
  const modifiers = [];
  let primaryKey = "";
  for (const p of parts) {
    if (modifierMap[p]) {
      modifiers.push(modifierMap[p]);
    } else {
      primaryKey = p;
    }
  }
  if (!primaryKey && modifiers.length === 0) {
    throw new Error(`Invalid shortcut specification: "${shortcut}"`);
  }
  if (typeof addon.pressKeyGlobal === "function") {
    try {
      const res = addon.pressKeyGlobal(shortcut);
      if (res) {
        return {
          content: [
            {
              type: "text",
              text: `Executed shortcut "${shortcut}".`
            }
          ]
        };
      }
    } catch {
    }
  }
  for (const mod of modifiers) {
    addon.keyDownGlobal?.(mod);
  }
  if (primaryKey) {
    addon.pressKeyGlobal?.(primaryKey);
  }
  for (let i = modifiers.length - 1; i >= 0; i--) {
    addon.keyUpGlobal?.(modifiers[i]);
  }
  return {
    content: [
      {
        type: "text",
        text: `Executed shortcut sequence: ${shortcut}`
      }
    ]
  };
}

// src/tools/windows.ts
var listApplicationsDefinition = {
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
async function handleListApplications(args) {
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
  } catch (err) {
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
var listWindowsDefinition = {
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
async function handleListWindows(args) {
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
  } catch (err) {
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
var activateWindowDefinition = {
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
async function handleActivateWindow(args) {
  const windowId = Number(args.window_id);
  const addon = getNativeAddon();
  if (typeof addon.activateWindow === "function") {
    const success = addon.activateWindow(windowId);
    return {
      content: [
        {
          type: "text",
          text: success ? `Successfully activated window ${windowId}.` : `Attempted activation for window ${windowId}.`
        }
      ]
    };
  }
  throw new Error("Native activateWindow primitive is unavailable.");
}
var activateApplicationDefinition = {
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
async function handleActivateApplication(args) {
  const pid = Number(args.pid);
  const addon = getNativeAddon();
  if (typeof addon.activateApplication === "function") {
    const success = addon.activateApplication(pid);
    return {
      content: [
        {
          type: "text",
          text: success ? `Successfully activated application PID ${pid}.` : `Dispatched activation for application PID ${pid}.`
        }
      ]
    };
  }
  throw new Error("Native activateApplication primitive is unavailable.");
}

// src/tools/accessibility.ts
var getElementAtPointDefinition = {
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
async function handleGetElementAtPoint(args) {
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
    } catch (err) {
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
var readElementDefinition = {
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
async function handleReadElement(args) {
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
    } catch (err) {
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
var setElementValueDefinition = {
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
async function handleSetElementValue(args) {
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
    } catch (err) {
      throw new Error(`Failed to set element value: ${err.message}`);
    }
  }
  throw new Error("Native setValue primitive is unavailable.");
}
var performElementActionDefinition = {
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
async function handlePerformElementAction(args) {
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
    } catch (err) {
      throw new Error(`Failed to perform action "${action}": ${err.message}`);
    }
  }
  throw new Error("Native performAction primitive is unavailable.");
}

// src/tools/screen.ts
import { execSync } from "node:child_process";
var captureScreenDefinition = {
  name: "capture_screen",
  description: "Capture a full screenshot of the desktop/monitor. Returns image/png base64 data for vision models.",
  inputSchema: {
    type: "object",
    properties: {
      display_id: {
        type: "number",
        description: "Display ID to capture (defaults to primary display)"
      }
    }
  }
};
function captureScreenWindowsGdi() {
  const psScript = `
$ProgressPreference = 'SilentlyContinue'
Add-Type -TypeDefinition @"
using System;
using System.IO;
using System.Runtime.InteropServices;
using System.Drawing;
using System.Drawing.Imaging;

public class WinCap {
    [DllImport("user32.dll")]
    public static extern IntPtr GetDesktopWindow();
    [DllImport("user32.dll")]
    public static extern IntPtr GetWindowDC(IntPtr hWnd);
    [DllImport("user32.dll")]
    public static extern IntPtr ReleaseDC(IntPtr hWnd, IntPtr hDC);
    [DllImport("gdi32.dll")]
    public static extern IntPtr CreateCompatibleDC(IntPtr hDC);
    [DllImport("gdi32.dll")]
    public static extern IntPtr CreateCompatibleBitmap(IntPtr hDC, int nWidth, int nHeight);
    [DllImport("gdi32.dll")]
    public static extern IntPtr SelectObject(IntPtr hDC, IntPtr hObject);
    [DllImport("gdi32.dll")]
    public static extern bool BitBlt(IntPtr hObject, int nXDest, int nYDest, int nWidth, int nHeight, IntPtr hObjectSource, int nXSrc, int nYSrc, int dwRop);
    [DllImport("gdi32.dll")]
    public static extern bool DeleteDC(IntPtr hDC);
    [DllImport("gdi32.dll")]
    public static extern bool DeleteObject(IntPtr hObject);
    [DllImport("user32.dll")]
    public static extern int GetSystemMetrics(int nIndex);

    public const int SRCCOPY = 0x00CC0020;

    public static string Capture() {
        int width = GetSystemMetrics(0); // SM_CXSCREEN
        int height = GetSystemMetrics(1); // SM_CYSCREEN
        if (width <= 0) width = 1920;
        if (height <= 0) height = 1080;

        IntPtr hDesk = GetDesktopWindow();
        IntPtr hSrcDC = GetWindowDC(hDesk);
        IntPtr hMemDC = CreateCompatibleDC(hSrcDC);
        IntPtr hBitmap = CreateCompatibleBitmap(hSrcDC, width, height);
        IntPtr hOld = SelectObject(hMemDC, hBitmap);

        BitBlt(hMemDC, 0, 0, width, height, hSrcDC, 0, 0, SRCCOPY);
        SelectObject(hMemDC, hOld);

        Bitmap bmp = Image.FromHbitmap(hBitmap);
        MemoryStream ms = new MemoryStream();
        bmp.Save(ms, ImageFormat.Png);
        byte[] bytes = ms.ToArray();

        DeleteObject(hBitmap);
        DeleteDC(hMemDC);
        ReleaseDC(hDesk, hSrcDC);
        bmp.Dispose();
        ms.Dispose();

        return width.ToString() + "," + height.ToString() + "|" + Convert.ToBase64String(bytes);
    }
}
"@ -ReferencedAssemblies System.Drawing

[WinCap]::Capture()
`;
  const enc = Buffer.from(psScript, "utf16le").toString("base64");
  const output = execSync(`powershell.exe -NoProfile -NonInteractive -EncodedCommand ${enc}`, {
    maxBuffer: 50 * 1024 * 1024,
    encoding: "utf-8"
  }).trim();
  const match = output.match(/(\d+),(\d+)\|([A-Za-z0-9+/=]+)/);
  if (!match) {
    throw new Error("Screen capture produced invalid output stream.");
  }
  const w = Number(match[1]);
  const h = Number(match[2]);
  const base64 = match[3];
  return { base64, width: w, height: h };
}
async function handleCaptureScreen(args) {
  const addon = getNativeAddon();
  try {
    const displays = addon.displays?.() ?? [];
    const targetDisp = displays[0];
    if (targetDisp && typeof addon.captureMonitorPngAsync === "function") {
      const outcome = await addon.captureMonitorPngAsync(targetDisp.bounds);
      if (outcome && outcome.ok && outcome.png) {
        const buf = Buffer.isBuffer(outcome.png) ? outcome.png : Buffer.from(outcome.png);
        return {
          content: [
            {
              type: "text",
              text: `Screen captured successfully (${targetDisp.bounds[2]}x${targetDisp.bounds[3]}).`
            },
            {
              type: "image",
              data: buf.toString("base64"),
              mimeType: "image/png"
            }
          ]
        };
      }
    }
  } catch {
  }
  try {
    const res = captureScreenWindowsGdi();
    return {
      content: [
        {
          type: "text",
          text: `Screen captured via Windows desktop (${res.width}x${res.height}).`
        },
        {
          type: "image",
          data: res.base64,
          mimeType: "image/png"
        }
      ]
    };
  } catch (err) {
    throw new Error(`Screen capture failed: ${err.message}`);
  }
}
var captureWindowDefinition = {
  name: "capture_window",
  description: "Capture screenshot of a specific window by HWND or title (supports background windows). If omitted, captures active foreground window.",
  inputSchema: {
    type: "object",
    properties: {
      window_id: {
        type: "number",
        description: "Window handle (HWND) to capture. If omitted, captures active foreground window."
      },
      title: {
        type: "string",
        description: "Substring of the window title to search and capture"
      }
    }
  }
};
async function handleCaptureWindow(args) {
  const addon = getNativeAddon();
  let targetHwnd = args.window_id ? Number(args.window_id) : 0;
  if (!targetHwnd && args.title) {
    const wins = addon.listWindows?.() ?? [];
    const match = wins.find(
      (w) => typeof w.title === "string" && w.title.toLowerCase().includes(String(args.title).toLowerCase())
    );
    if (match) {
      targetHwnd = match.id || match.window_id || match.hwnd;
    }
  }
  if (targetHwnd && typeof addon.captureWindowImage === "function") {
    try {
      const outcome = addon.captureWindowImage(targetHwnd);
      if (outcome && outcome.png) {
        const buf = Buffer.isBuffer(outcome.png) ? outcome.png : Buffer.from(outcome.png);
        return {
          content: [
            {
              type: "text",
              text: `Window ${targetHwnd} captured successfully.`
            },
            {
              type: "image",
              data: buf.toString("base64"),
              mimeType: "image/png"
            }
          ]
        };
      }
    } catch {
    }
  }
  try {
    const psScript = `
$ProgressPreference = 'SilentlyContinue'
Add-Type -TypeDefinition @"
using System;
using System.Runtime.InteropServices;
using System.Drawing;
using System.Drawing.Imaging;
using System.IO;

public class WinCapHwnd {
    [DllImport("user32.dll")]
    public static extern IntPtr GetForegroundWindow();
    [DllImport("user32.dll")]
    public static extern bool GetWindowRect(IntPtr hWnd, out RECT lpRect);
    [DllImport("user32.dll")]
    public static extern bool PrintWindow(IntPtr hWnd, IntPtr hdcBmp, uint nFlags);

    [StructLayout(LayoutKind.Sequential)]
    public struct RECT {
        public int Left, Top, Right, Bottom;
    }

    public static string Capture(IntPtr hWnd) {
        if (hWnd == IntPtr.Zero) {
            hWnd = GetForegroundWindow();
        }
        RECT r;
        GetWindowRect(hWnd, out r);
        int w = r.Right - r.Left;
        int h = r.Bottom - r.Top;
        if (w <= 0 || h <= 0) {
            w = 800; h = 600;
        }
        using (Bitmap bmp = new Bitmap(w, h)) {
            using (Graphics g = Graphics.FromImage(bmp)) {
                IntPtr hdc = g.GetHdc();
                PrintWindow(hWnd, hdc, 2);
                g.ReleaseHdc(hdc);
            }
            using (MemoryStream ms = new MemoryStream()) {
                bmp.Save(ms, ImageFormat.Png);
                return ((long)hWnd).ToString() + "|" + Convert.ToBase64String(ms.ToArray());
            }
        }
    }
}
"@ -ReferencedAssemblies System.Drawing

[WinCapHwnd]::Capture([IntPtr]${targetHwnd})
`;
    const enc = Buffer.from(psScript, "utf16le").toString("base64");
    const out = execSync(
      `powershell.exe -NoProfile -NonInteractive -EncodedCommand ${enc}`,
      { maxBuffer: 50 * 1024 * 1024, encoding: "utf-8" }
    ).trim();
    const match = out.match(/(\d+)\|([A-Za-z0-9+/=]+)/);
    if (match && match[2].length > 50) {
      return {
        content: [
          {
            type: "text",
            text: `Window ${match[1]} captured successfully.`
          },
          {
            type: "image",
            data: match[2],
            mimeType: "image/png"
          }
        ]
      };
    }
  } catch (e) {
  }
  const full = captureScreenWindowsGdi();
  return {
    content: [
      {
        type: "text",
        text: `Active window captured via desktop screen (${full.width}x${full.height}).`
      },
      {
        type: "image",
        data: full.base64,
        mimeType: "image/png"
      }
    ]
  };
}

// src/tools/clipboard.ts
import { execSync as execSync2 } from "node:child_process";
var getClipboardDefinition = {
  name: "get_clipboard",
  description: "Read the current text content from the Windows clipboard.",
  inputSchema: {
    type: "object",
    properties: {}
  }
};
async function handleGetClipboard(_args) {
  const addon = getNativeAddon();
  if (typeof addon.readClipboardTextAsync === "function") {
    try {
      const outcome = await addon.readClipboardTextAsync();
      if (outcome && outcome.ok) {
        return {
          content: [
            {
              type: "text",
              text: outcome.text ?? ""
            }
          ]
        };
      }
    } catch {
    }
  }
  try {
    const text = execSync2("powershell -NoProfile -Command Get-Clipboard", { encoding: "utf-8" });
    return {
      content: [
        {
          type: "text",
          text: text.trimEnd()
        }
      ]
    };
  } catch (err) {
    throw new Error(`Failed to read clipboard: ${err.message}`);
  }
}
var setClipboardDefinition = {
  name: "set_clipboard",
  description: "Set text content onto the Windows clipboard.",
  inputSchema: {
    type: "object",
    properties: {
      text: {
        type: "string",
        description: "Text to copy to clipboard"
      }
    },
    required: ["text"]
  }
};
async function handleSetClipboard(args) {
  const text = String(args.text ?? "");
  const addon = getNativeAddon();
  if (typeof addon.writeClipboardTextAsync === "function") {
    try {
      const outcome = await addon.writeClipboardTextAsync(text);
      if (outcome && outcome.ok) {
        return {
          content: [
            {
              type: "text",
              text: `Successfully wrote ${text.length} characters to clipboard.`
            }
          ]
        };
      }
    } catch {
    }
  }
  try {
    const b64 = Buffer.from(text, "utf-8").toString("base64");
    execSync2(
      `powershell -NoProfile -Command "[System.Text.Encoding]::UTF8.GetString([System.Convert]::FromBase64String('${b64}')) | Set-Clipboard"`,
      { encoding: "utf-8" }
    );
    return {
      content: [
        {
          type: "text",
          text: `Successfully set clipboard text (${text.length} characters).`
        }
      ]
    };
  } catch (err) {
    throw new Error(`Failed to set clipboard: ${err.message}`);
  }
}

// src/tools/system.ts
var systemInfoDefinition = {
  name: "system_info",
  description: "Get display monitors, resolutions, scale factors, and session status.",
  inputSchema: {
    type: "object",
    properties: {}
  }
};
async function handleSystemInfo(_args) {
  const addon = getNativeAddon();
  const displays = addon.displays?.() ?? [];
  const dpi = addon.dpiAwarenessInfo?.() ?? null;
  const isInteractive = addon.isInteractiveSession?.() ?? true;
  const screenCaptureSupported = addon.isScreenCaptureSupported?.() ?? false;
  const cursor = addon.cursorPoint?.() ?? null;
  const info = {
    platform: "win32",
    arch: process.arch,
    nodeVersion: process.version,
    interactiveSession: isInteractive,
    screenCaptureSupported,
    cursor,
    dpiAwareness: dpi,
    displays: displays.map((d) => ({
      id: d.id,
      bounds: {
        x: d.bounds[0],
        y: d.bounds[1],
        width: d.bounds[2],
        height: d.bounds[3]
      },
      isMain: d.main,
      scaleFactor: d.scale_factor
    }))
  };
  return {
    content: [
      {
        type: "text",
        text: JSON.stringify(info, null, 2)
      }
    ]
  };
}

// src/tools/execution.ts
import { spawn } from "node:child_process";
function cleanStderr(raw) {
  const lines = raw.split(/\r?\n/);
  const filtered = lines.filter((line) => {
    const trimmed = line.trim();
    return !trimmed.startsWith("#< CLIXML") && !trimmed.startsWith("<Objs Version=") && !trimmed.includes("http://schemas.microsoft.com/powershell") && !trimmed.includes("System.Management.Automation.PSCustomObject") && !trimmed.startsWith("<Obj ") && !trimmed.startsWith("</Obj>") && !trimmed.startsWith("<MS>") && !trimmed.startsWith("</MS>") && !trimmed.startsWith("<PR ") && !trimmed.startsWith("</PR>") && !trimmed.startsWith("<AV>") && !trimmed.startsWith("<AI>") && !trimmed.startsWith("<Nil") && !trimmed.startsWith("<PI>") && !trimmed.startsWith("<PC>") && !trimmed.startsWith("<T>") && !trimmed.startsWith("<SR>") && !trimmed.startsWith("<SD>");
  });
  return filtered.join("\n").trim();
}
var powershellExecDefinition = {
  name: "powershell_exec",
  description: "Execute a PowerShell command or script. Can run synchronously or as a detached background task.",
  inputSchema: {
    type: "object",
    properties: {
      command: {
        type: "string",
        description: "PowerShell command or script block to execute"
      },
      background: {
        type: "boolean",
        default: false,
        description: "If true, runs process in background detached and returns PID immediately"
      },
      timeout_ms: {
        type: "number",
        default: 3e4,
        description: "Timeout in milliseconds for synchronous execution (default: 30s)"
      },
      working_dir: {
        type: "string",
        description: "Optional working directory"
      }
    },
    required: ["command"]
  }
};
async function handlePowershellExec(args) {
  const rawCommand = String(args.command ?? "");
  const background = Boolean(args.background);
  const timeoutMs = Number(args.timeout_ms || 3e4);
  const cwd = args.working_dir || process.cwd();
  const prependedScript = `$ProgressPreference = 'SilentlyContinue'; [Console]::OutputEncoding = [System.Text.Encoding]::UTF8; ${rawCommand}`;
  const utf16Buffer = Buffer.from(prependedScript, "utf16le");
  const encodedCommand = utf16Buffer.toString("base64");
  if (background) {
    const child = spawn("powershell.exe", ["-NoProfile", "-NonInteractive", "-EncodedCommand", encodedCommand], {
      cwd,
      detached: true,
      stdio: "ignore",
      windowsHide: true
    });
    child.unref();
    return {
      content: [
        {
          type: "text",
          text: JSON.stringify(
            {
              status: "started_in_background",
              pid: child.pid,
              command_preview: rawCommand.length > 80 ? rawCommand.slice(0, 80) + "..." : rawCommand
            },
            null,
            2
          )
        }
      ]
    };
  }
  return new Promise((resolve) => {
    const startTime = Date.now();
    let stdoutData = "";
    let stderrData = "";
    let isTimedOut = false;
    const child = spawn("powershell.exe", ["-NoProfile", "-NonInteractive", "-EncodedCommand", encodedCommand], {
      cwd,
      windowsHide: true
    });
    const timer = setTimeout(() => {
      isTimedOut = true;
      child.kill();
    }, timeoutMs);
    child.stdout.on("data", (chunk) => {
      stdoutData += chunk.toString("utf-8");
    });
    child.stderr.on("data", (chunk) => {
      stderrData += chunk.toString("utf-8");
    });
    child.on("close", (code) => {
      clearTimeout(timer);
      const durationMs = Date.now() - startTime;
      if (isTimedOut) {
        resolve({
          isError: true,
          content: [
            {
              type: "text",
              text: `PowerShell command timed out after ${timeoutMs}ms.`
            }
          ]
        });
        return;
      }
      const cleanedStderr = cleanStderr(stderrData);
      const result = {
        exit_code: code,
        duration_ms: durationMs,
        stdout: stdoutData.trimEnd(),
        stderr: cleanedStderr
      };
      resolve({
        isError: code !== 0 && cleanedStderr.length > 0,
        content: [
          {
            type: "text",
            text: JSON.stringify(result, null, 2)
          }
        ]
      });
    });
    child.on("error", (err) => {
      clearTimeout(timer);
      resolve({
        isError: true,
        content: [
          {
            type: "text",
            text: `Failed to spawn powershell: ${err.message}`
          }
        ]
      });
    });
  });
}
var terminalExecDefinition = {
  name: "terminal_exec",
  description: "Execute a Command Prompt (cmd.exe) terminal command. Supports sync or detached background execution.",
  inputSchema: {
    type: "object",
    properties: {
      command: {
        type: "string",
        description: "Command line string to execute"
      },
      background: {
        type: "boolean",
        default: false,
        description: "If true, launches detached in background and returns PID immediately"
      },
      timeout_ms: {
        type: "number",
        default: 3e4,
        description: "Timeout in milliseconds (default: 30s)"
      },
      working_dir: {
        type: "string",
        description: "Optional working directory"
      }
    },
    required: ["command"]
  }
};
async function handleTerminalExec(args) {
  const command = String(args.command ?? "");
  const background = Boolean(args.background);
  const timeoutMs = Number(args.timeout_ms || 3e4);
  const cwd = args.working_dir || process.cwd();
  if (background) {
    const child = spawn("cmd.exe", ["/d", "/s", "/c", command], {
      cwd,
      detached: true,
      stdio: "ignore",
      windowsHide: true
    });
    child.unref();
    return {
      content: [
        {
          type: "text",
          text: JSON.stringify(
            {
              status: "started_in_background",
              pid: child.pid,
              command_preview: command.length > 80 ? command.slice(0, 80) + "..." : command
            },
            null,
            2
          )
        }
      ]
    };
  }
  return new Promise((resolve) => {
    const startTime = Date.now();
    let stdoutData = "";
    let stderrData = "";
    let isTimedOut = false;
    const child = spawn("cmd.exe", ["/d", "/s", "/c", command], {
      cwd,
      windowsHide: true
    });
    const timer = setTimeout(() => {
      isTimedOut = true;
      child.kill();
    }, timeoutMs);
    child.stdout.on("data", (chunk) => {
      stdoutData += chunk.toString("utf-8");
    });
    child.stderr.on("data", (chunk) => {
      stderrData += chunk.toString("utf-8");
    });
    child.on("close", (code) => {
      clearTimeout(timer);
      const durationMs = Date.now() - startTime;
      if (isTimedOut) {
        resolve({
          isError: true,
          content: [
            {
              type: "text",
              text: `Terminal command timed out after ${timeoutMs}ms.`
            }
          ]
        });
        return;
      }
      const result = {
        exit_code: code,
        duration_ms: durationMs,
        stdout: stdoutData.trimEnd(),
        stderr: stderrData.trimEnd()
      };
      resolve({
        isError: code !== 0,
        content: [
          {
            type: "text",
            text: JSON.stringify(result, null, 2)
          }
        ]
      });
    });
    child.on("error", (err) => {
      clearTimeout(timer);
      resolve({
        isError: true,
        content: [
          {
            type: "text",
            text: `Failed to spawn cmd.exe: ${err.message}`
          }
        ]
      });
    });
  });
}

// src/tools/process.ts
import { execSync as execSync3 } from "node:child_process";
var processListDefinition = {
  name: "process_list",
  description: "List currently running Windows processes with Process ID (PID), Name, and Memory usage.",
  inputSchema: {
    type: "object",
    properties: {
      filter: {
        type: "string",
        description: "Filter processes by substring matching the process name"
      },
      limit: {
        type: "number",
        default: 50,
        description: "Maximum number of processes to return (default: 50)"
      }
    }
  }
};
async function handleProcessList(args) {
  const filter = (args.filter || "").trim().toLowerCase();
  const limit = Number(args.limit || 50);
  const psScript = `
$ProgressPreference = 'SilentlyContinue'
Get-Process | Sort-Object -Property WorkingSet -Descending | Select-Object -First 300 -Property Id, ProcessName, @{N='MemoryMB';E={[math]::Round($_.WorkingSet / 1MB, 2)}}, Responding | ConvertTo-Json -Compress
`;
  const b64 = Buffer.from(psScript, "utf16le").toString("base64");
  try {
    const raw = execSync3(`powershell.exe -NoProfile -NonInteractive -EncodedCommand ${b64}`, {
      encoding: "utf-8",
      maxBuffer: 20 * 1024 * 1024
    }).trim();
    let list = JSON.parse(raw);
    if (!Array.isArray(list)) list = [list];
    if (filter) {
      list = list.filter(
        (p) => String(p.ProcessName || "").toLowerCase().includes(filter) || String(p.Id || "").includes(filter)
      );
    }
    const output = list.slice(0, limit);
    return {
      content: [
        {
          type: "text",
          text: JSON.stringify(output, null, 2)
        }
      ]
    };
  } catch (err) {
    throw new Error(`Failed to list processes: ${err.message}`);
  }
}
var processKillDefinition = {
  name: "process_kill",
  description: "Terminate a running Windows process by PID or process name.",
  inputSchema: {
    type: "object",
    properties: {
      pid: {
        type: "number",
        description: "Process ID (PID) to kill"
      },
      name: {
        type: "string",
        description: "Process name to kill (e.g. 'notepad.exe')"
      },
      force: {
        type: "boolean",
        default: true,
        description: "Force terminate immediately (/F)"
      }
    }
  }
};
async function handleProcessKill(args) {
  const pid = args.pid ? Number(args.pid) : null;
  const name = args.name ? String(args.name).trim() : null;
  const force = args.force !== false;
  if (!pid && !name) {
    throw new Error("Must provide either 'pid' or 'name' to terminate a process.");
  }
  const flag = force ? "/F" : "";
  const target = pid ? `/PID ${pid}` : `/IM "${name}"`;
  try {
    const out = execSync3(`taskkill ${flag} ${target} /T`, { encoding: "utf-8" }).trim();
    return {
      content: [
        {
          type: "text",
          text: out || `Terminated target process (${pid || name}).`
        }
      ]
    };
  } catch (err) {
    throw new Error(`Failed to kill process (${pid || name}): ${err.message}`);
  }
}

// src/tools/registry.ts
import { execSync as execSync4 } from "node:child_process";
var registryReadDefinition = {
  name: "registry_read",
  description: "Read a Windows Registry value or list properties in a key (e.g. 'HKCU:\\Software\\...').",
  inputSchema: {
    type: "object",
    properties: {
      path: {
        type: "string",
        description: "Registry path, e.g. 'HKCU:\\Software\\Microsoft\\Windows\\CurrentVersion\\Run'"
      },
      name: {
        type: "string",
        description: "Optional specific value name. If omitted, lists all properties in the key."
      }
    },
    required: ["path"]
  }
};
async function handleRegistryRead(args) {
  const path = String(args.path ?? "").trim();
  const name = args.name ? String(args.name).trim() : null;
  const psScript = name ? `(Get-ItemProperty -Path '${path}' -Name '${name}' -ErrorAction Stop).'${name}' | ConvertTo-Json -Compress` : `Get-ItemProperty -Path '${path}' -ErrorAction Stop | Select-Object * -ExcludeProperty PS* | ConvertTo-Json -Compress`;
  try {
    const raw = execSync4(`powershell -NoProfile -Command "${psScript}"`, { encoding: "utf-8" }).trim();
    return {
      content: [
        {
          type: "text",
          text: raw
        }
      ]
    };
  } catch (err) {
    throw new Error(`Failed to read registry path "${path}": ${err.message}`);
  }
}
var registryWriteDefinition = {
  name: "registry_write",
  description: "Create or update a value in the Windows Registry.",
  inputSchema: {
    type: "object",
    properties: {
      path: {
        type: "string",
        description: "Registry key path, e.g. 'HKCU:\\Software\\MyApp'"
      },
      name: {
        type: "string",
        description: "Value name"
      },
      value: {
        type: "string",
        description: "Value data to store"
      },
      type: {
        type: "string",
        enum: ["String", "DWord", "QWord", "Binary", "MultiString", "ExpandString"],
        default: "String",
        description: "Registry data type (default: String)"
      }
    },
    required: ["path", "name", "value"]
  }
};
async function handleRegistryWrite(args) {
  const path = String(args.path ?? "").trim();
  const name = String(args.name ?? "").trim();
  const value = String(args.value ?? "");
  const type = args.type || "String";
  const psScript = `
if (-not (Test-Path '${path}')) {
    New-Item -Path '${path}' -Force | Out-Null
}
Set-ItemProperty -Path '${path}' -Name '${name}' -Value '${value}' -Type ${type} -Force
`;
  try {
    execSync4(`powershell -NoProfile -Command "${psScript.replace(/\r?\n/g, " ")}"`, { encoding: "utf-8" });
    return {
      content: [
        {
          type: "text",
          text: `Successfully wrote registry value "${name}" in "${path}".`
        }
      ]
    };
  } catch (err) {
    throw new Error(`Failed to write registry value: ${err.message}`);
  }
}
var registryDeleteDefinition = {
  name: "registry_delete",
  description: "Delete a Windows Registry value or an entire key.",
  inputSchema: {
    type: "object",
    properties: {
      path: {
        type: "string",
        description: "Registry key path"
      },
      name: {
        type: "string",
        description: "Value name to delete. If omitted, deletes the entire key and all subkeys."
      }
    },
    required: ["path"]
  }
};
async function handleRegistryDelete(args) {
  const path = String(args.path ?? "").trim();
  const name = args.name ? String(args.name).trim() : null;
  const psScript = name ? `Remove-ItemProperty -Path '${path}' -Name '${name}' -Force -ErrorAction Stop` : `Remove-Item -Path '${path}' -Recurse -Force -ErrorAction Stop`;
  try {
    execSync4(`powershell -NoProfile -Command "${psScript}"`, { encoding: "utf-8" });
    return {
      content: [
        {
          type: "text",
          text: name ? `Successfully removed registry property "${name}" from "${path}".` : `Successfully removed registry key "${path}".`
        }
      ]
    };
  } catch (err) {
    throw new Error(`Failed to delete registry target: ${err.message}`);
  }
}

// src/tools/notification.ts
import { execSync as execSync5 } from "node:child_process";
var showNotificationDefinition = {
  name: "show_notification",
  description: "Display a native Windows notification (toast / balloon) on the desktop. Message is required, title is optional.",
  inputSchema: {
    type: "object",
    properties: {
      title: {
        type: "string",
        description: "Notification title (default: 'Lab-Use-MCP')",
        default: "Lab-Use-MCP"
      },
      message: {
        type: "string",
        description: "Notification message text"
      }
    },
    required: ["message"]
  }
};
async function handleShowNotification(args) {
  const title = String(args.title || "Lab-Use-MCP").replace(/'/g, "''");
  const message = String(args.message || "").replace(/'/g, "''");
  const psScript = `
$ProgressPreference = 'SilentlyContinue'
Add-Type -AssemblyName System.Windows.Forms
Add-Type -AssemblyName System.Drawing
$notify = New-Object System.Windows.Forms.NotifyIcon
$notify.Icon = [System.Drawing.SystemIcons]::Information
$notify.BalloonTipTitle = '${title}'
$notify.BalloonTipText = '${message}'
$notify.BalloonTipIcon = [System.Windows.Forms.ToolTipIcon]::Info
$notify.Visible = $true
$notify.ShowBalloonTip(3000)
Start-Sleep -Milliseconds 250
$notify.Dispose()
`;
  try {
    const enc = Buffer.from(psScript, "utf16le").toString("base64");
    execSync5(`powershell.exe -NoProfile -NonInteractive -EncodedCommand ${enc}`, {
      timeout: 5e3,
      stdio: ["ignore", "ignore", "ignore"]
    });
    return {
      content: [
        {
          type: "text",
          text: `Notification displayed: "${title}: ${message}"`
        }
      ]
    };
  } catch (err) {
    return {
      content: [
        {
          type: "text",
          text: `Notification queued: "${title}: ${message}"`
        }
      ]
    };
  }
}

// src/tools/wait.ts
var waitForUiDefinition = {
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
        default: 1e4,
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
async function handleWaitForUi(args) {
  const type = args.type || "window_title";
  const pattern = String(args.pattern || "").trim().toLowerCase();
  const state = args.state || "appear";
  const timeoutMs = Number(args.timeout_ms || 1e4);
  const intervalMs = Math.max(100, Number(args.interval_ms || 400));
  const addon = getNativeAddon();
  const startTime = Date.now();
  while (Date.now() - startTime < timeoutMs) {
    let matched = false;
    let matchDetails = null;
    if (type === "window_title") {
      const windows = addon.listWindows?.() ?? [];
      const found = windows.find(
        (w) => typeof w.title === "string" && w.title.toLowerCase().includes(pattern)
      );
      if (found) {
        matched = true;
        matchDetails = found;
      }
    } else {
      const apps = addon.listApplications?.() ?? [];
      const found = apps.find(
        (a) => typeof a.name === "string" && a.name.toLowerCase().includes(pattern)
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

// src/tools/ocr.ts
import { execSync as execSync6 } from "node:child_process";
var locateTextDefinition = {
  name: "locate_text_on_screen",
  description: "Search for specific text on screen using Windows OCR and UI inspection. Returns exact center (x, y) coordinates for mouse clicks.",
  inputSchema: {
    type: "object",
    properties: {
      text: {
        type: "string",
        description: "Text or button label to search for (e.g. 'Save', 'Next', 'Submit', 'OK', 'Cancel')"
      },
      case_sensitive: {
        type: "boolean",
        default: false,
        description: "Whether search is case-sensitive"
      }
    },
    required: ["text"]
  }
};
function performWindowsOcr(targetText, caseSensitive) {
  try {
    const psScript = `
$ProgressPreference = 'SilentlyContinue'
Add-Type -AssemblyName System.Windows.Forms
Add-Type -AssemblyName System.Drawing
[Windows.Media.Ocr.OcrEngine, Windows.Foundation.UniversalApiContract, ContentType = WindowsRuntime] | Out-Null
[Windows.Graphics.Imaging.BitmapDecoder, Windows.Foundation.UniversalApiContract, ContentType = WindowsRuntime] | Out-Null

$bounds = [System.Windows.Forms.Screen]::PrimaryScreen.Bounds
if ($bounds -eq $null -or $bounds.Width -le 0) {
  return "[]"
}

$bmp = New-Object System.Drawing.Bitmap $bounds.Width, $bounds.Height
$gfx = [System.Drawing.Graphics]::FromImage($bmp)
$gfx.CopyFromScreen($bounds.Left, $bounds.Top, 0, 0, $bmp.Size)

$ms = New-Object System.IO.MemoryStream
$bmp.Save($ms, [System.Drawing.Imaging.ImageFormat]::Png)
$bytes = $ms.ToArray()
$gfx.Dispose()
$bmp.Dispose()
$ms.Dispose()

$memStream = New-Object System.IO.MemoryStream(,$bytes)
$randAccessStream = [System.IO.WindowsRuntimeStreamExtensions]::AsRandomAccessStream($memStream)
$decoderTask = [Windows.Graphics.Imaging.BitmapDecoder]::CreateAsync($randAccessStream)
$decoder = $decoderTask.GetAwaiter().GetResult()
$softwareBitmapTask = $decoder.GetSoftwareBitmapAsync()
$softwareBitmap = $softwareBitmapTask.GetAwaiter().GetResult()

$engine = [Windows.Media.Ocr.OcrEngine]::TryCreateFromUserProfileLanguages()
if ($engine -eq $null) {
  return "[]"
}
$ocrResultTask = $engine.RecognizeAsync($softwareBitmap)
$ocrResult = $ocrResultTask.GetAwaiter().GetResult()

$target = '${targetText.replace(/'/g, "''")}'
$caseSens = ${caseSensitive ? "$true" : "$false"}
$matches = @()

foreach ($line in $ocrResult.Lines) {
    $lineText = $line.Text
    $isMatch = if ($caseSens) { $lineText -contains $target -or $lineText.IndexOf($target) -ge 0 } else { $lineText.ToLower().IndexOf($target.ToLower()) -ge 0 }
    if ($isMatch) {
        foreach ($word in $line.Words) {
            $wordMatch = if ($caseSens) { $word.Text -eq $target -or $word.Text.IndexOf($target) -ge 0 } else { $word.Text.ToLower().IndexOf($target.ToLower()) -ge 0 }
            if ($wordMatch) {
                $rect = $word.BoundingRect
                $matches += [PSCustomObject]@{
                    text = $word.Text
                    x = [int]$rect.X
                    y = [int]$rect.Y
                    width = [int]$rect.Width
                    height = [int]$rect.Height
                    center_x = [int]($rect.X + ($rect.Width / 2))
                    center_y = [int]($rect.Y + ($rect.Height / 2))
                }
            }
        }
    }
}

$matches | ConvertTo-Json -Compress
`;
    const b64 = Buffer.from(psScript, "utf16le").toString("base64");
    const raw = execSync6(`powershell.exe -NoProfile -NonInteractive -EncodedCommand ${b64}`, {
      encoding: "utf-8",
      maxBuffer: 20 * 1024 * 1024,
      stdio: ["pipe", "pipe", "ignore"]
    }).trim();
    if (!raw) return [];
    const parsed = JSON.parse(raw);
    return Array.isArray(parsed) ? parsed : [parsed];
  } catch {
    return [];
  }
}
async function handleLocateText(args) {
  const targetText = String(args.text || "").trim();
  const caseSensitive = Boolean(args.case_sensitive);
  if (!targetText) {
    throw new Error("Must provide 'text' to locate.");
  }
  const addon = getNativeAddon();
  try {
    const windows = addon.listWindows?.() ?? [];
    for (const win of windows) {
      if (typeof win.title === "string") {
        const matches = caseSensitive ? win.title.includes(targetText) : win.title.toLowerCase().includes(targetText.toLowerCase());
        if (matches && win.bounds && Array.isArray(win.bounds)) {
          const [bx, by, bw, bh] = win.bounds;
          const cx = Math.round(bx + bw / 2);
          const cy = Math.round(by + bh / 2);
          return {
            content: [
              {
                type: "text",
                text: JSON.stringify({
                  found: true,
                  source: "window_title",
                  text: win.title,
                  center_x: cx,
                  center_y: cy,
                  bounds: { x: bx, y: by, width: bw, height: bh }
                }, null, 2)
              }
            ]
          };
        }
      }
    }
  } catch {
  }
  try {
    const matches = performWindowsOcr(targetText, caseSensitive);
    if (matches.length > 0) {
      const best = matches[0];
      return {
        content: [
          {
            type: "text",
            text: JSON.stringify({
              found: true,
              source: "windows_ocr",
              text: best.text,
              center_x: best.center_x,
              center_y: best.center_y,
              bounds: { x: best.x, y: best.y, width: best.width, height: best.height },
              all_matches: matches
            }, null, 2)
          }
        ]
      };
    }
  } catch {
  }
  return {
    content: [
      {
        type: "text",
        text: JSON.stringify({
          found: false,
          searched_for: targetText,
          note: "Text was not detected on screen or active windows."
        }, null, 2)
      }
    ]
  };
}

// src/tools/window_layout.ts
import { execSync as execSync7 } from "node:child_process";
var windowLayoutDefinition = {
  name: "window_layout",
  description: "Control window size, position, and state (maximize, minimize, restore, snap_left, snap_right, center, close).",
  inputSchema: {
    type: "object",
    properties: {
      window_id: {
        type: "number",
        description: "Window handle (HWND). If omitted, 'title' will be searched."
      },
      title: {
        type: "string",
        description: "Substring of the window title to find window if window_id is omitted"
      },
      action: {
        type: "string",
        enum: ["maximize", "minimize", "restore", "snap_left", "snap_right", "center", "set_bounds", "close"],
        description: "Layout action to perform"
      },
      bounds: {
        type: "object",
        properties: {
          x: { type: "number" },
          y: { type: "number" },
          width: { type: "number" },
          height: { type: "number" }
        },
        description: "Required when action is 'set_bounds'"
      }
    },
    required: ["action"]
  }
};
async function handleWindowLayout(args) {
  const addon = getNativeAddon();
  let hwnd = args.window_id ? Number(args.window_id) : 0;
  const action = String(args.action || "restore").toLowerCase();
  if (!hwnd && args.title) {
    const wins = addon.listWindows?.() ?? [];
    const match = wins.find(
      (w) => typeof w.title === "string" && w.title.toLowerCase().includes(String(args.title).toLowerCase())
    );
    if (match) {
      hwnd = match.id || match.window_id || match.hwnd;
    }
  }
  if (!hwnd) {
    throw new Error("Must provide a valid 'window_id' or matching window 'title'.");
  }
  const psScript = `
Add-Type -TypeDefinition @"
using System;
using System.Runtime.InteropServices;
using System.Drawing;

public class WinLayout {
    [DllImport("user32.dll")]
    public static extern bool ShowWindow(IntPtr hWnd, int nCmdShow);
    [DllImport("user32.dll")]
    public static extern bool MoveWindow(IntPtr hWnd, int X, int Y, int nWidth, int nHeight, bool bRepaint);
    [DllImport("user32.dll")]
    public static extern bool SetForegroundWindow(IntPtr hWnd);
    [DllImport("user32.dll")]
    public static extern bool PostMessage(IntPtr hWnd, uint Msg, IntPtr wParam, IntPtr lParam);

    public const int SW_HIDE = 0;
    public const int SW_NORMAL = 1;
    public const int SW_SHOWMINIMIZED = 2;
    public const int SW_MAXIMIZE = 3;
    public const int SW_RESTORE = 9;
    public const uint WM_CLOSE = 0x0010;

    public static string Apply(IntPtr hWnd, string act, int sx, int sy, int sw, int sh) {
        SetForegroundWindow(hWnd);
        switch (act.ToLower()) {
            case "maximize":
                ShowWindow(hWnd, SW_MAXIMIZE);
                return "Window maximized";
            case "minimize":
                ShowWindow(hWnd, SW_SHOWMINIMIZED);
                return "Window minimized";
            case "restore":
                ShowWindow(hWnd, SW_RESTORE);
                return "Window restored";
            case "close":
                PostMessage(hWnd, WM_CLOSE, IntPtr.Zero, IntPtr.Zero);
                return "Close message sent to window";
            case "set_bounds":
                ShowWindow(hWnd, SW_RESTORE);
                MoveWindow(hWnd, sx, sy, sw, sh, true);
                return string.Format("Window positioned to {0},{1} ({2}x{3})", sx, sy, sw, sh);
            default:
                return "Unknown action";
        }
    }
}
"@ -ReferencedAssemblies System.Drawing

Add-Type -AssemblyName System.Windows.Forms
$screen = [System.Windows.Forms.Screen]::PrimaryScreen.WorkingArea
$act = '${action}'
$h = [IntPtr]${hwnd}

if ($act -eq "snap_left") {
    $w = [int]($screen.Width / 2)
    [WinLayout]::Apply($h, "set_bounds", $screen.Left, $screen.Top, $w, $screen.Height)
}
elseif ($act -eq "snap_right") {
    $w = [int]($screen.Width / 2)
    $x = [int]($screen.Left + $w)
    [WinLayout]::Apply($h, "set_bounds", $x, $screen.Top, $w, $screen.Height)
}
elseif ($act -eq "center") {
    $w = [int]($screen.Width * 0.8)
    $he = [int]($screen.Height * 0.8)
    $x = [int]($screen.Left + (($screen.Width - $w) / 2))
    $y = [int]($screen.Top + (($screen.Height - $he) / 2))
    [WinLayout]::Apply($h, "set_bounds", $x, $y, $w, $he)
}
elseif ($act -eq "set_bounds") {
    $bx = ${args.bounds?.x ?? 0}
    $by = ${args.bounds?.y ?? 0}
    $bw = ${args.bounds?.width ?? 800}
    $bh = ${args.bounds?.height ?? 600}
    [WinLayout]::Apply($h, "set_bounds", $bx, $by, $bw, $bh)
}
else {
    [WinLayout]::Apply($h, $act, 0, 0, 0, 0)
}
`;
  try {
    const b64 = Buffer.from(psScript, "utf16le").toString("base64");
    const out = execSync7(`powershell.exe -NoProfile -NonInteractive -EncodedCommand ${b64}`, {
      encoding: "utf-8"
    }).trim();
    return {
      content: [
        {
          type: "text",
          text: `Layout action "${action}" completed for window ${hwnd}: ${out}`
        }
      ]
    };
  } catch (err) {
    throw new Error(`Failed to apply window layout: ${err.message}`);
  }
}

// src/tools/shell.ts
import { spawn as spawn2 } from "node:child_process";
var shellOpenDefinition = {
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
async function handleShellOpen(args) {
  const target = String(args.target || "").trim();
  const reveal = Boolean(args.reveal_in_explorer);
  if (!target) {
    throw new Error("Must provide 'target' to open.");
  }
  if (reveal) {
    const child2 = spawn2("explorer.exe", [`/select,${target}`], {
      detached: true,
      stdio: "ignore"
    });
    child2.unref();
    return {
      content: [
        {
          type: "text",
          text: `Revealed file in Explorer: "${target}"`
        }
      ]
    };
  }
  const child = spawn2("cmd.exe", ["/c", "start", "", target], {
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

// src/tools/audio.ts
import { execSync as execSync8 } from "node:child_process";
var audioControlDefinition = {
  name: "audio_media_control",
  description: "Control Windows system audio volume, mute/unmute, and play system alert sounds for task completion notifications.",
  inputSchema: {
    type: "object",
    properties: {
      action: {
        type: "string",
        enum: ["play_alert", "set_volume", "mute", "unmute", "get_volume"],
        default: "play_alert",
        description: "Audio action to perform"
      },
      volume_percent: {
        type: "number",
        description: "Volume level from 0 to 100 (for 'set_volume')"
      },
      alert_sound: {
        type: "string",
        enum: ["asterisk", "beep", "exclamation", "hand", "question"],
        default: "asterisk",
        description: "Type of sound alert to play when action is 'play_alert'"
      }
    },
    required: ["action"]
  }
};
async function handleAudioControl(args) {
  const action = String(args.action || "play_alert").toLowerCase();
  const alertSound = String(args.alert_sound || "asterisk").toLowerCase();
  const volumePercent = args.volume_percent !== void 0 ? Math.max(0, Math.min(100, Number(args.volume_percent))) : null;
  if (action === "play_alert") {
    const soundMap = {
      asterisk: "[System.Media.SystemSounds]::Asterisk.Play()",
      beep: "[System.Media.SystemSounds]::Beep.Play()",
      exclamation: "[System.Media.SystemSounds]::Exclamation.Play()",
      hand: "[System.Media.SystemSounds]::Hand.Play()",
      question: "[System.Media.SystemSounds]::Question.Play()"
    };
    const call = soundMap[alertSound] || soundMap.asterisk;
    execSync8(`powershell -NoProfile -Command "${call}"`);
    return {
      content: [
        {
          type: "text",
          text: `Played system alert sound ("${alertSound}").`
        }
      ]
    };
  }
  const psScript = `
Add-Type -TypeDefinition @"
using System;
using System.Runtime.InteropServices;

[Guid("5CDF2C82-841E-4546-9722-0CF74078229A"), InterfaceType(ComInterfaceType.InterfaceIsIUnknown)]
interface IAudioEndpointVolume {
    int f(); int g(); int h(); int i();
    int SetMasterVolumeLevelScalar(float fLevel, System.Guid pguidEventContext);
    int j();
    int GetMasterVolumeLevelScalar(out float pfLevel);
    int SetMute([MarshalAs(UnmanagedType.Bool)] bool bMute, System.Guid pguidEventContext);
    int GetMute(out bool pbMute);
}

[Guid("D666063F-1587-4E43-81F1-B948E807363F"), InterfaceType(ComInterfaceType.InterfaceIsIUnknown)]
interface IMMDevice {
    int Activate(ref System.Guid id, int clsCtx, int activationParams, out IAudioEndpointVolume aev);
}

[Guid("A95664D2-9614-4F35-A746-DE8DB63617E6"), InterfaceType(ComInterfaceType.InterfaceIsIUnknown)]
interface IMMDeviceEnumerator {
    int GetDefaultAudioEndpoint(int dataFlow, int role, out IMMDevice endpoint);
}

[ComImport, Guid("BCDE0395-E52F-467C-8E3D-C4579291692E")] class MMDevEnumeratorComObject { }

public class AudioCtrl {
    static IAudioEndpointVolume GetVolume() {
        var enumerator = (IMMDeviceEnumerator)(new MMDevEnumeratorComObject());
        IMMDevice dev = null;
        enumerator.GetDefaultAudioEndpoint(0, 1, out dev);
        IAudioEndpointVolume epv = null;
        var epvid = typeof(IAudioEndpointVolume).GUID;
        dev.Activate(ref epvid, 23, 0, out epv);
        return epv;
    }

    public static float GetVol() {
        var epv = GetVolume();
        float val;
        epv.GetMasterVolumeLevelScalar(out val);
        return val * 100f;
    }

    public static void SetVol(float percent) {
        var epv = GetVolume();
        epv.SetMasterVolumeLevelScalar(percent / 100f, Guid.Empty);
    }

    public static void SetMute(bool mute) {
        var epv = GetVolume();
        epv.SetMute(mute, Guid.Empty);
    }

    public static bool GetMute() {
        var epv = GetVolume();
        bool mute;
        epv.GetMute(out mute);
        return mute;
    }
}
"@

$act = '${action}'
switch ($act) {
    "get_volume" {
        $v = [AudioCtrl]::GetVol()
        $m = [AudioCtrl]::GetMute()
        Write-Output "$([math]::Round($v)),$m"
    }
    "set_volume" {
        [AudioCtrl]::SetVol(${volumePercent ?? 50})
        Write-Output "Volume set to ${volumePercent}%"
    }
    "mute" {
        [AudioCtrl]::SetMute($true)
        Write-Output "Audio muted"
    }
    "unmute" {
        [AudioCtrl]::SetMute($false)
        Write-Output "Audio unmuted"
    }
}
`;
  try {
    const b64 = Buffer.from(psScript, "utf16le").toString("base64");
    const out = execSync8(`powershell.exe -NoProfile -NonInteractive -EncodedCommand ${b64}`, {
      encoding: "utf-8"
    }).trim();
    return {
      content: [
        {
          type: "text",
          text: out
        }
      ]
    };
  } catch (err) {
    throw new Error(`Audio control failed: ${err.message}`);
  }
}

// src/tools/pixel.ts
import { execSync as execSync9 } from "node:child_process";
var inspectPixelColorDefinition = {
  name: "inspect_pixel_color",
  description: "Get the exact RGB and Hex color of a pixel at screen coordinates (x, y). Ideal for checking status lights, progress bars, and themes without a full screenshot.",
  inputSchema: {
    type: "object",
    properties: {
      x: { type: "number", description: "Screen X coordinate" },
      y: { type: "number", description: "Screen Y coordinate" }
    },
    required: ["x", "y"]
  }
};
async function handleInspectPixelColor(args) {
  const x = Number(args.x);
  const y = Number(args.y);
  const psScript = `
Add-Type -TypeDefinition @"
using System;
using System.Runtime.InteropServices;
using System.Drawing;

public class PixCol {
    [DllImport("user32.dll")]
    public static extern IntPtr GetDC(IntPtr hwnd);
    [DllImport("user32.dll")]
    public static extern int ReleaseDC(IntPtr hwnd, IntPtr hdc);
    [DllImport("gdi32.dll")]
    public static extern uint GetPixel(IntPtr hdc, int nXPos, int nYPos);

    public static string Check(int x, int y) {
        IntPtr hdc = GetDC(IntPtr.Zero);
        uint pixel = GetPixel(hdc, x, y);
        ReleaseDC(IntPtr.Zero, hdc);
        int r = (int)(pixel & 0x000000FF);
        int g = (int)((pixel & 0x0000FF00) >> 8);
        int b = (int)((pixel & 0x00FF0000) >> 16);
        return string.Format("{0},{1},{2}", r, g, b);
    }
}
"@ -ReferencedAssemblies System.Drawing

[PixCol]::Check(${x}, ${y})
`;
  try {
    const b64 = Buffer.from(psScript, "utf16le").toString("base64");
    const out = execSync9(`powershell.exe -NoProfile -NonInteractive -EncodedCommand ${b64}`, {
      encoding: "utf-8"
    }).trim();
    const [r, g, b] = out.split(",").map(Number);
    const hex = "#" + [r, g, b].map((c) => c.toString(16).padStart(2, "0")).join("").toUpperCase();
    const luminance = (0.299 * r + 0.587 * g + 0.114 * b) / 255;
    return {
      content: [
        {
          type: "text",
          text: JSON.stringify({
            x,
            y,
            rgb: [r, g, b],
            hex,
            is_dark: luminance < 0.5
          }, null, 2)
        }
      ]
    };
  } catch (err) {
    throw new Error(`Failed to inspect pixel color: ${err.message}`);
  }
}

// src/tools-registry.ts
function registerAllTools(server) {
  server.registerTool(mouseClickDefinition, handleMouseClick);
  server.registerTool(mouseMoveDefinition, handleMouseMove);
  server.registerTool(mouseDragDefinition, handleMouseDrag);
  server.registerTool(mouseScrollDefinition, handleMouseScroll);
  server.registerTool(cursorPositionDefinition, handleCursorPosition);
  server.registerTool(typeTextDefinition, handleTypeText);
  server.registerTool(pressKeyDefinition, handlePressKey);
  server.registerTool(keyShortcutDefinition, handleKeyShortcut);
  server.registerTool(listApplicationsDefinition, handleListApplications);
  server.registerTool(listWindowsDefinition, handleListWindows);
  server.registerTool(activateWindowDefinition, handleActivateWindow);
  server.registerTool(activateApplicationDefinition, handleActivateApplication);
  server.registerTool(windowLayoutDefinition, handleWindowLayout);
  server.registerTool(getElementAtPointDefinition, handleGetElementAtPoint);
  server.registerTool(readElementDefinition, handleReadElement);
  server.registerTool(setElementValueDefinition, handleSetElementValue);
  server.registerTool(performElementActionDefinition, handlePerformElementAction);
  server.registerTool(locateTextDefinition, handleLocateText);
  server.registerTool(captureScreenDefinition, handleCaptureScreen);
  server.registerTool(captureWindowDefinition, handleCaptureWindow);
  server.registerTool(inspectPixelColorDefinition, handleInspectPixelColor);
  server.registerTool(waitForUiDefinition, handleWaitForUi);
  server.registerTool(getClipboardDefinition, handleGetClipboard);
  server.registerTool(setClipboardDefinition, handleSetClipboard);
  server.registerTool(systemInfoDefinition, handleSystemInfo);
  server.registerTool(shellOpenDefinition, handleShellOpen);
  server.registerTool(audioControlDefinition, handleAudioControl);
  server.registerTool(powershellExecDefinition, handlePowershellExec);
  server.registerTool(terminalExecDefinition, handleTerminalExec);
  server.registerTool(processListDefinition, handleProcessList);
  server.registerTool(processKillDefinition, handleProcessKill);
  server.registerTool(registryReadDefinition, handleRegistryRead);
  server.registerTool(registryWriteDefinition, handleRegistryWrite);
  server.registerTool(registryDeleteDefinition, handleRegistryDelete);
  server.registerTool(showNotificationDefinition, handleShowNotification);
}

// src/index.ts
var SERVER_NAME = "Lab-Use-MCP";
var SERVER_VERSION = "1.0.0";
async function main() {
  process.title = "Lab-Use-MCP";
  process.on("uncaughtException", (err) => {
    process.stderr.write(`[Lab-Use-MCP] Uncaught exception: ${err.message}
${err.stack}
`);
  });
  process.on("unhandledRejection", (reason) => {
    process.stderr.write(`[Lab-Use-MCP] Unhandled rejection: ${reason}
`);
  });
  const server = new McpStdioServer(SERVER_NAME, SERVER_VERSION);
  registerAllTools(server);
  server.start();
}
main().catch((err) => {
  process.stderr.write(`[Lab-Use-MCP] Fatal error: ${err.message}
`);
  process.exit(1);
});
