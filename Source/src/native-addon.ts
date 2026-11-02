import { createRequire } from "node:module";
import { existsSync } from "node:fs";
import { join, dirname } from "node:path";
import { fileURLToPath } from "node:url";

const require = createRequire(import.meta.url);
const __filename = fileURLToPath(import.meta.url);
const __dirname = dirname(__filename);

export interface NativeAddon {
  isTrusted?: () => boolean;
  isInteractiveSession: () => boolean;
  startupError?: () => string | null;
  probeAccessibility?: () => boolean;
  probeAccessibilityStatus?: () => { ok: boolean; axError: string | null };
  screenCaptureStatus?: () => string;
  dpiAwarenessInfo?: () => { awareness: number; per_monitor_v2: boolean; scope: string };
  isScreenCaptureSupported?: () => boolean;
  cursorPoint: () => { x: number; y: number } | null;
  displays: () => Array<{ id: number; bounds: [number, number, number, number]; main: boolean; scale_factor: number }>;
  readClipboardTextAsync?: () => Promise<{ ok: boolean; text?: string; error?: string }>;
  writeClipboardTextAsync?: (text: string) => Promise<{ ok: boolean; error?: string }>;
  listApplications: () => Array<any>;
  listInstalledApplicationsAsync?: () => Promise<Array<any>>;
  applicationInfo?: (pid: number) => any;
  applicationIconPngAsync?: (pid: number) => Promise<Buffer | null>;
  activateApplication?: (pid: number) => boolean;
  activateApplicationByAumid?: (aumid: string) => boolean;
  launchApplicationAsync?: (path: string, args?: string[]) => Promise<any>;
  listWindows: () => Array<any>;
  activateWindow?: (hwnd: number) => boolean;
  captureWindowImage?: (hwnd: number) => any;
  captureWindowPngVerifiedAsync?: (windowId: number, pid: number, bundleId: string, bounds?: any) => Promise<any>;
  captureMonitorPngAsync?: (bounds: [number, number, number, number]) => Promise<any>;
  readElement?: (ref: any) => Promise<any> | any;
  elementAtPoint?: (x: number, y: number) => Promise<any> | any;
  performAction?: (ref: any, action: string) => any;
  setValue?: (ref: any, value: string) => any;
  setFocused?: (ref: any) => any;
  selectText?: (ref: any, text: string) => any;
  scrollElement?: (ref: any, direction: string, amount?: number) => any;
  clickAtPoint?: (x: number, y: number, button?: string, clickCount?: number) => boolean;
  moveTo?: (x: number, y: number) => boolean;
  scrollAt?: (x: number, y: number, amount: number, horizontal?: boolean) => boolean;
  drag?: (fromX: number, fromY: number, toX: number, toY: number) => boolean;
  mouseDown?: (button?: string) => boolean;
  mouseUp?: (button?: string) => boolean;
  typeTextGlobal?: (text: string) => boolean;
  pressKeyGlobal?: (key: string) => boolean;
  keyDownGlobal?: (key: string) => boolean;
  keyUpGlobal?: (key: string) => boolean;
  holdKeyGlobal?: (key: string, durationMs?: number) => boolean;
  cancelPendingInputHolds?: () => void;
  preventActivation?: () => void;
  reenableActivation?: () => void;
  isFocusStealPrevented?: () => boolean;
}

function resolveAddonPath(): string {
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

let loadedAddon: NativeAddon | null = null;

export function getNativeAddon(): NativeAddon {
  if (loadedAddon) return loadedAddon;
  const path = resolveAddonPath();
  try {
    loadedAddon = require(path) as NativeAddon;
    return loadedAddon;
  } catch (err: any) {
    throw new Error(`Failed to load native C++ addon at "${path}": ${err.message}`);
  }
}
