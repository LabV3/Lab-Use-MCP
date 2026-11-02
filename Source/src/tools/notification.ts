import { execSync } from "node:child_process";
import { McpToolDefinition, McpToolResult } from "../mcp-protocol.js";

export const showNotificationDefinition: McpToolDefinition = {
  name: "show_notification",
  description: "Display a native Windows notification (toast / balloon) on the desktop.",
  inputSchema: {
    type: "object",
    properties: {
      title: {
        type: "string",
        description: "Notification title",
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

export async function handleShowNotification(args: any): Promise<McpToolResult> {
  const title = String(args.title || "Lab-Use-MCP").replace(/'/g, "''");
  const message = String(args.message || "").replace(/'/g, "''");

  const psScript = `
Add-Type -AssemblyName System.Windows.Forms
$notify = New-Object System.Windows.Forms.NotifyIcon
$notify.Icon = [System.Drawing.SystemIcons]::Information
$notify.BalloonTipTitle = '${title}'
$notify.BalloonTipText = '${message}'
$notify.BalloonTipIcon = [System.Windows.Forms.ToolTipIcon]::Info
$notify.Visible = $true
$notify.ShowBalloonTip(5000)
Start-Sleep -Milliseconds 200
$notify.Dispose()
`;

  try {
    execSync(`powershell -NoProfile -Command "${psScript.replace(/\r?\n/g, ' ')}"`, {
      encoding: "utf-8",
      timeout: 5000
    });
    return {
      content: [
        {
          type: "text",
          text: `Notification displayed: "${title}: ${message}"`
        }
      ]
    };
  } catch (err: any) {
    throw new Error(`Failed to display notification: ${err.message}`);
  }
}
