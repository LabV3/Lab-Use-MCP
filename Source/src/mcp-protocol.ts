import { Interface, createInterface } from "node:readline";

export interface JsonRpcRequest {
  jsonrpc: "2.0";
  id?: string | number;
  method: string;
  params?: any;
}

export interface JsonRpcResponse {
  jsonrpc: "2.0";
  id?: string | number | null;
  result?: any;
  error?: {
    code: number;
    message: string;
    data?: any;
  };
}

export interface McpContentBlock {
  type: "text" | "image" | "resource";
  text?: string;
  data?: string;
  mimeType?: string;
}

export interface McpToolResult {
  content: McpContentBlock[];
  isError?: boolean;
}

export interface McpToolDefinition {
  name: string;
  description: string;
  inputSchema: {
    type: "object";
    properties: Record<string, any>;
    required?: string[];
  };
}

export class McpStdioServer {
  private serverName: string;
  private serverVersion: string;
  private tools: Map<string, { definition: McpToolDefinition; handler: (args: any) => Promise<McpToolResult> }> = new Map();
  private readlineInterface: Interface | null = null;

  constructor(serverName: string, serverVersion: string) {
    this.serverName = serverName;
    this.serverVersion = serverVersion;
  }

  public registerTool(
    definition: McpToolDefinition,
    handler: (args: any) => Promise<McpToolResult>
  ): void {
    this.tools.set(definition.name, { definition, handler });
  }

  public start(): void {
    this.readlineInterface = createInterface({
      input: process.stdin,
      output: process.stdout,
      terminal: false
    });

    this.readlineInterface.on("line", async (line: string) => {
      const trimmed = line.trim();
      if (!trimmed) return;

      try {
        const request = JSON.parse(trimmed) as JsonRpcRequest;
        await this.handleRequest(request);
      } catch (err: any) {
        this.sendError(null, -32700, "Parse error: " + (err?.message || String(err)));
      }
    });

    process.on("SIGINT", () => this.stop());
    process.on("SIGTERM", () => this.stop());

    process.stderr.write(`[Lab-Use-MCP] Server "${this.serverName}" v${this.serverVersion} started on stdio.\n`);
  }

  public stop(): void {
    if (this.readlineInterface) {
      this.readlineInterface.close();
      this.readlineInterface = null;
    }
    process.stderr.write(`[Lab-Use-MCP] Server stopped.\n`);
    process.exit(0);
  }

