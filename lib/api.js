import fs from 'fs';
import path from 'path';

const API_BASE = 'http://localhost:5678/api/v1';

export async function upsertWorkflow(apiKey, parsedWorkflow) {
  const targetName = parsedWorkflow.name;

  delete parsedWorkflow.id;
  delete parsedWorkflow.createdAt;
  delete parsedWorkflow.updatedAt;
  delete parsedWorkflow.tags;

  let existingId = null;
  try {
    const listRes = await fetch(`${API_BASE}/workflows`, {
      headers: { 'X-N8N-API-KEY': apiKey },
      signal: AbortSignal.timeout(100000)
    });
    if (listRes.ok) {
      const data = await listRes.json();
      const existing = (data.data || []).find(w => w.name === targetName);
      if (existing) existingId = existing.id;
    }
  } catch (e) { }

  const method = existingId ? 'PUT' : 'POST';
  const url = existingId ? `${API_BASE}/workflows/${existingId}` : `${API_BASE}/workflows`;

  let res;
  try {
    res = await fetch(url, {
      method,
      headers: {
        'X-N8N-API-KEY': apiKey,
        'Content-Type': 'application/json'
      },
      signal: AbortSignal.timeout(100000),
      body: JSON.stringify(parsedWorkflow)
    });
  } catch (e) {
    return { success: false, error: 'Connection failed. Is n8n running?' };
  }

  if (res.ok) {
    return { success: true };
  } else {
    const errorBody = await res.text();
    return { success: false, error: `${res.status} - ${errorBody}` };
  }
}

export async function createCredential(apiKey, name, type, data) {
  const url = `${API_BASE}/credentials`;

  try {
    const listRes = await fetch(url, {
      headers: { 'X-N8N-API-KEY': apiKey },
      signal: AbortSignal.timeout(100000)
    });
    if (listRes.ok) {
      const listData = await listRes.json();
      const existing = (listData.data || []).find(c => c.name === name);
      if (existing) {
        const updateRes = await fetch(`${url}/${existing.id}`, {
          method: 'PUT',
          headers: {
            'X-N8N-API-KEY': apiKey,
            'Content-Type': 'application/json'
          },
          signal: AbortSignal.timeout(100000),
          body: JSON.stringify({
            name,
            type,
            data
          })
        });
        if (updateRes.ok) return { success: true, action: 'updated' };
        else return { success: false, error: await updateRes.text() };
      }
    }
  } catch (e) { }

  let createRes;
  try {
    createRes = await fetch(url, {
      method: 'POST',
      headers: {
        'X-N8N-API-KEY': apiKey,
        'Content-Type': 'application/json'
      },
      signal: AbortSignal.timeout(100000),
      body: JSON.stringify({
        name,
        type,
        data
      })
    });
  } catch (e) {
    return { success: false, error: 'Connection failed. Is n8n running?' };
  }

  if (createRes.ok) {
    return { success: true, action: 'created' };
  } else {
    return { success: false, error: await createRes.text() };
  }
}
