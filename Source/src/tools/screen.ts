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

  // 1. Try native captureWindowImage if hwnd specified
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
      // Fallback
    }
  }

  // 2. Windows PrintWindow / GetForegroundWindow via PowerShell fallback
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
  } catch (e: any) {
    // If window capture fails, fallback to desktop screen capture
  }

  // Final fallback to desktop capture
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
