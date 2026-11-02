import { execSync } from "node:child_process";
import { getNativeAddon } from "../native-addon.js";
import { McpToolDefinition, McpToolResult } from "../mcp-protocol.js";

export const getClipboardDefinition: McpToolDefinition = {
  name: "get_clipboard",
  description: "Read the current text content from the Windows clipboard.",
  inputSchema: {
    type: "object",
    properties: {}
  }
};

export async function handleGetClipboard(_args: any): Promise<McpToolResult> {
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
      // Fall through to PowerShell
    }
  }

  try {
    const text = execSync("powershell -NoProfile -Command Get-Clipboard", { encoding: "utf-8" });
    return {
      content: [
        {
          type: "text",
          text: text.trimEnd()
        }
      ]
    };
  } catch (err: any) {
    throw new Error(`Failed to read clipboard: ${err.message}`);
  }
}

export const setClipboardDefinition: McpToolDefinition = {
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

export async function handleSetClipboard(args: any): Promise<McpToolResult> {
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
      // Fall through to PowerShell
    }
  }

  try {
    const b64 = Buffer.from(text, "utf-8").toString("base64");
    execSync(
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
  } catch (err: any) {
    throw new Error(`Failed to set clipboard: ${err.message}`);
  }
}
