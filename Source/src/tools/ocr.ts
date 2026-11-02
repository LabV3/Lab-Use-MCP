import { execSync } from "node:child_process";
import { getNativeAddon } from "../native-addon.js";
import { McpToolDefinition, McpToolResult } from "../mcp-protocol.js";

export const locateTextDefinition: McpToolDefinition = {
  name: "locate_text_on_screen",
  description: "Search for specific text on screen using Windows OCR and UI inspection. Returns exact center (x, y) coordinates for mouse clicks.",
  inputSchema: {
    type: "object",
    properties: {
      text: {
        type: "string",
        description: "Text or button label to search for (e.g. 'Save', 'Next >', 'Submit', 'Login')"
      },
      case_sensitive: {
        type: "boolean",
        default: false,
        description: "Whether search is case-sensitive"
      }
    },
    required: ["text"]
  }
};

function performWindowsOcr(targetText: string, caseSensitive: boolean): Array<{ text: string; x: number; y: number; width: number; height: number; center_x: number; center_y: number }> {
  const psScript = `
$ProgressPreference = 'SilentlyContinue'
Add-Type -AssemblyName System.Windows.Forms
Add-Type -AssemblyName System.Drawing
[Windows.Media.Ocr.OcrEngine, Windows.Foundation.UniversalApiContract, ContentType = WindowsRuntime] | Out-Null
[Windows.Graphics.Imaging.BitmapDecoder, Windows.Foundation.UniversalApiContract, ContentType = WindowsRuntime] | Out-Null

$bounds = [System.Windows.Forms.Screen]::PrimaryScreen.Bounds
$bmp = New-Object System.Drawing.Bitmap $bounds.Width, $bounds.Height
$gfx = [System.Drawing.Graphics]::FromImage($bmp)
$gfx.CopyFromScreen($bounds.Left, $bounds.Top, 0, 0, $bmp.Size)

$ms = New-Object System.IO.MemoryStream
$bmp.Save($ms, [System.Drawing.Imaging.ImageFormat]::Png)
$bytes = $ms.ToArray()
$gfx.Dispose()
$bmp.Dispose()
$ms.Dispose()

$memStream = New-Object System.IO.MemoryStream(,$bytes)
$randAccessStream = [System.IO.WindowsRuntimeStreamExtensions]::AsRandomAccessStream($memStream)
$decoderTask = [Windows.Graphics.Imaging.BitmapDecoder]::CreateAsync($randAccessStream)
$decoder = $decoderTask.GetAwaiter().GetResult()
$softwareBitmapTask = $decoder.GetSoftwareBitmapAsync()
$softwareBitmap = $softwareBitmapTask.GetAwaiter().GetResult()

$engine = [Windows.Media.Ocr.OcrEngine]::TryCreateFromUserProfileLanguages()
$ocrResultTask = $engine.RecognizeAsync($softwareBitmap)
$ocrResult = $ocrResultTask.GetAwaiter().GetResult()

$target = '${targetText.replace(/'/g, "''")}'
$caseSens = ${caseSensitive ? "$true" : "$false"}
$matches = @()

foreach ($line in $ocrResult.Lines) {
    $lineText = $line.Text
    $isMatch = if ($caseSens) { $lineText -contains $target -or $lineText.IndexOf($target) -ge 0 } else { $lineText.ToLower().IndexOf($target.ToLower()) -ge 0 }
    if ($isMatch) {
        foreach ($word in $line.Words) {
            $wordMatch = if ($caseSens) { $word.Text -eq $target -or $word.Text.IndexOf($target) -ge 0 } else { $word.Text.ToLower().IndexOf($target.ToLower()) -ge 0 }
            if ($wordMatch) {
                $rect = $word.BoundingRect
                $matches += [PSCustomObject]@{
                    text = $word.Text
                    x = [int]$rect.X
                    y = [int]$rect.Y
                    width = [int]$rect.Width
                    height = [int]$rect.Height
                    center_x = [int]($rect.X + ($rect.Width / 2))
                    center_y = [int]($rect.Y + ($rect.Height / 2))
                }
            }
        }
        if ($matches.Count -eq 0) {
            # Return line bbox if exact word wasn't singled out
            $firstW = $line.Words[0].BoundingRect
            $lastW = $line.Words[-1].BoundingRect
            $totalW = ($lastW.X + $lastW.Width) - $firstW.X
            $matches += [PSCustomObject]@{
                text = $line.Text
                x = [int]$firstW.X
                y = [int]$firstW.Y
                width = [int]$totalW
                height = [int]$firstW.Height
                center_x = [int]($firstW.X + ($totalW / 2))
                center_y = [int]($firstW.Y + ($firstW.Height / 2))
            }
        }
    }
}

$matches | ConvertTo-Json -Compress
`;

  const b64 = Buffer.from(psScript, "utf16le").toString("base64");
  const raw = execSync(`powershell.exe -NoProfile -NonInteractive -EncodedCommand ${b64}`, {
    encoding: "utf-8",
    maxBuffer: 20 * 1024 * 1024
  }).trim();

  if (!raw) return [];
  const parsed = JSON.parse(raw);
  return Array.isArray(parsed) ? parsed : [parsed];
}

export async function handleLocateText(args: any): Promise<McpToolResult> {
  const targetText = String(args.text || "").trim();
  const caseSensitive = Boolean(args.case_sensitive);

  if (!targetText) {
    throw new Error("Must provide 'text' to locate.");
  }

  // 1. Check Accessibility (UIA) tree first
  const addon = getNativeAddon();
  try {
    const windows = addon.listWindows?.() ?? [];
    for (const win of windows) {
      if (typeof win.title === "string") {
        const matches = caseSensitive
          ? win.title.includes(targetText)
          : win.title.toLowerCase().includes(targetText.toLowerCase());

        if (matches && win.bounds && Array.isArray(win.bounds)) {
          const [bx, by, bw, bh] = win.bounds;
          const cx = Math.round(bx + bw / 2);
          const cy = Math.round(by + bh / 2);
          return {
            content: [
              {
                type: "text",
                text: JSON.stringify({
                  found: true,
                  source: "window_title",
                  text: win.title,
                  center_x: cx,
                  center_y: cy,
                  bounds: { x: bx, y: by, width: bw, height: bh }
                }, null, 2)
              }
            ]
          };
        }
      }
    }
  } catch {
    // Fallback to OCR
  }

  // 2. Windows Media OCR
  try {
    const matches = performWindowsOcr(targetText, caseSensitive);
    if (matches.length > 0) {
      const best = matches[0];
      return {
        content: [
          {
            type: "text",
            text: JSON.stringify({
              found: true,
              source: "windows_ocr",
              text: best.text,
              center_x: best.center_x,
              center_y: best.center_y,
              bounds: { x: best.x, y: best.y, width: best.width, height: best.height },
              all_matches: matches
            }, null, 2)
          }
        ]
      };
    }
  } catch (err: any) {
    return {
      isError: true,
      content: [
        {
          type: "text",
          text: `OCR search failed: ${err.message}`
        }
      ]
    };
  }

  return {
    content: [
      {
        type: "text",
        text: JSON.stringify({
          found: false,
          searched_for: targetText,
          note: "Text was not detected on screen."
        }, null, 2)
      }
    ]
  };
}
