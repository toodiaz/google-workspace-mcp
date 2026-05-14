import { describe, it, expect, vi, beforeEach } from 'vitest';

const mockFilesList = vi.fn();
const mockFilesGet = vi.fn();
const mockFilesCreate = vi.fn();
const mockFilesUpdate = vi.fn();
const mockFilesDelete = vi.fn();
const mockPermissionsCreate = vi.fn();

vi.mock('googleapis', () => ({
  google: {
    drive: vi.fn(() => ({
      files: {
        list: mockFilesList,
        get: mockFilesGet,
        create: mockFilesCreate,
        update: mockFilesUpdate,
        delete: mockFilesDelete,
      },
      permissions: { create: mockPermissionsCreate },
    })),
  },
}));

const mockAuth = {};

describe('Drive tools', () => {
  beforeEach(() => vi.clearAllMocks());

  it('drive_list_files calls files.list with correct params', async () => {
    mockFilesList.mockResolvedValue({ data: { files: [{ id: '1', name: 'test.doc' }] } });
    const { handleDriveTool } = await import('../src/drive');
    const result = await handleDriveTool('drive_list_files', { pageSize: 10 }, mockAuth);
    expect(mockFilesList).toHaveBeenCalledWith(expect.objectContaining({ pageSize: 10 }));
    expect(result.content[0].text).toContain('test.doc');
  });

  it('drive_search_files searches by name', async () => {
    mockFilesList.mockResolvedValue({ data: { files: [{ id: '2', name: 'report.pdf' }] } });
    const { handleDriveTool } = await import('../src/drive');
    const result = await handleDriveTool('drive_search_files', { query: 'report' }, mockAuth);
    expect(mockFilesList).toHaveBeenCalledWith(expect.objectContaining({ q: expect.stringContaining('report') }));
    expect(result.content[0].text).toContain('report.pdf');
  });

  it('drive_create_folder creates folder with correct mimeType', async () => {
    mockFilesCreate.mockResolvedValue({ data: { id: '3', name: 'MyFolder' } });
    const { handleDriveTool } = await import('../src/drive');
    await handleDriveTool('drive_create_folder', { name: 'MyFolder' }, mockAuth);
    expect(mockFilesCreate).toHaveBeenCalledWith(expect.objectContaining({
      requestBody: expect.objectContaining({ mimeType: 'application/vnd.google-apps.folder' }),
    }));
  });

  it('drive_delete_file calls files.delete', async () => {
    mockFilesDelete.mockResolvedValue({ data: {} });
    const { handleDriveTool } = await import('../src/drive');
    const result = await handleDriveTool('drive_delete_file', { fileId: 'abc123' }, mockAuth);
    expect(mockFilesDelete).toHaveBeenCalledWith({ fileId: 'abc123' });
    expect(result.content[0].text).toContain('deleted');
  });

  it('drive_share_file creates permission', async () => {
    mockPermissionsCreate.mockResolvedValue({ data: { id: 'perm1' } });
    const { handleDriveTool } = await import('../src/drive');
    await handleDriveTool('drive_share_file', { fileId: 'f1', email: 'user@test.com', role: 'writer' }, mockAuth);
    expect(mockPermissionsCreate).toHaveBeenCalledWith(expect.objectContaining({
      fileId: 'f1',
      requestBody: { role: 'writer', type: 'user', emailAddress: 'user@test.com' },
    }));
  });
});
