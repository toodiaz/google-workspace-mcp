import { describe, it, expect, vi, beforeEach } from 'vitest';

const mockMessagesList = vi.fn();
const mockMessagesSend = vi.fn();
const mockDraftsCreate = vi.fn();
const mockThreadsGet = vi.fn();

vi.mock('googleapis', () => ({
  google: {
    gmail: vi.fn(() => ({
      users: {
        messages: { list: mockMessagesList, send: mockMessagesSend },
        drafts: { create: mockDraftsCreate },
        threads: { get: mockThreadsGet },
      },
    })),
  },
}));

const mockAuth = {};

describe('Gmail tools', () => {
  beforeEach(() => vi.clearAllMocks());

  it('gmail_send sends a message with base64url encoding', async () => {
    mockMessagesSend.mockResolvedValue({ data: { id: 'msg1' } });
    const { handleGmailTool } = await import('../src/gmail');
    const result = await handleGmailTool('gmail_send', {
      to: 'test@example.com',
      subject: 'Hello',
      body: 'World',
    }, mockAuth);
    expect(mockMessagesSend).toHaveBeenCalledWith(expect.objectContaining({
      userId: 'me',
      requestBody: expect.objectContaining({ raw: expect.any(String) }),
    }));
    expect(result.content[0].text).toContain('msg1');
  });

  it('gmail_search lists messages', async () => {
    mockMessagesList.mockResolvedValue({ data: { messages: [{ id: 'm1', threadId: 't1' }], resultSizeEstimate: 1 } });
    const { handleGmailTool } = await import('../src/gmail');
    const result = await handleGmailTool('gmail_search', { query: 'from:boss@work.com', maxResults: 5 }, mockAuth);
    expect(mockMessagesList).toHaveBeenCalledWith({ userId: 'me', q: 'from:boss@work.com', maxResults: 5 });
    expect(result.content[0].text).toContain('m1');
  });

  it('gmail_get_thread retrieves a thread', async () => {
    mockThreadsGet.mockResolvedValue({ data: { id: 't1', messages: [{ id: 'm1', snippet: 'Hello there' }] } });
    const { handleGmailTool } = await import('../src/gmail');
    const result = await handleGmailTool('gmail_get_thread', { threadId: 't1' }, mockAuth);
    expect(mockThreadsGet).toHaveBeenCalledWith({ userId: 'me', id: 't1' });
    expect(result.content[0].text).toContain('Hello there');
  });
});
