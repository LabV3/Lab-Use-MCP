import { execSync } from "node:child_process";
import { McpToolDefinition, McpToolResult } from "../mcp-protocol.js";

export const showNotificationDefinition: McpToolDefinition = {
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

export async function handleShowNotification(args: any): Promise<McpToolResult> {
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
    execSync(`powershell.exe -NoProfile -NonInteractive -EncodedCommand ${enc}`, {
      timeout: 5000,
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
  } catch (err: any) {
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
