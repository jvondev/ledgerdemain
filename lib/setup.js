import { text, select, multiselect, note } from '@clack/prompts';
import pc from 'picocolors';
import { handleCancel } from './ui.js';

const CORE_FEATURES = [
  { id: 'ingestion', label: 'Ingestion', options: ['gmail', 'outlook', 'mailgun'] },
  { id: 'extraction', label: 'Extraction', options: ['openai', 'anthropic'] },
  { id: 'ledger', label: 'Ledger Sync', options: ['xero', 'quickbooks'] }
];

export const PLUGIN_FEATURES = [
  { id: 'fraud', label: 'Fraud & Compliance', configKey: 'config.enable_fraud_check', options: ['middesk'] },
  { id: 'hitl', label: 'HITL (Manual Review)', configKey: 'config.enable_hitl', options: ['slack'] },
  { id: 'esignature', label: 'E-Signatures', configKey: 'config.enable_esignature', options: ['docusign'] },
  { id: 'payments', label: 'Payments', configKey: 'config.enable_payments', options: ['stripe'] }
];

const PROVIDER_CREDENTIAL_TYPES = {
  gmail: 'gmailOAuth2Api',
  outlook: 'microsoftOAuth2Api',
  mailgun: 'mailgunApi',
  openai: 'openAiApi',
  anthropic: 'anthropicApi',
  xero: 'xeroOAuth2Api',
  quickbooks: 'quickbooksOAuth2Api',
  middesk: 'middeskApi',
  slack: 'slackApi',
  docusign: 'docusignOAuth2Api',
  stripe: 'stripeApi'
};

export async function runWizard(existingApiKey) {
  let apiKey = existingApiKey;
  
  if (!apiKey) {
    note(
      `1. Go to http://localhost:5678 -> Settings -> n8n API (NOT License Key)\n2. Click "Create an API Key" (Choose "No Expiration")`,
      'n8n API Key Required'
    );
    apiKey = handleCancel(await text({
      message: 'Paste your n8n API Key:',
      validate(value) {
        if (value.length === 0) return 'API Key is required!';
      }
    }));
  }

  const activePlugins = handleCancel(await multiselect({
    message: 'Which optional plugins do you want to enable?',
    options: PLUGIN_FEATURES.map(p => ({ value: p.id, label: p.label })),
    required: false
  }));

  const selectedProviders = {};
  
  for (const feature of CORE_FEATURES) {
    selectedProviders[feature.id] = handleCancel(await multiselect({
      message: `Select provider(s) for ${pc.cyan(feature.label)}:`,
      options: feature.options.map(o => ({ value: o, label: o.charAt(0).toUpperCase() + o.slice(1) })),
      required: true
    }));
  }
  
  for (const pluginId of activePlugins) {
    const feature = PLUGIN_FEATURES.find(p => p.id === pluginId);
    selectedProviders[feature.id] = handleCancel(await multiselect({
      message: `Select provider(s) for ${pc.cyan(feature.label)}:`,
      options: feature.options.map(o => ({ value: o, label: o.charAt(0).toUpperCase() + o.slice(1) })),
      required: true
    }));
  }

  const credentialsToCreate = [];
  const allPickedProviders = new Set();
  for (const providers of Object.values(selectedProviders)) {
    providers.forEach(p => allPickedProviders.add(p));
  }

  for (const provider of allPickedProviders) {
    const credType = PROVIDER_CREDENTIAL_TYPES[provider];
    const authChoice = handleCancel(await select({
      message: `How do you want to authenticate ${pc.magenta(provider)}?`,
      options: [
        { value: 'oauth', label: `OAuth 2.0 via n8n (Recommended)` },
        { value: 'cli', label: `Enter API Key here in CLI` },
        { value: 'skip', label: `Skip (I will configure it later)` }
      ]
    }));

    if (authChoice === 'oauth') {
      note(
        `1. Open http://localhost:5678/credentials\n2. Click "Add Credential"\n3. Search for "${provider}" and complete OAuth flow.`,
        `${provider} Setup Guide`
      );
    } else if (authChoice === 'cli') {
      const key = handleCancel(await text({
        message: `Enter API Key for ${provider}:`
      }));
      credentialsToCreate.push({
        name: `${provider.charAt(0).toUpperCase() + provider.slice(1)} account`,
        type: credType,
        data: { apiKey: key } 
      });
    }
  }

  return { apiKey, activePlugins, selectedProviders, credentialsToCreate };
}
