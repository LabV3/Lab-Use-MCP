import { spawn } from "node:child_process";
import { McpToolDefinition, McpToolResult } from "../mcp-protocol.js";

function cleanStderr(raw: string): string {
  // Strip out PowerShell CLIXML progress / stream markers
  const lines = raw.split(/\r?\n/);
  const filtered = lines.filter((line) => {
    const trimmed = line.trim();
    return !trimmed.startsWith("#< CLIXML") &&
           !trimmed.startsWith("<Objs Version=") &&
           !trimmed.includes("http://schemas.microsoft.com/powershell") &&
           !trimmed.includes("System.Management.Automation.PSCustomObject") &&
           !trimmed.startsWith("<Obj ") &&
           !trimmed.startsWith("</Obj>") &&
           !trimmed.startsWith("<MS>") &&
           !trimmed.startsWith("</MS>") &&
           !trimmed.startsWith("<PR ") &&
           !trimmed.startsWith("</PR>") &&
           !trimmed.startsWith("<AV>") &&
           !trimmed.startsWith("<AI>") &&
           !trimmed.startsWith("<Nil") &&
           !trimmed.startsWith("<PI>") &&
           !trimmed.startsWith("<PC>") &&
           !trimmed.startsWith("<T>") &&
           !trimmed.startsWith("<SR>") &&
           !trimmed.startsWith("<SD>");
  });
  return filtered.join("\n").trim();
}

export const powershellExecDefinition: McpToolDefinition = {
  name: "powershell_exec",
  description: "Execute a PowerShell command or script. Can run synchronously or as a detached background task.",
  inputSchema: {
    type: "object",
    properties: {
      command: {
        type: "string",
        description: "PowerShell command or script block to execute"
      },
      background: {
        type: "boolean",
        default: false,
        description: "If true, runs process in background detached and returns PID immediately"
      },
      timeout_ms: {
        type: "number",
        default: 30000,
        description: "Timeout in milliseconds for synchronous execution (default: 30s)"
      },
      working_dir: {
        type: "string",
        description: "Optional working directory"
      }
    },
    required: ["command"]
  }
};

export async function handlePowershellExec(args: any): Promise<McpToolResult> {
  const rawCommand = String(args.command ?? "");
  const background = Boolean(args.background);
  const timeoutMs = Number(args.timeout_ms || 30000);
  const cwd = args.working_dir || process.cwd();

  // Suppress progress stream and ensure UTF-8 console output
  const prependedScript = `$ProgressPreference = 'SilentlyContinue'; [Console]::OutputEncoding = [System.Text.Encoding]::UTF8; ${rawCommand}`;
  const utf16Buffer = Buffer.from(prependedScript, "utf16le");
  const encodedCommand = utf16Buffer.toString("base64");

  if (background) {
    const child = spawn("powershell.exe", ["-NoProfile", "-NonInteractive", "-EncodedCommand", encodedCommand], {
      cwd,
      detached: true,
      stdio: "ignore",
      windowsHide: true
    });
    child.unref();

    return {
      content: [
        {
          type: "text",
          text: JSON.stringify(
            {
              status: "started_in_background",
              pid: child.pid,
              command_preview: rawCommand.length > 80 ? rawCommand.slice(0, 80) + "..." : rawCommand
            },
            null,
            2
          )
        }
      ]
    };
  }

  return new Promise((resolve) => {
    const startTime = Date.now();
    let stdoutData = "";
    let stderrData = "";
    let isTimedOut = false;

    const child = spawn("powershell.exe", ["-NoProfile", "-NonInteractive", "-EncodedCommand", encodedCommand], {
      cwd,
      windowsHide: true
    });

    const timer = setTimeout(() => {
      isTimedOut = true;
      child.kill();
    }, timeoutMs);

    child.stdout.on("data", (chunk) => {
      stdoutData += chunk.toString("utf-8");
    });

    child.stderr.on("data", (chunk) => {
      stderrData += chunk.toString("utf-8");
    });

    child.on("close", (code) => {
      clearTimeout(timer);
      const durationMs = Date.now() - startTime;

      if (isTimedOut) {
        resolve({
          isError: true,
          content: [
            {
              type: "text",
              text: `PowerShell command timed out after ${timeoutMs}ms.`
            }
          ]
        });
        return;
      }

      const cleanedStderr = cleanStderr(stderrData);
      const result = {
        exit_code: code,
        duration_ms: durationMs,
        stdout: stdoutData.trimEnd(),
        stderr: cleanedStderr
      };

      resolve({
        isError: code !== 0 && cleanedStderr.length > 0,
        content: [
          {
            type: "text",
            text: JSON.stringify(result, null, 2)
          }
        ]
      });
    });

    child.on("error", (err) => {
      clearTimeout(timer);
      resolve({
        isError: true,
        content: [
          {
            type: "text",
            text: `Failed to spawn powershell: ${err.message}`
          }
        ]
      });
    });
  });
}

