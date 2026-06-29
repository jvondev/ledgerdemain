const fs = require('fs');
const path = require('path');
const readline = require('readline');

const API_BASE = 'http://localhost:5678/api/v1/workflows';
const WORKFLOWS_DIR = path.join(__dirname, 'workflows');

function loadEnv() {
  try {
    const envPath = path.join(__dirname, '.env');
    if (!fs.existsSync(envPath)) return;

    const envFile = fs.readFileSync(envPath, 'utf8');
    envFile.split('\n').forEach(line => {
      const match = line.match(/^([^=]+)=(.*)$/);
      if (match) process.env[match[1].trim()] = match[2].trim();
    });
  } catch (e) {
    console.error('[Error] Could not read .env:', e.message);
  }
}

const rl = readline.createInterface({
  input: process.stdin,
  output: process.stdout
});

async function askForApiKey() {
  console.log('\n[Setup] No local API Key found in .env');
  console.log('1. Go to http://localhost:5678 -> Settings -> n8n API (NOT License Key)');
  console.log('2. Click "Create an API Key" (Choose "No Expiration")');

  return new Promise(resolve => {
    rl.question('\n3. Paste your new API Key here: ', (answer) => {
      const key = answer.trim();
      if (!key) {
        console.log('Error: No key provided. Exiting.');
        process.exit(1);
      }
      fs.appendFileSync(path.join(__dirname, '.env'), `\nN8N_API_KEY=${key}\n`);
      process.env.N8N_API_KEY = key;
      console.log('Success: Saved securely to .env\n');
      resolve();
    });
  });
}

async function upsertWorkflow(apiKey, file, workflowJson) {
  const parsed = JSON.parse(workflowJson);
  const targetName = parsed.name;

  // Strip immutable fields so n8n doesn't reject the payload
  delete parsed.id;
  delete parsed.createdAt;
  delete parsed.updatedAt;
  delete parsed.tags;

  // Fetch existing workflows to match by name
  let existingId = null;
  try {
    const listRes = await fetch(API_BASE, {
      headers: { 'X-N8N-API-KEY': apiKey }
    });
    if (listRes.ok) {
      const data = await listRes.json();
      const existing = (data.data || []).find(w => w.name === targetName);
      if (existing) existingId = existing.id;
    }
  } catch (e) { }

  const method = existingId ? 'PUT' : 'POST';
  const url = existingId ? `${API_BASE}/${existingId}` : API_BASE;

  const res = await fetch(url, {
    method,
    headers: {
      'X-N8N-API-KEY': apiKey,
      'Content-Type': 'application/json'
    },
    body: JSON.stringify(parsed)
  });

  if (res.ok) {
    return true;
  } else {
    const errorBody = await res.text();
    console.log(`\n[✗] Failed to deploy ${file}: ${res.status} - ${errorBody}`);
    return false;
  }
}

async function main() {
  loadEnv();

  if (!process.env.N8N_API_KEY) {
    await askForApiKey();
  }

  console.log('\nSynchronizing modules to database...');

  // Reverse the array so the App is uploaded last (placing it at the top of the "Recently Updated" list)
  const files = fs.readdirSync(WORKFLOWS_DIR).filter(f => f.endsWith('.json')).reverse();
  let successCount = 0;
  
  for (let i = 0; i < files.length; i++) {
    const file = files[i];
    const content = fs.readFileSync(path.join(WORKFLOWS_DIR, file), 'utf8');
    const parsed = JSON.parse(content);
    
    const success = await upsertWorkflow(process.env.N8N_API_KEY, file, content);
    if (success) {
      const isLast = i === files.length - 1;
      console.log(`  ${isLast ? '└─' : '├─'} ${parsed.name}`);
      successCount++;
    }
  }

  if (successCount === files.length) {
    console.log(`\n[✓] All ${successCount} modules successfully deployed.`);
  }

  process.exit(0);
}

main();
