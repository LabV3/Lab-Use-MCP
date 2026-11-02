import { execSync } from "node:child_process";
import { getNativeAddon } from "../native-addon.js";
import { McpToolDefinition, McpToolResult } from "../mcp-protocol.js";

export const windowLayoutDefinition: McpToolDefinition = {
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

export async function handleWindowLayout(args: any): Promise<McpToolResult> {
  const addon = getNativeAddon();
  let hwnd = args.window_id ? Number(args.window_id) : 0;
  const action = String(args.action || "restore").toLowerCase();

  if (!hwnd && args.title) {
    const wins = addon.listWindows?.() ?? [];
    const match = wins.find((w: any) =>
      typeof w.title === "string" && w.title.toLowerCase().includes(String(args.title).toLowerCase())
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
    const out = execSync(`powershell.exe -NoProfile -NonInteractive -EncodedCommand ${b64}`, {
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
  } catch (err: any) {
    throw new Error(`Failed to apply window layout: ${err.message}`);
  }
}
