import { describe, it, expect, vi, beforeEach } from 'vitest';

const mockDocsCreate = vi.fn();
const mockDocsGet = vi.fn();
const mockDocsBatchUpdate = vi.fn();
const mockDriveExport = vi.fn();

vi.mock('googleapis', () => ({
  google: {
    docs: vi.fn(() => ({
      documents: { create: mockDocsCreate, get: mockDocsGet, batchUpdate: mockDocsBatchUpdate },
    })),
    drive: vi.fn(() => ({
      files: { export: mockDriveExport },
    })),
  },
}));

const mockAuth = {};

describe('Docs tools', () => {
  beforeEach(() => vi.clearAllMocks());

  it('docs_create creates a document', async () => {
    mockDocsCreate.mockResolvedValue({ data: { documentId: 'doc1', title: 'My Doc' } });
    const { handleDocsTool } = await import('../src/docs');
    const result = await handleDocsTool('docs_create', { title: 'My Doc' }, mockAuth);
    expect(mockDocsCreate).toHaveBeenCalledWith({ requestBody: { title: 'My Doc' } });
    expect(result.content[0].text).toContain('doc1');
  });

  it('docs_get_content returns plain text from document', async () => {
    mockDocsGet.mockResolvedValue({
      data: {
        body: {
          content: [
            { paragraph: { elements: [{ textRun: { content: 'Hello World\n' } }] } },
          ],
        },
      },
    });
    const { handleDocsTool } = await import('../src/docs');
    const result = await handleDocsTool('docs_get_content', { documentId: 'doc1' }, mockAuth);
    expect(result.content[0].text).toContain('Hello World');
  });

  it('docs_replace_text calls batchUpdate with replaceAllText', async () => {
    mockDocsBatchUpdate.mockResolvedValue({ data: {} });
    const { handleDocsTool } = await import('../src/docs');
    await handleDocsTool('docs_replace_text', { documentId: 'doc1', find: 'foo', replace: 'bar' }, mockAuth);
    expect(mockDocsBatchUpdate).toHaveBeenCalledWith(expect.objectContaining({
      documentId: 'doc1',
      requestBody: {
        requests: [{ replaceAllText: { containsText: { text: 'foo', matchCase: true }, replaceText: 'bar' } }],
      },
    }));
  });

  it('docs_append_text gets doc then inserts at end', async () => {
    mockDocsGet.mockResolvedValue({
      data: { body: { content: [{ endIndex: 10 }] } },
    });
    mockDocsBatchUpdate.mockResolvedValue({ data: {} });
    const { handleDocsTool } = await import('../src/docs');
    await handleDocsTool('docs_append_text', { documentId: 'doc1', text: 'New text' }, mockAuth);
    expect(mockDocsBatchUpdate).toHaveBeenCalledWith(expect.objectContaining({
      documentId: 'doc1',
      requestBody: {
        requests: [{ insertText: { location: { index: 9 }, text: 'New text' } }],
      },
    }));
  });
});
