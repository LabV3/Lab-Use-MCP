import { execSync } from "node:child_process";
import { McpToolDefinition, McpToolResult } from "../mcp-protocol.js";

export const audioControlDefinition: McpToolDefinition = {
  name: "audio_media_control",
  description: "Control Windows system audio volume, mute/unmute, and play system alert sounds for task completion notifications.",
  inputSchema: {
    type: "object",
    properties: {
      action: {
        type: "string",
        enum: ["play_alert", "set_volume", "mute", "unmute", "get_volume"],
        default: "play_alert",
        description: "Audio action to perform"
      },
      volume_percent: {
        type: "number",
        description: "Volume level from 0 to 100 (for 'set_volume')"
      },
      alert_sound: {
        type: "string",
        enum: ["asterisk", "beep", "exclamation", "hand", "question"],
        default: "asterisk",
        description: "Type of sound alert to play when action is 'play_alert'"
      }
    },
    required: ["action"]
  }
};

export async function handleAudioControl(args: any): Promise<McpToolResult> {
  const action = String(args.action || "play_alert").toLowerCase();
  const alertSound = String(args.alert_sound || "asterisk").toLowerCase();
  const volumePercent = args.volume_percent !== undefined ? Math.max(0, Math.min(100, Number(args.volume_percent))) : null;

  if (action === "play_alert") {
    const soundMap: Record<string, string> = {
      asterisk: "[System.Media.SystemSounds]::Asterisk.Play()",
      beep: "[System.Media.SystemSounds]::Beep.Play()",
      exclamation: "[System.Media.SystemSounds]::Exclamation.Play()",
      hand: "[System.Media.SystemSounds]::Hand.Play()",
      question: "[System.Media.SystemSounds]::Question.Play()"
    };

    const call = soundMap[alertSound] || soundMap.asterisk;
    execSync(`powershell -NoProfile -Command "${call}"`);

    return {
      content: [
        {
          type: "text",
          text: `Played system alert sound ("${alertSound}").`
        }
      ]
    };
  }

  // Volume control via Windows CoreAudio WindowsRuntime or COM
  const psScript = `
Add-Type -TypeDefinition @"
using System;
using System.Runtime.InteropServices;

[Guid("5CDF2C82-841E-4546-9722-0CF74078229A"), InterfaceType(ComInterfaceType.InterfaceIsIUnknown)]
interface IAudioEndpointVolume {
    int f(); int g(); int h(); int i();
    int SetMasterVolumeLevelScalar(float fLevel, System.Guid pguidEventContext);
    int j();
    int GetMasterVolumeLevelScalar(out float pfLevel);
    int SetMute([MarshalAs(UnmanagedType.Bool)] bool bMute, System.Guid pguidEventContext);
    int GetMute(out bool pbMute);
}

[Guid("D666063F-1587-4E43-81F1-B948E807363F"), InterfaceType(ComInterfaceType.InterfaceIsIUnknown)]
interface IMMDevice {
    int Activate(ref System.Guid id, int clsCtx, int activationParams, out IAudioEndpointVolume aev);
}

[Guid("A95664D2-9614-4F35-A746-DE8DB63617E6"), InterfaceType(ComInterfaceType.InterfaceIsIUnknown)]
interface IMMDeviceEnumerator {
    int GetDefaultAudioEndpoint(int dataFlow, int role, out IMMDevice endpoint);
}

[ComImport, Guid("BCDE0395-E52F-467C-8E3D-C4579291692E")] class MMDevEnumeratorComObject { }

public class AudioCtrl {
    static IAudioEndpointVolume GetVolume() {
        var enumerator = (IMMDeviceEnumerator)(new MMDevEnumeratorComObject());
        IMMDevice dev = null;
        enumerator.GetDefaultAudioEndpoint(0, 1, out dev);
        IAudioEndpointVolume epv = null;
        var epvid = typeof(IAudioEndpointVolume).GUID;
        dev.Activate(ref epvid, 23, 0, out epv);
        return epv;
    }

    public static float GetVol() {
        var epv = GetVolume();
        float val;
        epv.GetMasterVolumeLevelScalar(out val);
        return val * 100f;
    }

    public static void SetVol(float percent) {
        var epv = GetVolume();
        epv.SetMasterVolumeLevelScalar(percent / 100f, Guid.Empty);
    }

    public static void SetMute(bool mute) {
        var epv = GetVolume();
        epv.SetMute(mute, Guid.Empty);
    }

    public static bool GetMute() {
        var epv = GetVolume();
        bool mute;
        epv.GetMute(out mute);
        return mute;
    }
}
"@

$act = '${action}'
switch ($act) {
    "get_volume" {
        $v = [AudioCtrl]::GetVol()
        $m = [AudioCtrl]::GetMute()
        Write-Output "$([math]::Round($v)),$m"
    }
    "set_volume" {
        [AudioCtrl]::SetVol(${volumePercent ?? 50})
        Write-Output "Volume set to ${volumePercent}%"
    }
    "mute" {
        [AudioCtrl]::SetMute($true)
        Write-Output "Audio muted"
    }
    "unmute" {
        [AudioCtrl]::SetMute($false)
        Write-Output "Audio unmuted"
    }
}
`;

  try {
    const b64 = Buffer.from(psScript, "utf16le").toString("base64");
    const out = execSync(`powershell.exe -NoProfile -NonInteractive -EncodedCommand ${b64}`, {
      encoding: "utf-8"
    }).trim();

    return {
      content: [
        {
          type: "text",
          text: out
        }
      ]
    };
  } catch (err: any) {
    throw new Error(`Audio control failed: ${err.message}`);
  }
}
