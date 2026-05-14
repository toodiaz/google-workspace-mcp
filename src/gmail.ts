import { google } from 'googleapis';

function createRawMessage(to: string, subject: string, body: string, cc?: string, bcc?: string): string {
  const lines = [
    `To: ${to}`,
    `Subject: ${subject}`,
    ...(cc ? [`Cc: ${cc}`] : []),
    ...(bcc ? [`Bcc: ${bcc}`] : []),
    'MIME-Version: 1.0',
    'Content-Type: text/plain; charset=utf-8',
    '',
    body,
  ];
  return Buffer.from(lines.join('\r\n')).toString('base64url');
}

export const gmailTools = [
  {
    name: 'gmail_send',
    description: 'Send an email',
    inputSchema: {
      type: 'object',
      properties: {
        to: { type: 'string' },
        subject: { type: 'string' },
        body: { type: 'string' },
        cc: { type: 'string' },
        bcc: { type: 'string' },
      },
      required: ['to', 'subject', 'body'],
    },
  },
  {
    name: 'gmail_search',
    description: 'Search Gmail messages using Gmail query syntax (e.g. "from:user@example.com")',
    inputSchema: {
      type: 'object',
      properties: {
        query: { type: 'string' },
        maxResults: { type: 'number', description: 'Max messages to return (default 10)' },
      },
      required: ['query'],
    },
  },
  {
    name: 'gmail_get_thread',
    description: 'Read a full email thread by thread ID',
    inputSchema: {
      type: 'object',
      properties: { threadId: { type: 'string' } },
      required: ['threadId'],
    },
  },
  {
    name: 'gmail_create_draft',
    description: 'Create a draft email',
    inputSchema: {
      type: 'object',
      properties: {
        to: { type: 'string' },
        subject: { type: 'string' },
        body: { type: 'string' },
      },
      required: ['to', 'subject', 'body'],
    },
  },
];

export async function handleGmailTool(
  name: string,
  args: Record<string, any>,
  auth: any
): Promise<{ content: Array<{ type: string; text: string }>; isError?: boolean }> {
  const gmail = google.gmail({ version: 'v1', auth });

  try {
    switch (name) {
      case 'gmail_send': {
        const raw = createRawMessage(args.to, args.subject, args.body, args.cc, args.bcc);
        const res = await gmail.users.messages.send({ userId: 'me', requestBody: { raw } });
        return { content: [{ type: 'text', text: `Email sent (message ID: ${res.data.id})` }] };
      }

      case 'gmail_search': {
        const res = await gmail.users.messages.list({
          userId: 'me',
          q: args.query,
          maxResults: args.maxResults ?? 10,
        });
        return { content: [{ type: 'text', text: JSON.stringify(res.data, null, 2) }] };
      }

      case 'gmail_get_thread': {
        const res = await gmail.users.threads.get({ userId: 'me', id: args.threadId });
        return { content: [{ type: 'text', text: JSON.stringify(res.data, null, 2) }] };
      }

      case 'gmail_create_draft': {
        const raw = createRawMessage(args.to, args.subject, args.body);
        const res = await gmail.users.drafts.create({ userId: 'me', requestBody: { message: { raw } } });
        return { content: [{ type: 'text', text: `Draft created (ID: ${res.data.id})` }] };
      }

      default:
        return { content: [{ type: 'text', text: `Unknown Gmail tool: ${name}` }], isError: true };
    }
  } catch (err: any) {
    return { content: [{ type: 'text', text: `Gmail error: ${err.message}` }], isError: true };
  }
}
