<div align="center">

<img src="assets/hero-banner.png" alt="Lab-Use-MCP Hero Banner" width="820" />

# ⚡ Lab-Use-MCP
### High-Performance Native Windows Computer Use MCP Server

[![Windows 10/11](https://img.shields.io/badge/Platform-Windows%2010%20%7C%2011-0078D6?style=flat-square&logo=windows&logoColor=white)](https://microsoft.com/windows)
[![MCP Protocol](https://img.shields.io/badge/MCP-2024--11--05-8A2BE2?style=flat-square&logo=anthropic&logoColor=white)](https://modelcontextprotocol.io)
[![TypeScript](https://img.shields.io/badge/TypeScript-5.x-3178C6?style=flat-square&logo=typescript&logoColor=white)](https://www.typescriptlang.org/)
[![Node.js](https://img.shields.io/badge/Node.js-20+-339933?style=flat-square&logo=node.js&logoColor=white)](https://nodejs.org/)
[![Native C++ Addon](https://img.shields.io/badge/Native%20Engine-C%2B%2B%20%2F%20Win32-00599C?style=flat-square&logo=c%2B%2B&logoColor=white)](#)
[![Tests Passing](https://img.shields.io/badge/Tests-35%20%2F%2035%20Passing-2ea44f?style=flat-square&logo=checkmarx&logoColor=white)](#-testing--verification)
[![License: MIT](https://img.shields.io/badge/License-MIT-yellow.svg?style=flat-square)](LICENSE)

<p align="center">
  <b>A production-grade Model Context Protocol (MCP) server delivering 35 ultra-fast native Windows automation tools.</b><br>
  Built specifically for autonomous coding agents, LLM tool-calling engines, and desktop automation workflows.
</p>

[Quickstart](#-quickstart) • [Supported Platforms](#-supported-platforms) • [Tool Reference (35 Tools)](#-tool-reference-35-tools) • [Architecture](#-architecture) • [Testing](#-testing--verification)

---

</div>

## 📑 Table of Contents
- [✨ Key Highlights](#-key-highlights)
- [🤖 Supported Platforms](#-supported-platforms)
- [🚀 Quickstart](#-quickstart)
  - [Build from Source](#1-build-from-source)
  - [Global Command Registration](#2-register-as-global-windows-command-optional)
- [⚙️ Client Configurations](#️-client-configurations)
- [📖 Tool Reference (35 Tools)](#-tool-reference-35-tools)
  - [🖱️ 1. Mouse Navigation & Control (5 Tools)](#1-mouse-navigation--control)
  - [⌨️ 2. Keyboard & Shortcuts (3 Tools)](#2-keyboard--shortcuts)
  - [🪟 3. Window & Application Management (5 Tools)](#3-window--application-management)
  - [♿ 4. UI Automation & Accessibility (4 Tools)](#4-ui-automation--accessibility)
  - [👁️ 5. Vision, Screen & OCR (4 Tools)](#5-vision-screen--ocr)
  - [⏱️ 6. Synchronization & Wait (1 Tool)](#6-synchronization--wait)
  - [📋 7. Clipboard Management (2 Tools)](#7-clipboard-management)
  - [🔊 8. System, Shell & Audio (3 Tools)](#8-system-shell--audio)
  - [⚡ 9. Process & Shell Execution (4 Tools)](#9-process--shell-execution)
  - [🗂️ 10. Windows Registry & Notifications (4 Tools)](#10-windows-registry--notifications)
- [🧪 Testing & Verification](#-testing--verification)
- [📜 License](#-license)

---

## ✨ Key Highlights

<p align="center">
  <img src="assets/architecture-banner.png" alt="Lab-Use-MCP Native Architecture" width="760" />
</p>

- **Sub-Millisecond Input Latency:** Direct C++ Win32 hardware simulation (`SendInput`, `GetCursorPos`, `SetCursorPos`, mouse wheel events).
- **Deep Semantic UI Automation (UIA):** Direct element inspection, value assignment, and action invocation without brittle pixel guessing.
- **Hardware-Accelerated Vision:** High-speed GDI/PrintWindow desktop and window captures, single-pixel color probing, and Windows OCR.
- **Industrial Process & Script Engine:** Synchronous and detached background execution for PowerShell and Command Prompt (`cmd.exe`) with timeout management.
- **Zero Heavy Runtimes:** Bundled into a standalone 79 KB single-file bundle with a native C++ Node API addon (`ax_native.node`).

---

## 🤖 Supported Platforms

Designed to integrate seamlessly with any Model Context Protocol compliant client:

| Platform | Support | Protocol | Configuration File |
| :--- | :---: | :---: | :--- |
| **Google Antigravity** | ✅ Tested | stdio | `~/.gemini/antigravity/mcp_config.json` |
| **Claude Desktop** | ✅ Tested | stdio | `%APPDATA%\Claude\claude_desktop_config.json` |
| **Cursor IDE** | ✅ Tested | stdio | `~/.cursor/mcp.json` |
| **Windsurf / Codeium** | ✅ Tested | stdio | `~/.codeium/windsurf/mcp_config.json` |
| **ZCode / OpenCode** | ✅ Tested | stdio | `~/.zcode/mcp.json` / `opencode.json` |

---

## 🚀 Quickstart

### 1. Build from Source
Clone the repository and run the automated build script:
```cmd
git clone https://github.com/LabV3/Lab-Use-MCP.git
cd Lab-Use-MCP
build.bat
```
`build.bat` automatically:
1. Installs dependencies in `Source/`.
2. Bundles the TypeScript source via `esbuild` in **~13ms**.
3. Copies and synchronizes the native `ax_native.node` binary.
4. Generates a standalone, fully self-contained `Release/` directory.

### 2. Register as Global Windows Command (Optional)
To execute `lab-use-mcp` directly from any terminal or agent configuration:
```powershell
# Run in PowerShell (Admin):
.\Release\register-command.ps1
```

---

## ⚙️ Client Configurations

Add `Lab-Use-MCP` to your client configuration file:

### Path-based (Node.js)
```json
{
  "mcpServers": {
    "Lab-Use-MCP": {
      "command": "node",
      "args": ["C:/Users/Dev/Documents/Dev_Source/Lab-Use-MCP/Release/index.js"]
    }
  }
}
```

### Global Command (if registered)
```json
{
  "mcpServers": {
    "Lab-Use-MCP": {
      "command": "lab-use-mcp.cmd",
      "args": []
    }
  }
}
```

---

## 📖 Tool Reference (35 Tools)

<details open>
<summary><h3>🖱️ 1. Mouse Navigation & Control</h3></summary>

| Tool | Parameters | Description |
| :--- | :--- | :--- |
| **`cursor_position`** | `{}` | Returns current cursor coordinates `{ x, y }`. |
| **`mouse_move`** | `x` *(number)*, `y` *(number)* | Moves cursor to exact screen coordinates. |
| **`mouse_click`** | `x`, `y`, `button?` (*"left"\|"right"\|"middle"*), `click_count?` (*1\|2*) | Native mouse click at coordinates. |
| **`mouse_drag`** | `from_x`, `from_y`, `to_x`, `to_y` | Drags cursor smoothly between coordinates. |
| **`mouse_scroll`** | `x`, `y`, `direction?` (*"up"\|"down"\|"left"\|"right"*), `amount?` | Scrolls mouse wheel at coordinates. |

**Example:**
```json
{
  "name": "mouse_click",
  "arguments": { "x": 960, "y": 540, "button": "left", "click_count": 1 }
}
```
</details>

<details>
<summary><h3>⌨️ 2. Keyboard & Shortcuts</h3></summary>

| Tool | Parameters | Description |
| :--- | :--- | :--- |
| **`type_text`** | `text` *(string)* | Types Unicode text into currently focused window. |
| **`press_key`** | `key` *(string)* | Presses single key (`"Enter"`, `"Tab"`, `"Escape"`, `"Space"`, `"F1"-"F12"`, etc.). |
| **`key_shortcut`** | `shortcut` *(string)* | Executes shortcut (`"ctrl+c"`, `"ctrl+v"`, `"alt+tab"`, `"win+d"`, `"ctrl+shift+esc"`). |

**Example:**
```json
{
  "name": "key_shortcut",
  "arguments": { "shortcut": "ctrl+s" }
}
```
</details>

<details>
<summary><h3>🪟 3. Window & Application Management</h3></summary>

| Tool | Parameters | Description |
| :--- | :--- | :--- |
| **`list_applications`** | `{}` | Lists running desktop applications with Process IDs (PIDs). |
| **`list_windows`** | `{}` | Lists visible windows with HWND handles, titles, PIDs, and screen bounds. |
| **`activate_window`** | `window_id` *(number)* | Brings window to the foreground by HWND. |
| **`activate_application`**| `pid` *(number)* | Activates application by Process ID. |
| **`window_layout`** | `action` (*"maximize"\|"minimize"\|"restore"\|"snap_left"\|"snap_right"\|"center"\|"set_bounds"\|"close"*), `window_id?`, `title?`, `bounds?` | Manipulates window size, position, and layout state. |

**Example:**
```json
{
  "name": "window_layout",
  "arguments": { "action": "snap_left", "title": "Visual Studio Code" }
}
```
</details>

<details>
<summary><h3>♿ 4. UI Automation & Accessibility</h3></summary>

| Tool | Parameters | Description |
| :--- | :--- | :--- |
| **`get_element_at_point`** | `x` *(number)*, `y` *(number)* | Inspects native UIA element at screen coordinates. |
| **`read_element`** | `ref` *(object)* | Reads properties, bounding box, states, and supported actions. |
| **`set_element_value`** | `ref` *(object)*, `value` *(string)* | Directly sets input value via UIA without typing. |
| **`perform_element_action`**| `ref` *(object)*, `action` (*"invoke"\|"toggle"\|"expand"\|"collapse"\|"select"*) | Triggers semantic action on element. |

**Example:**
```json
{
  "name": "set_element_value",
  "arguments": { "ref": { "id": 1 }, "value": "test@example.com" }
}
```
</details>

<details>
<summary><h3>👁️ 5. Vision, Screen & OCR</h3></summary>

| Tool | Parameters | Description |
| :--- | :--- | :--- |
| **`capture_screen`** | `display_id?` *(number)* | Captures desktop screenshot as base64 PNG data for vision models. |
| **`capture_window`** | `window_id?` *(number)*, `title?` *(string)* | Captures specific window (defaults to foreground window). |
| **`locate_text_on_screen`** | `text` *(string)*, `case_sensitive?` *(boolean)* | Searches text using Windows OCR & UIA; returns center `(x, y)` for clicking. |
| **`inspect_pixel_color`** | `x` *(number)*, `y` *(number)* | Returns exact RGB, Hex color (`#RRGGBB`), and luminance at coordinates in <1ms. |

**Example:**
```json
{
  "name": "locate_text_on_screen",
  "arguments": { "text": "Save", "case_sensitive": false }
}
```
</details>

<details>
<summary><h3>⏱️ 6. Synchronization & Wait</h3></summary>

| Tool | Parameters | Description |
| :--- | :--- | :--- |
| **`wait_for_ui`** | `pattern` *(string)*, `type?` (*"window_title"\|"app_name"*), `state?` (*"appear"\|"disappear"*), `timeout_ms?`, `interval_ms?` | Polls until a window or app appears or disappears (kills race conditions). |

**Example:**
```json
{
  "name": "wait_for_ui",
  "arguments": { "pattern": "Save As", "timeout_ms": 5000 }
}
```
</details>

<details>
<summary><h3>📋 7. Clipboard Management</h3></summary>

| Tool | Parameters | Description |
| :--- | :--- | :--- |
| **`get_clipboard`** | `{}` | Reads text content currently stored in Windows clipboard. |
| **`set_clipboard`** | `text` *(string)* | Writes text content to Windows clipboard. |

**Example:**
```json
{
  "name": "set_clipboard",
  "arguments": { "text": "Copied configuration string" }
}
```
</details>

<details>
<summary><h3>🔊 8. System, Shell & Audio</h3></summary>

| Tool | Parameters | Description |
| :--- | :--- | :--- |
| **`system_info`** | `{}` | Queries display monitors, resolutions, scaling, OS, and Node environment. |
| **`shell_open`** | `target` *(string)*, `reveal_in_explorer?` *(boolean)* | Opens file, directory, web URL (`https://...`), or protocol URI (`ms-settings:...`). |
| **`audio_media_control`** | `action` (*"play_alert"\|"get_volume"\|"set_volume"\|"mute"\|"unmute"*), `volume_percent?`, `alert_sound?` | Controls system volume or plays completion alert chimes. |

**Example:**
```json
{
  "name": "shell_open",
  "arguments": { "target": "https://github.com/LabV3/Lab-Use-MCP" }
}
```
</details>

<details>
<summary><h3>⚡ 9. Process & Shell Execution</h3></summary>

| Tool | Parameters | Description |
| :--- | :--- | :--- |
| **`powershell_exec`** | `command` *(string)*, `background?` *(boolean)*, `wait_ms?` *(number)* | Executes PowerShell command (synchronous or detached background). |
| **`terminal_exec`** | `command` *(string)*, `background?` *(boolean)*, `wait_ms?` *(number)* | Executes Command Prompt (`cmd.exe`) command. |
| **`process_list`** | `{}` | Lists running Windows processes with PID, Process Name, and memory. |
| **`process_kill`** | `pid?` *(number)*, `name?` *(string)*, `force?` *(boolean)* | Terminates running process by PID or process name. |

**Example:**
```json
{
  "name": "powershell_exec",
  "arguments": { "command": "Get-Process | Sort-Object CPU -Descending | Select-Object -First 5" }
}
```
</details>

<details>
<summary><h3>🗂️ 10. Windows Registry & Notifications</h3></summary>

| Tool | Parameters | Description |
| :--- | :--- | :--- |
| **`registry_read`** | `path` *(string)*, `name?` *(string)* | Reads Windows Registry value or lists keys. |
| **`registry_write`** | `path` *(string)*, `name` *(string)*, `value` *(any)*, `value_type?` | Creates or updates value in Windows Registry. |
| **`registry_delete`** | `path` *(string)*, `name?` *(string)* | Deletes Registry value or entire key. |
| **`show_notification`** | `message` *(string)*, `title?` *(string)* | Displays native Windows notification toast/balloon on desktop. |

**Example:**
```json
{
  "name": "show_notification",
  "arguments": { "title": "Build Finished", "message": "All 35 tools passed test suite!" }
}
```
</details>

---

## 🧪 Testing & Verification

Lab-Use-MCP includes an automated test runner that verifies every tool through the live JSON-RPC 2.0 protocol:

```bash
node test-all-35.mjs
```

```text
--- 1. Initializing MCP Server ---
Initialized: { name: 'Lab-Use-MCP', version: '1.0.0' }

--- 2. Fetching Tool List ---
Total tools registered: 35
[PASS] system_info (6ms)
[PASS] cursor_position (1ms)
[PASS] mouse_move (8ms)
[PASS] mouse_click (1ms)
[PASS] mouse_scroll (0ms)
[PASS] mouse_drag (0ms)
[PASS] inspect_pixel_color (425ms)
[PASS] set_clipboard (264ms)
[PASS] get_clipboard (238ms)
[PASS] list_applications (1ms)
[PASS] list_windows (1ms)
[PASS] activate_window (0ms)
[PASS] activate_application (1ms)
[PASS] window_layout (0ms)
[PASS] get_element_at_point (1ms)
[PASS] read_element (0ms)
[PASS] set_element_value (0ms)
[PASS] perform_element_action (1ms)
[PASS] locate_text_on_screen (514ms)
[PASS] capture_screen (453ms)
[PASS] capture_window (795ms)
[PASS] wait_for_ui (814ms)
[PASS] powershell_exec (276ms)
[PASS] terminal_exec (33ms)
[PASS] process_list (440ms)
[PASS] process_kill (117ms)
[PASS] registry_write (261ms)
[PASS] registry_read (335ms)
[PASS] registry_delete (254ms)
[PASS] audio_media_control (510ms)
[PASS] type_text (0ms)
[PASS] press_key (1ms)
[PASS] key_shortcut (0ms)
[PASS] shell_open (10ms)
[PASS] show_notification (576ms)

========================================
SUMMARY: 35 / 35 tools passed tests!
========================================
```

---

## 📜 License
MIT License. Created and maintained by [LabV3](https://github.com/LabV3).
