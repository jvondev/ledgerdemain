#!/usr/bin/env node

import fs from 'fs';
import path from 'path';
import { fileURLToPath } from 'url';
import { intro, outro } from '@clack/prompts';
import pc from 'picocolors';

import { showBranding, renderDashboardMenu, startKeyboardListener } from '../lib/ui.js';
import { bootN8n, killN8n } from '../lib/server.js';
import { runWizard } from '../lib/setup.js';
import { applyConfiguration, syncWorkflows } from '../lib/sync.js';

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);
const ENV_PATH = path.join(__dirname, '..', '.env');
const WORKFLOWS_DIR = path.join(__dirname, '..', 'workflows');

function loadEnv() {
  if (fs.existsSync(ENV_PATH)) {
    const envFile = fs.readFileSync(ENV_PATH, 'utf8');
    envFile.split('\n').forEach(line => {
      const match = line.match(/^([^=]+)=(.*)$/);
      if (match) {
        process.env[match[1].trim()] = match[2].trim();
      }
    });
  }
}

async function main() {
  console.clear();
  showBranding();
  loadEnv();

  const command = process.argv[2] || 'setup'; 

  if (command === 'dev') {
    intro(`${pc.bgBlue(pc.white(' Ledgerdemain Dev Server '))} ${pc.gray('v1.0.0')}`);
    
    let apiKey = process.env.N8N_API_KEY;
    if (!apiKey) {
      console.log(pc.red('\n[!] No API Key found in .env. Please run `npx ledgerdemain` to run the setup wizard first.\n'));
      process.exit(1);
    }

    await bootN8n();
    await syncWorkflows(apiKey, WORKFLOWS_DIR);
    
    outro(`✨ Server Online! Head over to ${pc.cyan('http://localhost:5678')}`);
    renderDashboardMenu();
    startKeyboardListener(
      async () => {
        await syncWorkflows(apiKey, WORKFLOWS_DIR);
        renderDashboardMenu();
      },
      () => {
        console.log('\n[!] Stopping server...');
        killN8n();
        process.exit(0);
      }
    );

  } else if (command === 'setup') {
    intro(`${pc.bgBlue(pc.white(' Ledgerdemain Setup Wizard '))} ${pc.gray('v1.0.0')}`);
    
    await bootN8n(); 
    
    const setupData = await runWizard(process.env.N8N_API_KEY);
    const apiKey = setupData.apiKey;
    
    if (!process.env.N8N_API_KEY) {
      fs.appendFileSync(ENV_PATH, `\nN8N_API_KEY=${apiKey}\n`);
      process.env.N8N_API_KEY = apiKey;
    }

    await applyConfiguration(apiKey, setupData);
    await syncWorkflows(apiKey, WORKFLOWS_DIR, setupData);
    
    outro(`✨ Setup Complete! Head over to ${pc.cyan('http://localhost:5678')} to see your configured workflows.`);
    
    renderDashboardMenu();
    startKeyboardListener(
      async () => {
        await syncWorkflows(apiKey, WORKFLOWS_DIR);
        renderDashboardMenu();
      },
      () => {
        console.log('\n[!] Stopping server...');
        killN8n();
        process.exit(0);
      }
    );
  }
}

main().catch(e => {
  console.error(e);
  killN8n();
  process.exit(1);
});
