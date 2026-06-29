const { execSync } = require('child_process');
const fs = require('fs');
const path = require('path');

const WORKFLOWS_DIR = path.join(__dirname, 'workflows');

console.log('Starting n8n workflow seeding...');

try {
  const files = fs.readdirSync(WORKFLOWS_DIR).filter(f => f.endsWith('.json'));

  for (const file of files) {
    const filePath = path.join(WORKFLOWS_DIR, file);
    console.log(`Importing ${file}...`);
    execSync(`npx n8n import:workflow --input="${filePath}"`, { stdio: ['pipe', 'pipe', 'inherit'] });
  }

  console.log('Successfully imported all workflows.');
  console.log('Run `npm run dev` to start the server.');

} catch (err) {
  console.error('Setup failed. Ensure n8n is stopped before running this script.', err.message);
  process.exit(1);
}
