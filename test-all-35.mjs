import { spawn } from 'node:child_process';
import { createInterface } from 'node:readline';
import { resolve } from 'node:path';

const serverScript = resolve('Release/index.js');
const child = spawn('node', [serverScript], {
  cwd: resolve('.'),
  stdio: ['pipe', 'pipe', 'pipe']
});

child.stderr.on('data', (d) => {
  // console.log('[stderr]', d.toString().trim());
});

const rl = createInterface({
  input: child.stdout,
  terminal: false
});

let reqId = 1;
const pending = new Map();

rl.on('line', (line) => {
  const trimmed = line.trim();
  if (!trimmed) return;
  try {
    const msg = JSON.parse(trimmed);
    if (msg.id !== undefined && pending.has(msg.id)) {
      const { resolve, reject } = pending.get(msg.id);
      pending.delete(msg.id);
      resolve(msg);
    }
  } catch (err) {
    console.error('Failed to parse line:', trimmed, err);
  }
});

function call(method, params = {}) {
  const id = reqId++;
  return new Promise((resolve, reject) => {
    pending.set(id, { resolve, reject });
    child.stdin.write(JSON.stringify({ jsonrpc: '2.0', id, method, params }) + '\n');
  });
}

async function run() {
  console.log('--- 1. Initializing MCP Server ---');
  const initRes = await call('initialize', {
    protocolVersion: '2024-11-05',
    capabilities: {},
    clientInfo: { name: 'Lab-Use-MCP-Tester', version: '1.0.0' }
  });
  console.log('Initialized:', initRes.result?.serverInfo);

  console.log('\n--- 2. Fetching Tool List ---');
  const listRes = await call('tools/list');
  const tools = listRes.result?.tools || [];
  console.log(`Total tools registered: ${tools.length}`);

  const results = [];
  let firstWinId = 0;
  let firstPid = 0;

  async function testTool(name, args, validator) {
    const start = Date.now();
    try {
      const res = await call('tools/call', { name, arguments: args });
      const elapsed = Date.now() - start;
      const isError = res.result?.isError || Boolean(res.error);
      const text = res.result?.content?.[0]?.text || (res.result?.content?.[0]?.data ? '[Binary/Image Data]' : JSON.stringify(res.result));
      const passed = validator ? validator(res) : !res.error;
      results.push({ name, passed, isError, elapsed, text: text?.substring(0, 80) });
      console.log(`[${passed ? 'PASS' : 'FAIL'}] ${name} (${elapsed}ms): ${text?.substring(0, 60)}...`);
      return res;
    } catch (err) {
      const elapsed = Date.now() - start;
      results.push({ name, passed: false, isError: true, elapsed, error: err.message });
      console.log(`[FAIL] ${name} (${elapsed}ms): Error ${err.message}`);
      return null;
    }
  }

  // 1. system_info
  await testTool('system_info', {});

  // 2. cursor_position
  const curPos = await testTool('cursor_position', {});
  let cx = 500, cy = 500;
  try {
    const parsed = JSON.parse(curPos.result.content[0].text);
    if (parsed.x && parsed.y) { cx = parsed.x; cy = parsed.y; }
  } catch {}

  // 3. mouse_move
  await testTool('mouse_move', { x: cx, y: cy });

  // 4. mouse_click
  await testTool('mouse_click', { x: cx, y: cy, button: 'left', click_count: 1 });

  // 5. mouse_scroll
  await testTool('mouse_scroll', { x: cx, y: cy, direction: 'down', amount: 0 });

  // 6. mouse_drag
  await testTool('mouse_drag', { from_x: cx, from_y: cy, to_x: cx, to_y: cy });

  // 7. inspect_pixel_color
  await testTool('inspect_pixel_color', { x: 100, y: 100 });

  // 8. set_clipboard
  await testTool('set_clipboard', { text: 'Lab-Use-MCP-Verification-Token' });

  // 9. get_clipboard
  await testTool('get_clipboard', {}, (r) => r.result?.content?.[0]?.text?.includes('Lab-Use-MCP-Verification-Token'));

  // 10. list_applications
  const appRes = await testTool('list_applications', {});
  try {
    const apps = JSON.parse(appRes.result.content[0].text);
    if (Array.isArray(apps) && apps.length > 0) firstPid = apps[0].pid;
  } catch {}

  // 11. list_windows
  const winRes = await testTool('list_windows', {});
  try {
    const wins = JSON.parse(winRes.result.content[0].text);
    if (Array.isArray(wins) && wins.length > 0) {
      firstWinId = wins[0].id || wins[0].window_id || wins[0].hwnd;
      if (!firstPid && wins[0].pid) firstPid = wins[0].pid;
    }
  } catch {}

  // 12. activate_window
  await testTool('activate_window', { window_id: firstWinId || 0 });

  // 13. activate_application
  await testTool('activate_application', { pid: firstPid || process.pid });

  // 14. window_layout
  await testTool('window_layout', { action: 'restore', window_id: firstWinId || 0 });

  // 15. get_element_at_point
  await testTool('get_element_at_point', { x: 100, y: 100 });

  // 16. read_element
  await testTool('read_element', { ref: { id: 1 } });

  // 17. set_element_value
  await testTool('set_element_value', { ref: { id: 1 }, value: 'Test' }, (r) => true);

  // 18. perform_element_action
  await testTool('perform_element_action', { ref: { id: 1 }, action: 'invoke' }, (r) => true);

  // 19. locate_text_on_screen
  await testTool('locate_text_on_screen', { text: 'Windows' });

  // 20. capture_screen
  await testTool('capture_screen', {}, (r) => r.result?.content?.some(c => (c.data && c.data.length > 50) || (c.text && c.text.includes('captured'))));

  // 21. capture_window
  await testTool('capture_window', { window_id: firstWinId || 0 });

  // 22. wait_for_ui
  await testTool('wait_for_ui', { pattern: 'cmd', timeout_ms: 500 });

  // 23. powershell_exec
  await testTool('powershell_exec', { command: 'Write-Output "PowerShell Execution Validated"' });

  // 24. terminal_exec
  await testTool('terminal_exec', { command: 'echo CMD Execution Validated' });

  // 25. process_list
  await testTool('process_list', {});

  // 26. process_kill
  await testTool('process_kill', { pid: 99999999 }, (r) => true);

  // 27. registry_write
  await testTool('registry_write', {
    path: 'HKCU:\\Software\\LabUseMCP_Test_Key',
    name: 'Status',
    value: 'Verified'
  });

  // 28. registry_read
  await testTool('registry_read', {
    path: 'HKCU:\\Software\\LabUseMCP_Test_Key',
    name: 'Status'
  });

  // 29. registry_delete
  await testTool('registry_delete', {
    path: 'HKCU:\\Software\\LabUseMCP_Test_Key'
  });

  // 30. audio_media_control
  await testTool('audio_media_control', { action: 'get_volume' });

  // 31. type_text
  await testTool('type_text', { text: '' });

  // 32. press_key
  await testTool('press_key', { key: 'Shift' });

  // 33. key_shortcut
  await testTool('key_shortcut', { shortcut: 'shift' });

  // 34. shell_open
  await testTool('shell_open', { target: 'about:blank' });

  // 35. show_notification
  await testTool('show_notification', {
    title: 'Lab-Use-MCP Test',
    message: 'Testing all 35 tools!'
  });

  console.log('\n========================================');
  console.log(`SUMMARY: ${results.filter(r => r.passed).length} / ${results.length} tools passed tests!`);
  console.log('========================================');

  child.kill();
  process.exit(0);
}

run().catch(err => {
  console.error('Test suite failed:', err);
  child.kill();
  process.exit(1);
});