export const terminalExecDefinition: McpToolDefinition = {
  name: "terminal_exec",
  description: "Execute a Command Prompt (cmd.exe) terminal command. Supports sync or detached background execution.",
  inputSchema: {
    type: "object",
    properties: {
      command: {
        type: "string",
        description: "Command line string to execute"
      },
      background: {
        type: "boolean",
        default: false,
        description: "If true, launches detached in background and returns PID immediately"
      },
      timeout_ms: {
        type: "number",
        default: 30000,
        description: "Timeout in milliseconds (default: 30s)"
      },
      working_dir: {
        type: "string",
        description: "Optional working directory"
      }
    },
    required: ["command"]
  }
};

export async function handleTerminalExec(args: any): Promise<McpToolResult> {
  const command = String(args.command ?? "");
  const background = Boolean(args.background);
  const timeoutMs = Number(args.timeout_ms || 30000);
  const cwd = args.working_dir || process.cwd();

  if (background) {
    const child = spawn("cmd.exe", ["/d", "/s", "/c", command], {
      cwd,
      detached: true,
      stdio: "ignore",
      windowsHide: true
    });
    child.unref();

    return {
      content: [
        {
          type: "text",
          text: JSON.stringify(
            {
              status: "started_in_background",
              pid: child.pid,
              command_preview: command.length > 80 ? command.slice(0, 80) + "..." : command
            },
            null,
            2
          )
        }
      ]
    };
  }

  return new Promise((resolve) => {
    const startTime = Date.now();
    let stdoutData = "";
    let stderrData = "";
    let isTimedOut = false;

    const child = spawn("cmd.exe", ["/d", "/s", "/c", command], {
      cwd,
      windowsHide: true
    });

    const timer = setTimeout(() => {
      isTimedOut = true;
      child.kill();
    }, timeoutMs);

    child.stdout.on("data", (chunk) => {
      stdoutData += chunk.toString("utf-8");
    });

    child.stderr.on("data", (chunk) => {
      stderrData += chunk.toString("utf-8");
    });

    child.on("close", (code) => {
      clearTimeout(timer);
      const durationMs = Date.now() - startTime;

      if (isTimedOut) {
        resolve({
          isError: true,
          content: [
            {
              type: "text",
              text: `Terminal command timed out after ${timeoutMs}ms.`
            }
          ]
        });
        return;
      }

      const result = {
        exit_code: code,
        duration_ms: durationMs,
        stdout: stdoutData.trimEnd(),
        stderr: stderrData.trimEnd()
      };

      resolve({
        isError: code !== 0,
        content: [
          {
            type: "text",
            text: JSON.stringify(result, null, 2)
          }
        ]
      });
    });

    child.on("error", (err) => {
      clearTimeout(timer);
      resolve({
        isError: true,
        content: [
          {
            type: "text",
            text: `Failed to spawn cmd.exe: ${err.message}`
          }
        ]
      });
    });
  });
}
