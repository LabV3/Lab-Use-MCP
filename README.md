# Lab-Use-MCP 🚀
### High-Performance Native Windows Computer Use MCP Server

A blazing-fast Model Context Protocol (MCP) server providing **35 native Windows automation and computer-use tools** designed for AI coding assistants and autonomous agents (Antigravity, Claude Desktop, Cursor, Windsurf, ZCode, OpenCode, etc.).

---

## ⚡ Key Highlights
- **Sub-millisecond Input Latency:** Direct C++ Win32 hardware simulation for mouse and keyboard events.
- **Deep UI Automation (UIA):** Accessibility element inspection, value assignment, and action invocation without brittle pixel guessing.
- **Full Windows Vision & OCR:** Hardware-accelerated desktop/window screen captures, pixel color sampling, and Windows OCR text location.
- **Robust Execution Engine:** Synchronous and detached background processes for PowerShell and Command Prompt (cmd.exe) with timeout control.
- **Zero Heavy Runtimes:** Bundled in a single, ultra-optimized 79KB bundle with native C++ Node API addon (`ax_native.node`).

---

## 🛠️ Quick Installation & Setup

### 1. Build
```cmd
build.bat
```
The build script automatically verifies dependencies, compiles TypeScript via esbuild in ~13ms, synchronizes the native binary, and prepares the standalone `Release` directory.

### 2. Register Global Command (Optional)
Run in PowerShell (Admin):
```powershell
.\Release\register-command.ps1
```
This registers `lab-use-mcp` on your Windows PATH so any platform can launch it directly.

---

## 📋 MCP Client Configuration

Add `Lab-Use-MCP` to your client configuration (e.g. `claude_desktop_config.json`, `mcp_config.json`):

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

---

## 📖 Complete Tool & Argument Reference (35 Tools)

### 1. Mouse Navigation & Interaction

#### `cursor_position`
Get the current (x, y) coordinates of the mouse cursor on screen.
- **Arguments:** None (`{}`)
- **Example:**
```json
{}
```

#### `mouse_move`
Move the mouse cursor to specific screen coordinates.
- **Arguments:**
  - `x` *(number, required)*: Target X coordinate.
  - `y` *(number, required)*: Target Y coordinate.
- **Example:**
```json
{ "x": 1280, "y": 720 }
```

#### `mouse_click`
Click at specific screen coordinates (x, y) using native Windows mouse events.
- **Arguments:**
  - `x` *(number, required)*: Screen X coordinate.
  - `y` *(number, required)*: Screen Y coordinate.
  - `button` *(string, optional, default: `"left"`)*: `"left"` | `"right"` | `"middle"`.
  - `click_count` *(number, optional, default: `1`)*: `1` for single click, `2` for double click.
- **Example:**
```json
{ "x": 500, "y": 300, "button": "left", "click_count": 1 }
```

#### `mouse_drag`
Drag the mouse cursor smoothly from start coordinates to end coordinates.
- **Arguments:**
  - `from_x` *(number, required)*: Start X coordinate.
  - `from_y` *(number, required)*: Start Y coordinate.
  - `to_x` *(number, required)*: End X coordinate.
  - `to_y` *(number, required)*: End Y coordinate.
- **Example:**
```json
{ "from_x": 400, "from_y": 400, "to_x": 800, "to_y": 400 }
```

#### `mouse_scroll`
Scroll the mouse wheel at specific coordinates.
- **Arguments:**
  - `x` *(number, required)*: X coordinate to scroll at.
  - `y` *(number, required)*: Y coordinate to scroll at.
  - `direction` *(string, optional, default: `"down"`)*: `"up"` | `"down"` | `"left"` | `"right"`.
  - `amount` *(number, optional, default: `120`)*: Scroll delta (120 = 1 standard wheel notch).
- **Example:**
```json
{ "x": 600, "y": 500, "direction": "down", "amount": 240 }
```

---

### 2. Keyboard Input & Shortcuts

#### `type_text`
Type text into the currently active/focused window.
- **Arguments:**
  - `text` *(string, required)*: The text string to type.
- **Example:**
```json
{ "text": "Hello World!" }
```

#### `press_key`
Press a single keyboard key.
- **Arguments:**
  - `key` *(string, required)*: Key name, e.g. `"Enter"`, `"Tab"`, `"Escape"`, `"Space"`, `"Backspace"`, `"Up"`, `"Down"`, `"Left"`, `"Right"`, `"F1"` - `"F12"`.
- **Example:**
```json
{ "key": "Enter" }
```

#### `key_shortcut`
Execute a combination keyboard shortcut.
- **Arguments:**
  - `shortcut` *(string, required)*: Shortcut string, e.g. `"ctrl+c"`, `"ctrl+v"`, `"alt+tab"`, `"win+d"`, `"ctrl+shift+esc"`.
- **Example:**
```json
{ "shortcut": "ctrl+shift+p" }
```

---

### 3. Window & Application Management

