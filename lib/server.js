import { spawn, execSync } from 'child_process';
import { spinner } from '@clack/prompts';

let n8nProcess = null;

function killGhostProcess() {
  try {
    if (process.platform === 'win32') {
      execSync('for /f "tokens=5" %a in (\'netstat -aon ^| findstr :5678\') do taskkill /F /T /PID %a', { stdio: 'ignore', shell: 'cmd.exe' });
    } else {
      execSync('lsof -t -i:5678 | xargs kill -9', { stdio: 'ignore' });
    }
  } catch (e) { }
}

export async function bootN8n() {
  killGhostProcess();
  n8nProcess = spawn('npx', ['n8n'], { stdio: ['ignore', 'pipe', 'pipe'], shell: true });
  
  let isReady = false;
  n8nProcess.stderr.on('data', (data) => {
    if (!isReady) {
      const errorString = data.toString();
      if (!errorString.includes('Python') && !errorString.includes('license')) {
        // Silently capture errors during boot
      }
    }
  });

  const s = spinner();
  s.start('Booting n8n engine...');

  while (!isReady) {
    try {
      const res = await fetch('http://localhost:5678/');
      if (res.ok) {
        isReady = true;
        s.stop('n8n engine is ready!');
        break;
      }
    } catch (e) {}
    await new Promise(r => setTimeout(r, 1000));
  }
}

export function killN8n() {
  if (n8nProcess) {
    n8nProcess.kill('SIGINT');
  }
}
