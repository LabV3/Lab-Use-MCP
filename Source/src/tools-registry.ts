import { McpStdioServer } from "./mcp-protocol.js";

// Mouse
import {
  mouseClickDefinition,
  handleMouseClick,
  mouseMoveDefinition,
  handleMouseMove,
  mouseDragDefinition,
  handleMouseDrag,
  mouseScrollDefinition,
  handleMouseScroll,
  cursorPositionDefinition,
  handleCursorPosition
} from "./tools/mouse.js";

// Keyboard
import {
  typeTextDefinition,
  handleTypeText,
  pressKeyDefinition,
  handlePressKey,
  keyShortcutDefinition,
  handleKeyShortcut
} from "./tools/keyboard.js";

// Windows & Applications
import {
  listApplicationsDefinition,
  handleListApplications,
  listWindowsDefinition,
  handleListWindows,
  activateWindowDefinition,
  handleActivateWindow,
  activateApplicationDefinition,
  handleActivateApplication
} from "./tools/windows.js";

// Accessibility (UIA)
import {
  getElementAtPointDefinition,
  handleGetElementAtPoint,
  readElementDefinition,
  handleReadElement,
  setElementValueDefinition,
  handleSetElementValue,
  performElementActionDefinition,
  handlePerformElementAction
} from "./tools/accessibility.js";

// Screen & Vision
import {
  captureScreenDefinition,
  handleCaptureScreen,
  captureWindowDefinition,
  handleCaptureWindow
} from "./tools/screen.js";

// Clipboard
import {
  getClipboardDefinition,
  handleGetClipboard,
  setClipboardDefinition,
  handleSetClipboard
} from "./tools/clipboard.js";

// System
import {
  systemInfoDefinition,
  handleSystemInfo
} from "./tools/system.js";

// Process & Command Execution (Sync + Background tasks)
import {
  powershellExecDefinition,
  handlePowershellExec,
  terminalExecDefinition,
  handleTerminalExec
} from "./tools/execution.js";

import {
  processListDefinition,
  handleProcessList,
  processKillDefinition,
  handleProcessKill
} from "./tools/process.js";

// Registry & Notifications
import {
  registryReadDefinition,
  handleRegistryRead,
  registryWriteDefinition,
  handleRegistryWrite,
  registryDeleteDefinition,
  handleRegistryDelete
} from "./tools/registry.js";

import {
  showNotificationDefinition,
  handleShowNotification
} from "./tools/notification.js";

// Advanced Computer Use & Automation
import {
  waitForUiDefinition,
  handleWaitForUi
} from "./tools/wait.js";

import {
  locateTextDefinition,
  handleLocateText
} from "./tools/ocr.js";

import {
  windowLayoutDefinition,
  handleWindowLayout
} from "./tools/window_layout.js";

import {
  shellOpenDefinition,
  handleShellOpen
} from "./tools/shell.js";

import {
  audioControlDefinition,
  handleAudioControl
} from "./tools/audio.js";

import {
  inspectPixelColorDefinition,
  handleInspectPixelColor
} from "./tools/pixel.js";

export function registerAllTools(server: McpStdioServer): void {
  // Mouse tools
  server.registerTool(mouseClickDefinition, handleMouseClick);
  server.registerTool(mouseMoveDefinition, handleMouseMove);
  server.registerTool(mouseDragDefinition, handleMouseDrag);
  server.registerTool(mouseScrollDefinition, handleMouseScroll);
  server.registerTool(cursorPositionDefinition, handleCursorPosition);

  // Keyboard tools
  server.registerTool(typeTextDefinition, handleTypeText);
  server.registerTool(pressKeyDefinition, handlePressKey);
  server.registerTool(keyShortcutDefinition, handleKeyShortcut);

  // Window management tools
  server.registerTool(listApplicationsDefinition, handleListApplications);
  server.registerTool(listWindowsDefinition, handleListWindows);
  server.registerTool(activateWindowDefinition, handleActivateWindow);
  server.registerTool(activateApplicationDefinition, handleActivateApplication);
  server.registerTool(windowLayoutDefinition, handleWindowLayout);

  // Accessibility / UI Automation tools
  server.registerTool(getElementAtPointDefinition, handleGetElementAtPoint);
  server.registerTool(readElementDefinition, handleReadElement);
  server.registerTool(setElementValueDefinition, handleSetElementValue);
  server.registerTool(performElementActionDefinition, handlePerformElementAction);

  // OCR, Vision & Screen
  server.registerTool(locateTextDefinition, handleLocateText);
  server.registerTool(captureScreenDefinition, handleCaptureScreen);
  server.registerTool(captureWindowDefinition, handleCaptureWindow);
  server.registerTool(inspectPixelColorDefinition, handleInspectPixelColor);

  // Waiting & Race condition control
  server.registerTool(waitForUiDefinition, handleWaitForUi);

  // Clipboard tools
  server.registerTool(getClipboardDefinition, handleGetClipboard);
  server.registerTool(setClipboardDefinition, handleSetClipboard);

  // System & Environment tools
  server.registerTool(systemInfoDefinition, handleSystemInfo);
  server.registerTool(shellOpenDefinition, handleShellOpen);
  server.registerTool(audioControlDefinition, handleAudioControl);

  // Process & Command Execution (Sync + Background tasks)
  server.registerTool(powershellExecDefinition, handlePowershellExec);
  server.registerTool(terminalExecDefinition, handleTerminalExec);
  server.registerTool(processListDefinition, handleProcessList);
  server.registerTool(processKillDefinition, handleProcessKill);

  // Registry & Notifications
  server.registerTool(registryReadDefinition, handleRegistryRead);
  server.registerTool(registryWriteDefinition, handleRegistryWrite);
  server.registerTool(registryDeleteDefinition, handleRegistryDelete);
  server.registerTool(showNotificationDefinition, handleShowNotification);
}
