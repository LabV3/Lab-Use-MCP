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
        }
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
