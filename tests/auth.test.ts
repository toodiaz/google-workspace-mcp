import { describe, it, expect, vi, beforeEach, afterEach } from 'vitest';
import * as path from 'path';
import * as os from 'os';

// Mock @google-cloud/local-auth
vi.mock('@google-cloud/local-auth', () => ({
  authenticate: vi.fn(),
}));

// Mock googleapis
vi.mock('googleapis', () => ({
  google: {
    auth: {
      GoogleAuth: vi.fn().mockImplementation(() => ({
        getClient: vi.fn().mockResolvedValue({ type: 'service_account' }),
      })),
      fromJSON: vi.fn().mockReturnValue({ type: 'authorized_user' }),
    },
  },
}));

// Mock fs module so we can control existsSync / readFileSync per test
vi.mock('fs', async (importOriginal) => {
  const actual = await importOriginal<typeof import('fs')>();
  return {
    ...actual,
    existsSync: vi.fn(actual.existsSync),
    readFileSync: vi.fn(actual.readFileSync),
    mkdirSync: vi.fn(actual.mkdirSync),
    writeFileSync: vi.fn(actual.writeFileSync),
  };
});

describe('getAuthClient', () => {
  const originalEnv = process.env;

  beforeEach(() => {
    process.env = { ...originalEnv };
    vi.clearAllMocks();
    vi.resetModules();
  });

  afterEach(() => {
    process.env = originalEnv;
  });

  it('uses Service Account when GOOGLE_SERVICE_ACCOUNT_KEY env var is set to a JSON string', async () => {
    process.env.GOOGLE_SERVICE_ACCOUNT_KEY = JSON.stringify({ type: 'service_account', project_id: 'test' });
    const { getAuthClient } = await import('../src/auth');
    const client = await getAuthClient();
    expect(client).toEqual({ type: 'service_account' });
  });

  it('uses OAuth2 from saved token when token file exists', async () => {
    delete process.env.GOOGLE_SERVICE_ACCOUNT_KEY;
    const tokenDir = path.join(os.homedir(), '.google-workspace-mcp');
    const tokenPath = path.join(tokenDir, 'token.json');

    const fs = await import('fs');
    vi.mocked(fs.existsSync).mockImplementation((p) => p === tokenPath);
    vi.mocked(fs.readFileSync).mockImplementation(() =>
      JSON.stringify({ type: 'authorized_user', client_id: 'x', client_secret: 'y', refresh_token: 'z' })
    );

    const { getAuthClient } = await import('../src/auth');
    const client = await getAuthClient();
    expect(client).toEqual({ type: 'authorized_user' });
  });
});
