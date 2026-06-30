import { isCancel, cancel } from '@clack/prompts';

export const ASCII_ART = `
█     █████ ████   ███  █████ ████  ████  █████ █   █  ███  ███ █   █   
█░    █░░░░░█░░░█ █ ░░░ █░░░░░█░░░█ █░░░█ █░░░░░██ ██░█ ░░█  █░░██  █░  
█░░   ████░░█░░░█░█░ ██░████░░████░░█░░░█░████░░█░█ █░█████░ █░░█░█ █░░ 
█░░   █░░░░ █░░ █░█░░ █░█░░░░ █░░█░ █░░ █░█░░░░ █░░░█░█░░░█░░█░░█░░██░░ 
█████ █████░████ ░░███ ░█████░█░░░█░████ ░█████░█░░ █░█░░░█░███░█░░ █░░ 
 ░░░░░ ░░░░░ ░░░░ ░ ░░░ ░░░░░░ ░░  ░ ░░░░ ░░░░░░ ░░  ░░░░  ░░░░░ ░░  ░░ 
  ░░░░░ ░░░░░ ░░░░   ░░░  ░░░░░ ░   ░ ░░░░  ░░░░░ ░   ░ ░   ░ ░░░ ░   ░ 
`;

export function printGradient(text) {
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

export function showBranding() {
  printGradient(ASCII_ART);

  const githubUrl = "https://github.com/jvondev"; 
  const linkText = "by JVON DEV";
  const pad = " ".repeat(60); 
  console.log(`${pad}\x1b[90m\x1b]8;;${githubUrl}\x1b\\${linkText}\x1b]8;;\x1b\\\x1b[0m\n`);
}

export const handleCancel = (val) => {
  if (isCancel(val)) {
    cancel('Setup cancelled.');
    process.exit(0);
  }
  return val;
};

export function renderDashboardMenu() {
  console.log('\n=============================================================');
  console.log('                 🚀 LEDGERDEMAIN IS ONLINE');
  console.log('=============================================================');
  console.log('  🔗 Dashboard : http://localhost:5678');
  console.log('  🔄 Reload    : Press [ R ]');
  console.log('  ⏹️  Quit      : Press [ Q ]');
  console.log('=============================================================\n');
}

export function startKeyboardListener(onReload, onQuit) {
  const stdin = process.stdin;
  stdin.setRawMode(true);
  stdin.resume();
  stdin.setEncoding('utf8');

  stdin.on('data', async function (key) {
    if (key === '\u0003' || key.toLowerCase() === 'q') {
      onQuit();
    }

    if (key.toLowerCase() === 'r') {
      console.log();
      stdin.setRawMode(false);
      stdin.pause();
      
      await onReload();
      
      stdin.resume();
      stdin.setRawMode(true);
    }
  });
}