  private async handleRequest(request: JsonRpcRequest): Promise<void> {
    const { id, method, params } = request;

    if (method === "notifications/initialized") {
      // Notification, no response required
      return;
    }

    if (method === "ping") {
      this.sendResponse(id, {});
      return;
    }

    if (method === "initialize") {
      this.sendResponse(id, {
        protocolVersion: "2024-11-05",
        capabilities: {
          tools: {
            listChanged: false
          }
        },
        serverInfo: {
          name: this.serverName,
          version: this.serverVersion
        },
        instructions: `Lab-Use-MCP: High-Performance Native Windows Computer Use MCP Server (35 Tools)

Available Tool Categories & Required Parameters:
1. Mouse Navigation & Interaction:
   - cursor_position: Get current cursor coordinates {}.
   - mouse_move: Move cursor to screen coordinates { x: number, y: number }.
   - mouse_click: Click at coordinates { x: number, y: number, button?: "left"|"right"|"middle", click_count?: 1|2 }.
   - mouse_drag: Drag between coordinates { from_x: number, from_y: number, to_x: number, to_y: number }.
   - mouse_scroll: Scroll at point { x: number, y: number, direction?: "up"|"down"|"left"|"right", amount?: number }.

2. Keyboard Input:
   - type_text: Type text into active window { text: string }.
   - press_key: Press single key { key: string } (e.g. "Enter", "Tab", "Escape", "Space", "Backspace", "F1"-"F12").
   - key_shortcut: Execute combination { shortcut: string } (e.g. "ctrl+c", "ctrl+v", "alt+tab", "win+d", "ctrl+shift+esc").

3. Window & Application Management:
   - list_applications: List running desktop apps with PIDs {}.
   - list_windows: List visible desktop windows with handles (HWND), titles, PIDs, and bounds {}.
   - activate_window: Bring window to foreground { window_id: number }.
   - activate_application: Activate app by PID { pid: number }.
   - window_layout: Position/state control { action: "maximize"|"minimize"|"restore"|"snap_left"|"snap_right"|"center"|"set_bounds"|"close", window_id?: number, title?: string, bounds?: { x, y, width, height } }.

4. Accessibility (UI Automation):
   - get_element_at_point: Inspect native UI element at coordinates { x: number, y: number }.
   - read_element: Read details/states of UI element { ref: object }.
   - set_element_value: Directly set text value of input element without typing { ref: object, value: string }.
   - perform_element_action: Invoke action on element { ref: object, action: "invoke"|"toggle"|"expand"|"collapse"|"select" }.

5. Vision, Screen & OCR:
   - locate_text_on_screen: Search text on screen using OCR { text: string, case_sensitive?: boolean } -> returns center (x, y) coordinates for clicking.
   - capture_screen: Full desktop screenshot { display_id?: number } -> returns image/png base64 data.
   - capture_window: Capture specific window { window_id?: number, title?: string } -> returns image/png base64 data.
   - inspect_pixel_color: Inspect exact color { x: number, y: number } -> returns RGB, Hex, and luminance.

6. Synchronization & Race Condition Control:
   - wait_for_ui: Poll until window/app appears or disappears { pattern: string, type?: "window_title"|"app_name", state?: "appear"|"disappear", timeout_ms?: number, interval_ms?: number }.

7. Clipboard:
   - get_clipboard: Read text from Windows clipboard {}.
   - set_clipboard: Write text to Windows clipboard { text: string }.

8. System, Shell & Audio:
   - system_info: Displays, resolutions, scaling, OS and node info {}.
   - shell_open: Open file, directory, web URL or protocol URI { target: string, reveal_in_explorer?: boolean }.
   - audio_media_control: Control system volume or play task alerts { action: "play_alert"|"get_volume"|"set_volume"|"mute"|"unmute", volume_percent?: number, alert_sound?: "asterisk"|"beep"|"exclamation"|"hand"|"question" }.

9. Process & Command Execution:
   - powershell_exec: Execute PowerShell command { command: string, background?: boolean, wait_ms?: number }.
   - terminal_exec: Execute Command Prompt cmd.exe command { command: string, background?: boolean, wait_ms?: number }.
   - process_list: List running processes with PIDs and memory {}.
   - process_kill: Terminate process { pid?: number, name?: string, force?: boolean }.

10. Registry & Desktop Notifications:
   - registry_read: Read registry value or list keys { path: string, name?: string }.
   - registry_write: Write registry value { path: string, name: string, value: any, value_type?: "REG_SZ"|"REG_DWORD"|"REG_QWORD"|"REG_BINARY"|"REG_MULTI_SZ" }.
   - registry_delete: Delete registry value or key { path: string, name?: string }.
   - show_notification: Display Windows desktop notification toast/balloon { message: string, title?: string }.`
      });
      return;
    }

    if (method === "tools/list") {
      const toolList = Array.from(this.tools.values()).map((t) => t.definition);
      this.sendResponse(id, { tools: toolList });
      return;
    }

    if (method === "tools/call") {
      const toolName = params?.name;
      const toolArgs = params?.arguments || {};

      const toolEntry = this.tools.get(toolName);
      if (!toolEntry) {
        this.sendError(id, -32601, `Tool not found: "${toolName}"`);
        return;
      }

      try {
        const result = await toolEntry.handler(toolArgs);
        this.sendResponse(id, result);
      } catch (err: any) {
        this.sendResponse(id, {
          isError: true,
          content: [
            {
              type: "text",
              text: `Error executing tool "${toolName}": ${err?.message || String(err)}`
            }
          ]
        });
      }
      return;
    }

    // Unknown method
    if (id !== undefined && id !== null) {
      this.sendError(id, -32601, `Method not implemented: ${method}`);
    }
  }

  private sendResponse(id: string | number | undefined | null, result: any): void {
    if (id === undefined || id === null) return;
    const response: JsonRpcResponse = {
      jsonrpc: "2.0",
      id,
      result
    };
    process.stdout.write(JSON.stringify(response) + "\n");
  }

  private sendError(id: string | number | undefined | null, code: number, message: string, data?: any): void {
    const response: JsonRpcResponse = {
      jsonrpc: "2.0",
      id: id ?? null,
      error: { code, message, data }
    };
    process.stdout.write(JSON.stringify(response) + "\n");
  }
}