#### `list_applications`
List currently running desktop applications with process IDs and window details.
- **Arguments:** None (`{}`)
- **Example:**
```json
{}
```

#### `list_windows`
List visible desktop windows with HWND handles, titles, PIDs, and screen bounds.
- **Arguments:** None (`{}`)
- **Example:**
```json
{}
```

#### `activate_window`
Bring a specific window to the foreground by its window handle / ID.
- **Arguments:**
  - `window_id` *(number, required)*: Window handle (HWND).
- **Example:**
```json
{ "window_id": 132450 }
```

#### `activate_application`
Activate a running application by its Process ID (PID).
- **Arguments:**
  - `pid` *(number, required)*: Process ID.
- **Example:**
```json
{ "pid": 4812 }
```

#### `window_layout`
Control window position, size, and layout state.
- **Arguments:**
  - `action` *(string, required)*: `"maximize"` | `"minimize"` | `"restore"` | `"snap_left"` | `"snap_right"` | `"center"` | `"set_bounds"` | `"close"`.
  - `window_id` *(number, optional)*: Target window HWND.
  - `title` *(string, optional)*: Substring of window title if window_id is omitted.
  - `bounds` *(object, optional)*: `{ x, y, width, height }` (required when action is `"set_bounds"`).
- **Example:**
```json
{ "action": "snap_left", "title": "Notepad" }
```

---

### 4. UI Automation (Accessibility & Semantic Inspection)

#### `get_element_at_point`
Inspect the native Windows UI Automation element at screen coordinates.
- **Arguments:**
  - `x` *(number, required)*: Screen X coordinate.
  - `y` *(number, required)*: Screen Y coordinate.
- **Example:**
```json
{ "x": 450, "y": 250 }
```

#### `read_element`
Read properties, states, and supported actions of an element reference.
- **Arguments:**
  - `ref` *(object, required)*: Element reference previously returned by `get_element_at_point`.
- **Example:**
```json
{ "ref": { "id": 1 } }
```

#### `set_element_value`
Directly set the text value of an input element using UI Automation without typing.
- **Arguments:**
  - `ref` *(object, required)*: Element reference object.
  - `value` *(string, required)*: New text value to assign.
- **Example:**
```json
{ "ref": { "id": 1 }, "value": "username@example.com" }
```

#### `perform_element_action`
Invoke a semantic UI Automation action on an element.
- **Arguments:**
  - `ref` *(object, required)*: Element reference object.
  - `action` *(string, required)*: `"invoke"` | `"toggle"` | `"expand"` | `"collapse"` | `"select"`.
- **Example:**
```json
{ "ref": { "id": 1 }, "action": "invoke" }
```

---

### 5. Vision, Screen & OCR

#### `capture_screen`
Capture a full screenshot of the desktop/monitor as base64 PNG data for vision models.
- **Arguments:**
  - `display_id` *(number, optional)*: Display index (defaults to primary display).
- **Example:**
```json
{}
```

#### `capture_window`
Capture a screenshot of a specific window (supports background windows). If omitted, captures the active foreground window.
- **Arguments:**
  - `window_id` *(number, optional)*: Window handle (HWND).
  - `title` *(string, optional)*: Substring of the window title.
- **Example:**
```json
{ "title": "Calculator" }
```

#### `locate_text_on_screen`
Search for specific text on screen using Windows OCR. Returns exact center (x, y) coordinates for mouse clicks.
- **Arguments:**
  - `text` *(string, required)*: Text or label to search for.
  - `case_sensitive` *(boolean, optional, default: `false`)*: Whether search is case-sensitive.
- **Example:**
```json
{ "text": "Save", "case_sensitive": false }
```

#### `inspect_pixel_color`
Sample the exact color of a single pixel without the overhead of capturing the entire screen.
- **Arguments:**
  - `x` *(number, required)*: Screen X coordinate.
  - `y` *(number, required)*: Screen Y coordinate.
- **Example:**
```json
{ "x": 100, "y": 100 }
```
- **Returns:** `{ "r": 255, "g": 255, "b": 255, "hex": "#FFFFFF", "luminance": 1.0 }`

---

### 6. Synchronization & Wait

#### `wait_for_ui`
Poll and wait until a window, title, or application appears or disappears (prevents race conditions).
- **Arguments:**
  - `pattern` *(string, required)*: Substring of the window title or process name.
  - `type` *(string, optional, default: `"window_title"`)*: `"window_title"` | `"app_name"`.
  - `state` *(string, optional, default: `"appear"`)*: `"appear"` | `"disappear"`.
  - `timeout_ms` *(number, optional, default: `10000`)*: Maximum milliseconds to wait.
  - `interval_ms` *(number, optional, default: `400`)*: Polling interval in milliseconds.
- **Example:**
```json
{ "pattern": "Save As", "timeout_ms": 5000 }
```

---

### 7. Clipboard Operations

#### `get_clipboard`
Read the current text content from the Windows clipboard.
- **Arguments:** None (`{}`)
- **Example:**
```json
{}
```

