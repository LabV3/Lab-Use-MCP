# Lab-Use-MCP Agent Instructions & Best Practices

## Overview
Lab-Use-MCP provides 35 native Windows computer use tools. Use them to interact with the Windows desktop, inspect UI elements, control windows, run scripts, and automate workflows.

## Key Rules & Best Practices:
1. **Prefer UI Automation over Pixel Guessing:**
   - Use `list_windows` and `get_element_at_point` or `locate_text_on_screen` before blindly clicking coordinates.
   - For text fields, `set_element_value` is faster and more reliable than typing.
2. **Handle Race Conditions:**
   - When launching an application or opening a dialog, use `wait_for_ui` to ensure the window has appeared before sending keyboard/mouse inputs.
3. **Capture Options:**
   - `capture_screen`: Full desktop vision.
   - `capture_window`: Targeted window capture.
   - `inspect_pixel_color`: Lightweight single-pixel color checks (great for status dots, progress, or theme verification without 4MB image overhead).
4. **Execution:**
   - `powershell_exec` and `terminal_exec` support `background: true` for long-running processes (dev servers, builds, watchers).
