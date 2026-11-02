import { execSync } from "node:child_process";
import { getNativeAddon } from "../native-addon.js";
import { McpToolDefinition, McpToolResult } from "../mcp-protocol.js";

export const captureScreenDefinition: McpToolDefinition = {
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

function captureScreenWindowsGdi(): { base64: string; width: number; height: number } {
  const psScript = `
Add-Type -AssemblyName System.Windows.Forms
Add-Type -AssemblyName System.Drawing

$bounds = [System.Windows.Forms.Screen]::PrimaryScreen.Bounds
if ($bounds -eq $null -or $bounds.Width -le 0) {
  $w = [System.Windows.Forms.SystemInformation]::VirtualScreen.Width
  $h = [System.Windows.Forms.SystemInformation]::VirtualScreen.Height
  $bounds = New-Object System.Drawing.Rectangle 0, 0, $w, $h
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

$b64 = [Convert]::ToBase64String($bytes)
Write-Output "$($bounds.Width),$($bounds.Height)|$b64"
`;

  const output = execSync(
    `powershell -NoProfile -Command "${psScript.replace(/\r?\n/g, ' ')}"`,
    {
      maxBuffer: 50 * 1024 * 1024,
      encoding: "utf-8"
    }
  ).trim();

  const parts = output.split("|");
  if (parts.length < 2) {
    throw new Error("Screen capture produced invalid output stream.");
  }

  const [dimStr, base64] = parts;
  const [w, h] = dimStr.split(",").map(Number);
  return { base64, width: w, height: h };
}

export async function handleCaptureScreen(args: any): Promise<McpToolResult> {
  const addon = getNativeAddon();

  // 1. Try native captureMonitorPngAsync if supported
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
    // Fallback to Windows GDI capture
  }

  // 2. Windows GDI Capture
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
  } catch (err: any) {
    throw new Error(`Screen capture failed: ${err.message}`);
  }
}

export const captureWindowDefinition: McpToolDefinition = {
  name: "capture_window",
  description: "Capture screenshot of a specific window by HWND or title (supports background windows).",
  inputSchema: {
    type: "object",
    properties: {
      window_id: {
        type: "number",
        description: "Window handle (HWND) to capture"
      },
      title: {
        type: "string",
        description: "Substring of the window title to search and capture"
      }
    }
  }
};

export async function handleCaptureWindow(args: any): Promise<McpToolResult> {
  const addon = getNativeAddon();
  let targetHwnd = args.window_id ? Number(args.window_id) : 0;

  if (!targetHwnd && args.title) {
    const wins = addon.listWindows?.() ?? [];
    const match = wins.find((w: any) =>
      typeof w.title === "string" && w.title.toLowerCase().includes(String(args.title).toLowerCase())
    );
    if (match) {
      targetHwnd = match.id || match.window_id || match.hwnd;
    }
  }

  if (!targetHwnd) {
    throw new Error("Please specify a valid window_id or matching window title.");
  }

  // 1. Try native captureWindowImage
  if (typeof addon.captureWindowImage === "function") {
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
      // Fallback
    }
  }

  // 2. Windows PrintWindow via PowerShell fallback
  try {
    const psScript = `
Add-Type -TypeDefinition @"
using System;
using System.Runtime.InteropServices;
using System.Drawing;
using System.Drawing.Imaging;
using System.IO;

public class WinCap {
    [DllImport("user32.dll")]
    public static extern bool GetWindowRect(IntPtr hWnd, out RECT lpRect);
    [DllImport("user32.dll")]
    public static extern bool PrintWindow(IntPtr hWnd, IntPtr hdcBmp, uint nFlags);

    [StructLayout(LayoutKind.Sequential)]
    public struct RECT {
        public int Left, Top, Right, Bottom;
    }

    public static string Capture(IntPtr hWnd) {
        RECT r;
        GetWindowRect(hWnd, out r);
        int w = r.Right - r.Left;
        int h = r.Bottom - r.Top;
        if (w <= 0 || h <= 0) return "";
        using (Bitmap bmp = new Bitmap(w, h)) {
            using (Graphics g = Graphics.FromImage(bmp)) {
                IntPtr hdc = g.GetHdc();
                PrintWindow(hWnd, hdc, 2);
                g.ReleaseHdc(hdc);
            }
            using (MemoryStream ms = new MemoryStream()) {
                bmp.Save(ms, ImageFormat.Png);
                return Convert.ToBase64String(ms.ToArray());
            }
        }
    }
}
"@ -ReferencedAssemblies System.Drawing

[WinCap]::Capture([IntPtr]${targetHwnd})
`;
    const b64 = execSync(
      `powershell -NoProfile -Command "${psScript.replace(/\r?\n/g, ' ')}"`,
      { maxBuffer: 50 * 1024 * 1024, encoding: "utf-8" }
    ).trim();

    if (b64 && b64.length > 50) {
      return {
        content: [
          {
            type: "text",
            text: `Window ${targetHwnd} captured via PrintWindow.`
          },
          {
            type: "image",
            data: b64,
            mimeType: "image/png"
          }
        ]
      };
    }
  } catch (e: any) {
    throw new Error(`Window capture failed: ${e.message}`);
  }

  throw new Error(`Window ${targetHwnd} could not be captured.`);
}
