import { execSync } from "node:child_process";
import { McpToolDefinition, McpToolResult } from "../mcp-protocol.js";

export const inspectPixelColorDefinition: McpToolDefinition = {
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

export async function handleInspectPixelColor(args: any): Promise<McpToolResult> {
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
    const out = execSync(`powershell.exe -NoProfile -NonInteractive -EncodedCommand ${b64}`, {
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
  } catch (err: any) {
    throw new Error(`Failed to inspect pixel color: ${err.message}`);
  }
}
