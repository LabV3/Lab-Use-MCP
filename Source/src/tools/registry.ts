import { execSync } from "node:child_process";
import { McpToolDefinition, McpToolResult } from "../mcp-protocol.js";

export const registryReadDefinition: McpToolDefinition = {
  name: "registry_read",
  description: "Read a Windows Registry value or list properties in a key (e.g. 'HKCU:\\Software\\...').",
  inputSchema: {
    type: "object",
    properties: {
      path: {
        type: "string",
        description: "Registry path, e.g. 'HKCU:\\Software\\Microsoft\\Windows\\CurrentVersion\\Run'"
      },
      name: {
        type: "string",
        description: "Optional specific value name. If omitted, lists all properties in the key."
      }
    },
    required: ["path"]
  }
};

export async function handleRegistryRead(args: any): Promise<McpToolResult> {
  const path = String(args.path ?? "").trim();
  const name = args.name ? String(args.name).trim() : null;

  const psScript = name
    ? `(Get-ItemProperty -Path '${path}' -Name '${name}' -ErrorAction Stop).'${name}' | ConvertTo-Json -Compress`
    : `Get-ItemProperty -Path '${path}' -ErrorAction Stop | Select-Object * -ExcludeProperty PS* | ConvertTo-Json -Compress`;

  try {
    const raw = execSync(`powershell -NoProfile -Command "${psScript}"`, { encoding: "utf-8" }).trim();
    return {
      content: [
        {
          type: "text",
          text: raw
        }
      ]
    };
  } catch (err: any) {
    throw new Error(`Failed to read registry path "${path}": ${err.message}`);
  }
}

export const registryWriteDefinition: McpToolDefinition = {
  name: "registry_write",
  description: "Create or update a value in the Windows Registry.",
  inputSchema: {
    type: "object",
    properties: {
      path: {
        type: "string",
        description: "Registry key path, e.g. 'HKCU:\\Software\\MyApp'"
      },
      name: {
        type: "string",
        description: "Value name"
      },
      value: {
        type: "string",
        description: "Value data to store"
      },
      type: {
        type: "string",
        enum: ["String", "DWord", "QWord", "Binary", "MultiString", "ExpandString"],
        default: "String",
        description: "Registry data type (default: String)"
      }
    },
    required: ["path", "name", "value"]
  }
};

export async function handleRegistryWrite(args: any): Promise<McpToolResult> {
  const path = String(args.path ?? "").trim();
  const name = String(args.name ?? "").trim();
  const value = String(args.value ?? "");
  const type = args.type || "String";

  const psScript = `
if (-not (Test-Path '${path}')) {
    New-Item -Path '${path}' -Force | Out-Null
}
Set-ItemProperty -Path '${path}' -Name '${name}' -Value '${value}' -Type ${type} -Force
`;

  try {
    execSync(`powershell -NoProfile -Command "${psScript.replace(/\r?\n/g, ' ')}"`, { encoding: "utf-8" });
    return {
      content: [
        {
          type: "text",
          text: `Successfully wrote registry value "${name}" in "${path}".`
        }
      ]
    };
  } catch (err: any) {
    throw new Error(`Failed to write registry value: ${err.message}`);
  }
}

export const registryDeleteDefinition: McpToolDefinition = {
  name: "registry_delete",
  description: "Delete a Windows Registry value or an entire key.",
  inputSchema: {
    type: "object",
    properties: {
      path: {
        type: "string",
        description: "Registry key path"
      },
      name: {
        type: "string",
        description: "Value name to delete. If omitted, deletes the entire key and all subkeys."
      }
    },
    required: ["path"]
  }
};

export async function handleRegistryDelete(args: any): Promise<McpToolResult> {
  const path = String(args.path ?? "").trim();
  const name = args.name ? String(args.name).trim() : null;

  const psScript = name
    ? `Remove-ItemProperty -Path '${path}' -Name '${name}' -Force -ErrorAction Stop`
    : `Remove-Item -Path '${path}' -Recurse -Force -ErrorAction Stop`;

  try {
    execSync(`powershell -NoProfile -Command "${psScript}"`, { encoding: "utf-8" });
    return {
      content: [
        {
          type: "text",
          text: name
            ? `Successfully removed registry property "${name}" from "${path}".`
            : `Successfully removed registry key "${path}".`
        }
      ]
    };
  } catch (err: any) {
    throw new Error(`Failed to delete registry target: ${err.message}`);
  }
}
