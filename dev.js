const { spawn, execSync } = require('child_process');

// Auto-Kill any ghost process currently hogging Port 5678
try {
  if (process.platform === 'win32') {
    execSync('for /f "tokens=5" %a in (\'netstat -aon ^| findstr :5678\') do taskkill /F /T /PID %a', { stdio: 'ignore', shell: 'cmd.exe' });
  } else {
    execSync('lsof -t -i:5678 | xargs kill -9', { stdio: 'ignore' });
  }
} catch (e) { }

const ASCII_ART = `
█     █████ ████   ███  █████ ████  ████  █████ █   █ ███  ███  █   █   
█░    █░░░░░█░░░█ █ ░░░ █░░░░░█░░░█ █░░░█ █░░░░░██ ██░ █░░█ ░░█ ██  █░  
█░░   ████░░█░░░█░█░ ██░████░░████░░█░░░█░████░░█░█ █░░█░░█████░█░█ █░░ 
█░░   █░░░░ █░░ █░█░░ █░█░░░░ █░░█░ █░░ █░█░░░░ █░░░█░░█░░█░░░█░█░░██░░ 
█████ █████░████ ░░███ ░█████░█░░░█░████ ░█████░█░░ █░███░█░░░█░█░░ █░░ 
 ░░░░░ ░░░░░ ░░░░ ░ ░░░ ░░░░░░ ░░  ░ ░░░░ ░░░░░░ ░░  ░░░░░ ░░  ░░░░  ░░ 
  ░░░░░ ░░░░░ ░░░░   ░░░  ░░░░░ ░   ░ ░░░░  ░░░░░ ░   ░ ░░░ ░   ░ ░   ░ 
`;

function printGradient(text) {
  const lines = text.split('\n');

  // Rich, solid gradient (Rich Green to Royal Blue)
  const rStart = 0, gStart = 190, bStart = 60; // Rich Green
  const rEnd = 10, gEnd = 110, bEnd = 230;     // Royal Blue

  lines.forEach(line => {
    if (!line) return;
    let coloredLine = '';
    for (let i = 0; i < line.length; i++) {
      const ratio = line.length > 1 ? i / (line.length - 1) : 1;
      const r = Math.round(rStart + (rEnd - rStart) * ratio);
      const g = Math.round(gStart + (gEnd - gStart) * ratio);
      const b = Math.round(bStart + (bEnd - bStart) * ratio);
      coloredLine += `\x1b[38;2;${r};${g};${b}m${line[i]}\x1b[0m`;
    }
    console.log(coloredLine);
  });
}

printGradient(ASCII_ART);

// Professional, right-aligned, clickable ANSI hyperlink
const githubUrl = "https://github.com/jvondev"; // Change to your actual GitHub URL
const linkText = "by JVON DEV";
const pad = " ".repeat(60); // perfectly aligns to the right edge of the ASCII art
console.log(`${pad}\x1b[90m\x1b]8;;${githubUrl}\x1b\\${linkText}\x1b]8;;\x1b\\\x1b[0m\n`);

console.log('Starting Ledgerdemain Development Server...\n');

const n8nProcess = spawn('npx', ['n8n'], {
  stdio: ['ignore', 'pipe', 'pipe'],
  shell: true
});

let isReady = false;
let outputBuffer = '';

n8nProcess.stdout.on('data', (data) => {
  outputBuffer += data.toString();
});

n8nProcess.stderr.on('data', (data) => {
  if (!isReady) {
    const errorString = data.toString();
    if (!errorString.includes('Python') && !errorString.includes('license')) {
      process.stdout.write(errorString);
    }
  }
});

n8nProcess.on('close', (code) => {
  if (!isReady) {
    console.log(`\n[✗] n8n failed to start (Exit Code: ${code}).`);
    console.log('--- n8n Raw Output Logs ---');
    console.log(outputBuffer);
    console.log('---------------------------');
    process.exit(code);
  }
});

const stdin = process.stdin;

function renderDashboardMenu() {
  console.log('\n=============================================================');
  console.log('                 🚀 LEDGERDEMAIN IS ONLINE');
  console.log('=============================================================');
  console.log('  🔗 Dashboard : http://localhost:5678');
  console.log('  🔄 Reload    : Press [ R ]');
  console.log('  ⏹️  Quit      : Press [ Q ]');
  console.log('=============================================================\n');
}

function runPush() {
  stdin.setRawMode(false);
  stdin.pause();

  const pushProcess = spawn('node', ['push.js'], { stdio: 'inherit', shell: true });

  pushProcess.on('close', (code) => {
    stdin.resume();
    stdin.setRawMode(true);
    renderDashboardMenu();
  });
}

// Decoupled Spinner for smooth 60fps animation
async function waitForN8n() {
  const frames = ['⠋', '⠙', '⠹', '⠸', '⠼', '⠴', '⠦', '⠧', '⠇', '⠏'];
  let i = 0;

  const spinnerInterval = setInterval(() => {
    process.stdout.write(`\rBooting n8n engine \x1b[36m${frames[i]}\x1b[0m   `);
    i = (i + 1) % frames.length;
  }, 80);

  while (!isReady) {
    try {
      const res = await fetch('http://localhost:5678/');
      if (res.ok) {
        isReady = true;
        clearInterval(spinnerInterval);
        process.stdout.write('\r\x1b[K'); // clear the line
        runPush();
        break;
      }
    } catch (e) {
      // Let it loop and fetch again
    }
    await new Promise(r => setTimeout(r, 1000));
  }
}

waitForN8n();

stdin.setRawMode(true);
stdin.resume();
stdin.setEncoding('utf8');

stdin.on('data', function (key) {
  if (key === '\u0003' || key.toLowerCase() === 'q') {
    console.log('\n[!] Stopping server...');
    n8nProcess.kill('SIGINT');
    process.exit();
  }

  if (key.toLowerCase() === 'r') {
    if (!isReady) {
      console.log('\n[!] Engine is not ready yet, please wait.\n');
      return;
    }
    runPush();
  }
});
