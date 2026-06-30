import fs from 'fs';
import path from 'path';
import { spinner } from '@clack/prompts';
import { upsertWorkflow, createCredential } from './api.js';
import { PLUGIN_FEATURES } from './setup.js';

export async function applyConfiguration(apiKey, setupData) {
  const s = spinner();
  s.start('Creating credentials...');
  
  for (const cred of setupData.credentialsToCreate) {
    if (cred.type) {
      const credRes = await createCredential(apiKey, cred.name, cred.type, cred.data);
      if (!credRes.success) {
        s.stop(`Failed to create credential for ${cred.name}: ${credRes.error}`);
        process.exit(1);
      }
    }
  }
  s.stop('Credentials configured successfully!');
}

export async function syncWorkflows(apiKey, workflowsDir, setupData = null) {
  const s = spinner();
  s.start('Synchronizing workflows to n8n database...');
  
  const files = fs.readdirSync(workflowsDir).filter(f => f.endsWith('.json')).reverse();
  for (const file of files) {
    const content = fs.readFileSync(path.join(workflowsDir, file), 'utf8');
    const parsed = JSON.parse(content);

    // On-the-fly modification in memory if this is the main app workflow
    if (file === 'ledgerdemain_app.json' && setupData) {
      const globalConfigNode = parsed.nodes.find(n => n.name === 'Global Config' && n.type === 'n8n-nodes-base.set');
      if (globalConfigNode && globalConfigNode.parameters.assignments) {
        const assignments = globalConfigNode.parameters.assignments.assignments;
        
        PLUGIN_FEATURES.forEach(plugin => {
          const isEnabled = setupData.activePlugins.includes(plugin.id);
          const assign = assignments.find(a => a.name === plugin.configKey);
          if (assign) assign.value = isEnabled;
        });

        for (const [featureId, providers] of Object.entries(setupData.selectedProviders)) {
          const assignKey = `config.providers.${featureId}`;
          const assign = assignments.find(a => a.name === assignKey);
          if (assign) assign.value = providers.join(',');
        }
      }
    }

    const result = await upsertWorkflow(apiKey, parsed);
    if (!result.success) {
      s.stop(`Failed to deploy ${parsed.name}: ${result.error}`);
      process.exit(1);
    }
  }
  s.stop('All modules successfully deployed!');
}
