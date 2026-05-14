import { google } from 'googleapis';

// helper to escape Drive query string values
function escapeDriveQuery(value: string): string {
  return value.replace(/\\/g, '\\\\').replace(/'/g, "\\'");
}

export const driveTools = [
  {
    name: 'drive_list_files',
    description: 'List files in Google Drive with optional filters',
    inputSchema: {
      type: 'object',
      properties: {
        folderId: { type: 'string', description: 'Parent folder ID (omit for root)' },
        mimeType: { type: 'string', description: 'Filter by MIME type' },
        pageSize: { type: 'number', description: 'Max results (default 20)' },
      },
    },
  },
  {
    name: 'drive_search_files',
    description: 'Search files in Google Drive by name or content',
    inputSchema: {
      type: 'object',
      properties: {
        query: { type: 'string', description: 'Search term' },
        pageSize: { type: 'number', description: 'Max results (default 20)' },
      },
      required: ['query'],
    },
  },
  {
    name: 'drive_get_file',
    description: 'Get metadata for a specific file',
    inputSchema: {
      type: 'object',
      properties: { fileId: { type: 'string' } },
      required: ['fileId'],
    },
  },
  {
    name: 'drive_create_folder',
    description: 'Create a new folder in Google Drive',
    inputSchema: {
      type: 'object',
      properties: {
        name: { type: 'string' },
        parentId: { type: 'string', description: 'Parent folder ID (omit for root)' },
      },
      required: ['name'],
    },
  },
  {
    name: 'drive_move_file',
    description: 'Move a file to a different folder',
    inputSchema: {
      type: 'object',
      properties: {
        fileId: { type: 'string' },
        newParentId: { type: 'string' },
      },
      required: ['fileId', 'newParentId'],
    },
  },
  {
    name: 'drive_rename_file',
    description: 'Rename a file',
    inputSchema: {
      type: 'object',
      properties: {
        fileId: { type: 'string' },
        newName: { type: 'string' },
      },
      required: ['fileId', 'newName'],
    },
  },
  {
    name: 'drive_delete_file',
    description: 'Permanently delete a file',
    inputSchema: {
      type: 'object',
      properties: { fileId: { type: 'string' } },
      required: ['fileId'],
    },
  },
  {
    name: 'drive_share_file',
    description: 'Share a file with a user',
    inputSchema: {
      type: 'object',
      properties: {
        fileId: { type: 'string' },
        email: { type: 'string' },
        role: { type: 'string', enum: ['reader', 'writer', 'owner'], description: 'Permission role' },
      },
      required: ['fileId', 'email', 'role'],
    },
  },
];

export async function handleDriveTool(
  name: string,
  args: Record<string, any>,
  auth: any
): Promise<{ content: Array<{ type: string; text: string }>; isError?: boolean }> {
  const drive = google.drive({ version: 'v3', auth });

  try {
    switch (name) {
      case 'drive_list_files': {
        const parts: string[] = ['trashed = false'];
        if (args.folderId) parts.push(`'${escapeDriveQuery(args.folderId)}' in parents`);
        if (args.mimeType) parts.push(`mimeType = '${escapeDriveQuery(args.mimeType)}'`);
        const res = await drive.files.list({
          q: parts.join(' and '),
          pageSize: args.pageSize ?? 20,
          fields: 'files(id, name, mimeType, modifiedTime, size)',
        });
        const files = res.data.files ?? [];
        return { content: [{ type: 'text', text: JSON.stringify(files, null, 2) }] };
      }

      case 'drive_search_files': {
        const res = await drive.files.list({
          q: `name contains '${escapeDriveQuery(args.query)}' and trashed = false`,
          pageSize: args.pageSize ?? 20,
          fields: 'files(id, name, mimeType, modifiedTime)',
        });
        return { content: [{ type: 'text', text: JSON.stringify(res.data.files ?? [], null, 2) }] };
      }

      case 'drive_get_file': {
        const res = await drive.files.get({ fileId: args.fileId, fields: '*' });
        return { content: [{ type: 'text', text: JSON.stringify(res.data, null, 2) }] };
      }

      case 'drive_create_folder': {
        const res = await drive.files.create({
          requestBody: {
            name: args.name,
            mimeType: 'application/vnd.google-apps.folder',
            ...(args.parentId ? { parents: [args.parentId] } : {}),
          },
          fields: 'id, name',
        });
        return { content: [{ type: 'text', text: `Folder created: ${res.data.name} (${res.data.id})` }] };
      }

      case 'drive_move_file': {
        const file = await drive.files.get({ fileId: args.fileId, fields: 'parents' });
        const prevParents = (file.data.parents ?? []).join(',');
        await drive.files.update({
          fileId: args.fileId,
          addParents: args.newParentId,
          removeParents: prevParents,
          fields: 'id, parents',
        });
        return { content: [{ type: 'text', text: `File ${args.fileId} moved to ${args.newParentId}` }] };
      }

      case 'drive_rename_file': {
        await drive.files.update({ fileId: args.fileId, requestBody: { name: args.newName } });
        return { content: [{ type: 'text', text: `File renamed to "${args.newName}"` }] };
      }

      case 'drive_delete_file': {
        await drive.files.delete({ fileId: args.fileId });
        return { content: [{ type: 'text', text: `File ${args.fileId} deleted` }] };
      }

      case 'drive_share_file': {
        await drive.permissions.create({
          fileId: args.fileId,
          requestBody: { role: args.role, type: 'user', emailAddress: args.email },
        });
        return { content: [{ type: 'text', text: `Shared ${args.fileId} with ${args.email} as ${args.role}` }] };
      }

      default:
        return { content: [{ type: 'text', text: `Unknown Drive tool: ${name}` }], isError: true };
    }
  } catch (err: any) {
    return { content: [{ type: 'text', text: `Drive error: ${err.message}` }], isError: true };
  }
}
