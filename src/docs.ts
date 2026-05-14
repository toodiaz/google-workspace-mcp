import { google } from 'googleapis';
import { docs_v1 } from 'googleapis';

function extractText(doc: docs_v1.Schema$Document): string {
  return (doc.body?.content ?? [])
    .flatMap((el) => el.paragraph?.elements ?? [])
    .map((el) => el.textRun?.content ?? '')
    .join('');
}

function getDocEndIndex(doc: docs_v1.Schema$Document): number {
  const content = doc.body?.content ?? [];
  const last = content[content.length - 1];
  return (last?.endIndex ?? 1) - 1;
}

export const docsTools = [
  {
    name: 'docs_create',
    description: 'Create a new Google Document',
    inputSchema: {
      type: 'object',
      properties: {
        title: { type: 'string' },
        content: { type: 'string', description: 'Initial text content (optional)' },
      },
      required: ['title'],
    },
  },
  {
    name: 'docs_get_content',
    description: 'Read the full text content of a Google Document',
    inputSchema: {
      type: 'object',
      properties: { documentId: { type: 'string' } },
      required: ['documentId'],
    },
  },
  {
    name: 'docs_append_text',
    description: 'Append text at the end of a Google Document',
    inputSchema: {
      type: 'object',
      properties: {
        documentId: { type: 'string' },
        text: { type: 'string' },
      },
      required: ['documentId', 'text'],
    },
  },
  {
    name: 'docs_replace_text',
    description: 'Find and replace all occurrences of text in a document',
    inputSchema: {
      type: 'object',
      properties: {
        documentId: { type: 'string' },
        find: { type: 'string' },
        replace: { type: 'string' },
      },
      required: ['documentId', 'find', 'replace'],
    },
  },
  {
    name: 'docs_insert_text',
    description: 'Insert text at a specific character index in a document',
    inputSchema: {
      type: 'object',
      properties: {
        documentId: { type: 'string' },
        text: { type: 'string' },
        index: { type: 'number', description: 'Character index to insert at (1 = start)' },
      },
      required: ['documentId', 'text', 'index'],
    },
  },
  {
    name: 'docs_clear_content',
    description: 'Remove all content from a Google Document',
    inputSchema: {
      type: 'object',
      properties: { documentId: { type: 'string' } },
      required: ['documentId'],
    },
  },
  {
    name: 'docs_export',
    description: 'Export a Google Document as a file (pdf, docx, txt, html)',
    inputSchema: {
      type: 'object',
      properties: {
        documentId: { type: 'string' },
        format: { type: 'string', enum: ['pdf', 'docx', 'txt', 'html'] },
      },
      required: ['documentId', 'format'],
    },
  },
];

const EXPORT_MIME: Record<string, string> = {
  pdf: 'application/pdf',
  docx: 'application/vnd.openxmlformats-officedocument.wordprocessingml.document',
  txt: 'text/plain',
  html: 'text/html',
};

export async function handleDocsTool(
  name: string,
  args: Record<string, any>,
  auth: any
): Promise<{ content: Array<{ type: string; text: string }>; isError?: boolean }> {
  const docsClient = google.docs({ version: 'v1', auth });
  const driveClient = google.drive({ version: 'v3', auth });

  try {
    switch (name) {
      case 'docs_create': {
        const res = await docsClient.documents.create({ requestBody: { title: args.title } });
        const docId = res.data.documentId!;
        if (args.content) {
          await docsClient.documents.batchUpdate({
            documentId: docId,
            requestBody: { requests: [{ insertText: { location: { index: 1 }, text: args.content } }] },
          });
        }
        return { content: [{ type: 'text', text: `Document created: "${res.data.title}" (${docId})` }] };
      }

      case 'docs_get_content': {
        const res = await docsClient.documents.get({ documentId: args.documentId });
        const text = extractText(res.data);
        return { content: [{ type: 'text', text }] };
      }

      case 'docs_append_text': {
        const res = await docsClient.documents.get({ documentId: args.documentId });
        const endIndex = getDocEndIndex(res.data);
        await docsClient.documents.batchUpdate({
          documentId: args.documentId,
          requestBody: { requests: [{ insertText: { location: { index: endIndex }, text: args.text } }] },
        });
        return { content: [{ type: 'text', text: 'Text appended successfully' }] };
      }

      case 'docs_replace_text': {
        await docsClient.documents.batchUpdate({
          documentId: args.documentId,
          requestBody: {
            requests: [{
              replaceAllText: {
                containsText: { text: args.find, matchCase: true },
                replaceText: args.replace,
              },
            }],
          },
        });
        return { content: [{ type: 'text', text: `Replaced all occurrences of "${args.find}" with "${args.replace}"` }] };
      }

      case 'docs_insert_text': {
        await docsClient.documents.batchUpdate({
          documentId: args.documentId,
          requestBody: { requests: [{ insertText: { location: { index: args.index }, text: args.text } }] },
        });
        return { content: [{ type: 'text', text: `Text inserted at index ${args.index}` }] };
      }

      case 'docs_clear_content': {
        const res = await docsClient.documents.get({ documentId: args.documentId });
        const endIndex = getDocEndIndex(res.data);
        if (endIndex > 1) {
          await docsClient.documents.batchUpdate({
            documentId: args.documentId,
            requestBody: {
              requests: [{ deleteContentRange: { range: { startIndex: 1, endIndex } } }],
            },
          });
        }
        return { content: [{ type: 'text', text: 'Document content cleared' }] };
      }

      case 'docs_export': {
        const mimeType = EXPORT_MIME[args.format];
        const res = await driveClient.files.export(
          { fileId: args.documentId, mimeType },
          { responseType: 'arraybuffer' }
        );
        const base64 = Buffer.from(res.data as ArrayBuffer).toString('base64');
        return { content: [{ type: 'text', text: `Exported as base64 (${args.format}): ${base64.substring(0, 100)}...` }] };
      }

      default:
        return { content: [{ type: 'text', text: `Unknown Docs tool: ${name}` }], isError: true };
    }
  } catch (err: any) {
    return { content: [{ type: 'text', text: `Docs error: ${err.message}` }], isError: true };
  }
}
