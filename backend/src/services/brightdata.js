import { request } from 'undici';
import { config } from '../config.js';

const { apiKey, datasetId, base } = config.brightData;

const authHeaders = () => {
  if (!apiKey) throw new Error('BRIGHTDATA_API_KEY not set');
  return {
    'Authorization': `Bearer ${apiKey}`,
    'Content-Type': 'application/json',
  };
};

export async function triggerScrape(urlObjects) {
  const url = `${base}/trigger?dataset_id=${datasetId}&include_errors=true`;
  const { statusCode, body } = await request(url, {
    method: 'POST',
    headers: authHeaders(),
    body: JSON.stringify(urlObjects),
  });
  const text = await body.text();
  if (statusCode >= 300) throw new Error(`BD trigger ${statusCode}: ${text}`);
  const json = JSON.parse(text);
  if (!json.snapshot_id) throw new Error(`BD trigger missing snapshot_id: ${text}`);
  return json.snapshot_id;
}

export async function getProgress(snapshotId) {
  const url = `${base}/progress/${snapshotId}`;
  const { statusCode, body } = await request(url, {
    headers: authHeaders(),
  });
  const text = await body.text();
  if (statusCode >= 300) throw new Error(`BD progress ${statusCode}: ${text}`);
  return JSON.parse(text);
}

export async function getSnapshot(snapshotId) {
  const url = `${base}/snapshot/${snapshotId}?format=json`;
  const { statusCode, body } = await request(url, {
    headers: authHeaders(),
  });
  const text = await body.text();
  if (statusCode >= 300) throw new Error(`BD snapshot ${statusCode}: ${text}`);
  return JSON.parse(text);
}
