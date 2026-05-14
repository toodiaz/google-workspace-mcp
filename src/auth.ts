import { google } from 'googleapis';
import { authenticate } from '@google-cloud/local-auth';
import * as fs from 'fs';
import * as path from 'path';
import * as os from 'os';

const SCOPES = [
  'https://www.googleapis.com/auth/drive',
  'https://www.googleapis.com/auth/documents',
  'https://www.googleapis.com/auth/spreadsheets',
  'https://www.googleapis.com/auth/gmail.modify',
];

const TOKEN_DIR = path.join(os.homedir(), '.google-workspace-mcp');
const TOKEN_PATH = path.join(TOKEN_DIR, 'token.json');
const CREDENTIALS_PATH = path.join(process.cwd(), 'credentials.json');

export async function getAuthClient(): Promise<any> {
  const saKey = process.env.GOOGLE_SERVICE_ACCOUNT_KEY;

  if (saKey) {
    // Service Account: env var is either a file path (.json) or raw JSON string
    const isFilePath = saKey.trim().endsWith('.json') && !saKey.trim().startsWith('{');
    return new google.auth.GoogleAuth({
      ...(isFilePath ? { keyFile: saKey } : { credentials: JSON.parse(saKey) }),
      scopes: SCOPES,
    });
  }

  // OAuth2: use saved token if it exists
  if (fs.existsSync(TOKEN_PATH)) {
    const saved = JSON.parse(fs.readFileSync(TOKEN_PATH, 'utf8'));
    return google.auth.fromJSON(saved);
  }

  // OAuth2: first-time browser flow
  const client = await authenticate({ scopes: SCOPES, keyfilePath: CREDENTIALS_PATH });

  // Save token for next runs
  if (client.credentials && client.credentials.refresh_token) {
    const creds = JSON.parse(fs.readFileSync(CREDENTIALS_PATH, 'utf8'));
    const key = creds.installed || creds.web;
    const payload = JSON.stringify({
      type: 'authorized_user',
      client_id: key.client_id,
      client_secret: key.client_secret,
      refresh_token: client.credentials.refresh_token,
    });
    if (!fs.existsSync(TOKEN_DIR)) fs.mkdirSync(TOKEN_DIR, { recursive: true });
    fs.writeFileSync(TOKEN_PATH, payload);
  }

  return client;
}