#### `set_clipboard`
Set text content onto the Windows clipboard.
- **Arguments:**
  - `text` *(string, required)*: Text content to write.
- **Example:**
```json
{ "text": "Copied snippet" }
```

---

### 8. System, Shell & Audio

#### `system_info`
Query display monitors, resolutions, scale factors, OS architecture, and node environment.
- **Arguments:** None (`{}`)
- **Example:**
```json
{}
```

#### `shell_open`
Launch any file with its default program, open a URL in the default browser, or reveal a file in File Explorer.
- **Arguments:**
  - `target` *(string, required)*: File path, URL (`https://...`), or protocol URI (`ms-settings:...`).
  - `reveal_in_explorer` *(boolean, optional, default: `false`)*: Highlight file in Explorer.
- **Example:**
```json
{ "target": "https://github.com/LabV3/Lab-Use-MCP" }
```

#### `audio_media_control`
Control Windows system audio volume, mute/unmute, or play task completion alert chimes.
- **Arguments:**
  - `action` *(string, required)*: `"play_alert"` | `"get_volume"` | `"set_volume"` | `"mute"` | `"unmute"`.
  - `volume_percent` *(number, optional)*: Volume level (0-100) when action is `"set_volume"`.
  - `alert_sound` *(string, optional, default: `"asterisk"`)*: `"asterisk"` | `"beep"` | `"exclamation"` | `"hand"` | `"question"`.
- **Example:**
```json
{ "action": "play_alert", "alert_sound": "asterisk" }
```

---

### 9. Process & Command Execution

#### `powershell_exec`
Execute a PowerShell command or script. Supports synchronous execution or detached background tasks.
- **Arguments:**
  - `command` *(string, required)*: PowerShell command string.
  - `background` *(boolean, optional, default: `false`)*: Run asynchronously in background.
  - `wait_ms` *(number, optional, default: `30000`)*: Maximum execution timeout in ms.
- **Example:**
```json
{ "command": "Get-Service | Where-Object {$_.Status -eq 'Running'}" }
```

#### `terminal_exec`
Execute a Command Prompt (`cmd.exe`) command.
- **Arguments:**
  - `command` *(string, required)*: Shell command string.
  - `background` *(boolean, optional, default: `false`)*: Run asynchronously in background.
  - `wait_ms` *(number, optional, default: `30000`)*: Execution timeout in ms.
- **Example:**
```json
{ "command": "dir C:\\" }
```

#### `process_list`
List currently running processes with Process ID (PID), process name, and memory usage.
- **Arguments:** None (`{}`)
- **Example:**
```json
{}
```

#### `process_kill`
Terminate a running Windows process by PID or process name.
- **Arguments:**
  - `pid` *(number, optional)*: Process ID to terminate.
  - `name` *(string, optional)*: Process name to terminate (e.g. `"notepad.exe"`).
  - `force` *(boolean, optional, default: `true`)*: Force termination.
- **Example:**
```json
{ "name": "notepad.exe", "force": true }
```

---

### 10. Registry & Notifications

#### `registry_read`
Read a Windows Registry value or list properties in a key.
- **Arguments:**
  - `path` *(string, required)*: Registry path (e.g. `'HKCU:\Software\Microsoft'`).
  - `name` *(string, optional)*: Specific property name. If omitted, lists all properties.
- **Example:**
```json
{ "path": "HKCU:\\Software\\Microsoft\\Windows\\CurrentVersion\\Explorer", "name": "CleanShutdown" }
```

#### `registry_write`
Create or update a value in the Windows Registry.
- **Arguments:**
  - `path` *(string, required)*: Registry key path.
  - `name` *(string, required)*: Property name.
  - `value` *(any, required)*: Value data.
  - `value_type` *(string, optional, default: `"REG_SZ"`)*: `"REG_SZ"` | `"REG_DWORD"` | `"REG_QWORD"` | `"REG_BINARY"` | `"REG_MULTI_SZ"`.
- **Example:**
```json
{ "path": "HKCU:\\Software\\MyApp", "name": "Theme", "value": "dark" }
```

#### `registry_delete`
Delete a Windows Registry value or an entire key.
- **Arguments:**
  - `path` *(string, required)*: Registry key path.
  - `name` *(string, optional)*: Property name. If omitted, deletes the entire key.
- **Example:**
```json
{ "path": "HKCU:\\Software\\MyApp", "name": "Theme" }
```

#### `show_notification`
Display a native Windows desktop notification toast/balloon.
- **Arguments:**
  - `message` *(string, required)*: Notification body text.
  - `title` *(string, optional, default: `"Lab-Use-MCP"`)*: Notification title.
- **Example:**
```json
{ "title": "Build Finished", "message": "All unit tests passed successfully!" }
```

---

## 🧪 Testing

Lab-Use-MCP includes a built-in end-to-end test suite that verifies all 35 tools through the standard JSON-RPC 2.0 MCP protocol:

```bash
node test-all-35.mjs
```

---

## 📄 License
MIT License. Created by [LabV3](https://github.com/LabV3).
