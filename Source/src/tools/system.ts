import { getNativeAddon } from "../native-addon.js";
import { McpToolDefinition, McpToolResult } from "../mcp-protocol.js";

export const systemInfoDefinition: McpToolDefinition = {
  name: "system_info",
  description: "Get display monitors, resolutions, scale factors, and session status.",
  inputSchema: {
    type: "object",
    properties: {}
  }
};

export async function handleSystemInfo(_args: any): Promise<McpToolResult> {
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
