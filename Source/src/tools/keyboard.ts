import { getNativeAddon } from "../native-addon.js";
import { McpToolDefinition, McpToolResult } from "../mcp-protocol.js";

export const typeTextDefinition: McpToolDefinition = {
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

export async function handleTypeText(args: any): Promise<McpToolResult> {
  const text = String(args.text ?? "");
  const addon = getNativeAddon();

  if (typeof addon.typeTextGlobal === "function") {
    const success = addon.typeTextGlobal(text);
    return {
      content: [
        {
          type: "text",
          text: success
            ? `Successfully typed ${text.length} characters.`
            : `Typed text dispatch completed.`
        }
      ]
    };
  }

  throw new Error("Native typeTextGlobal primitive is unavailable.");
}

export const pressKeyDefinition: McpToolDefinition = {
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

export async function handlePressKey(args: any): Promise<McpToolResult> {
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

export const keyShortcutDefinition: McpToolDefinition = {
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

export async function handleKeyShortcut(args: any): Promise<McpToolResult> {
  const shortcut = String(args.shortcut ?? "").trim().toLowerCase();
  const parts = shortcut.split("+").map((s) => s.trim());
  const addon = getNativeAddon();

  const modifierMap: Record<string, string> = {
    ctrl: "control",
    control: "control",
    alt: "alt",
    shift: "shift",
    win: "meta",
    meta: "meta",
    cmd: "meta",
    command: "meta"
  };

  const modifiers: string[] = [];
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

  // Try direct pressKeyGlobal with chord if supported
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
      // Fall through to manual sequence
    }
  }

  // Manual key down -> press -> key up sequence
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
