import { execSync } from "node:child_process";
import { McpToolDefinition, McpToolResult } from "../mcp-protocol.js";

export const processListDefinition: McpToolDefinition = {
  name: "process_list",
  description: "List currently running Windows processes with Process ID (PID), Name, and Memory usage.",
  inputSchema: {
    type: "object",
    properties: {
      filter: {
        type: "string",
        description: "Filter processes by substring matching the process name"
      },
      limit: {
        type: "number",
        default: 50,
        description: "Maximum number of processes to return (default: 50)"
      }
    }
  }
};

export async function handleProcessList(args: any): Promise<McpToolResult> {
  const filter = (args.filter || "").trim().toLowerCase();
  const limit = Number(args.limit || 50);

  const psScript = `
$ProgressPreference = 'SilentlyContinue'
Get-Process | Sort-Object -Property WorkingSet -Descending | Select-Object -First 300 -Property Id, ProcessName, @{N='MemoryMB';E={[math]::Round($_.WorkingSet / 1MB, 2)}}, Responding | ConvertTo-Json -Compress
`;

  // Encode as UTF-16LE Base64 for 100% safe execution
  const b64 = Buffer.from(psScript, "utf16le").toString("base64");

  try {
    const raw = execSync(`powershell.exe -NoProfile -NonInteractive -EncodedCommand ${b64}`, {
      encoding: "utf-8",
      maxBuffer: 20 * 1024 * 1024
    }).trim();

    let list = JSON.parse(raw);
    if (!Array.isArray(list)) list = [list];

    if (filter) {
      list = list.filter((p: any) =>
        String(p.ProcessName || "").toLowerCase().includes(filter) ||
        String(p.Id || "").includes(filter)
      );
    }

    const output = list.slice(0, limit);

    return {
      content: [
        {
          type: "text",
          text: JSON.stringify(output, null, 2)
        }
      ]
    };
  } catch (err: any) {
    throw new Error(`Failed to list processes: ${err.message}`);
  }
}

export const processKillDefinition: McpToolDefinition = {
  name: "process_kill",
  description: "Terminate a running Windows process by PID or process name.",
  inputSchema: {
    type: "object",
    properties: {
      pid: {
        type: "number",
        description: "Process ID (PID) to kill"
      },
      name: {
        type: "string",
        description: "Process name to kill (e.g. 'notepad.exe')"
      },
      force: {
        type: "boolean",
        default: true,
        description: "Force terminate immediately (/F)"
      }
    }
  }
};

export async function handleProcessKill(args: any): Promise<McpToolResult> {
  const pid = args.pid ? Number(args.pid) : null;
  const name = args.name ? String(args.name).trim() : null;
  const force = args.force !== false;

  if (!pid && !name) {
    throw new Error("Must provide either 'pid' or 'name' to terminate a process.");
  }

  const flag = force ? "/F" : "";
  const target = pid ? `/PID ${pid}` : `/IM "${name}"`;

  try {
    const out = execSync(`taskkill ${flag} ${target} /T`, { encoding: "utf-8" }).trim();
    return {
      content: [
        {
          type: "text",
          text: out || `Terminated target process (${pid || name}).`
        }
      ]
    };
  } catch (err: any) {
    throw new Error(`Failed to kill process (${pid || name}): ${err.message}`);
  }
}
