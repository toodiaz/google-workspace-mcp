import { google } from 'googleapis';

export const sheetsTools = [
  {
    name: 'sheets_create',
    description: 'Create a new Google Spreadsheet',
    inputSchema: {
      type: 'object',
      properties: { title: { type: 'string' } },
      required: ['title'],
    },
  },
  {
    name: 'sheets_read_range',
    description: 'Read values from a range in a spreadsheet (e.g. Sheet1!A1:C10)',
    inputSchema: {
      type: 'object',
      properties: {
        spreadsheetId: { type: 'string' },
        range: { type: 'string', description: 'Range in A1 notation, e.g. Sheet1!A1:C10' },
      },
      required: ['spreadsheetId', 'range'],
    },
  },
  {
    name: 'sheets_write_range',
    description: 'Write values to a range in a spreadsheet',
    inputSchema: {
      type: 'object',
      properties: {
        spreadsheetId: { type: 'string' },
        range: { type: 'string' },
        values: { type: 'array', items: { type: 'array' }, description: '2D array of values' },
      },
      required: ['spreadsheetId', 'range', 'values'],
    },
  },
  {
    name: 'sheets_append_rows',
    description: 'Append rows after the last row with data',
    inputSchema: {
      type: 'object',
      properties: {
        spreadsheetId: { type: 'string' },
        range: { type: 'string', description: 'Sheet name or range, e.g. Sheet1' },
        values: { type: 'array', items: { type: 'array' } },
      },
      required: ['spreadsheetId', 'range', 'values'],
    },
  },
  {
    name: 'sheets_clear_range',
    description: 'Clear all values in a range',
    inputSchema: {
      type: 'object',
      properties: {
        spreadsheetId: { type: 'string' },
        range: { type: 'string' },
      },
      required: ['spreadsheetId', 'range'],
    },
  },
  {
    name: 'sheets_get_sheet_names',
    description: 'List all sheet (tab) names in a spreadsheet',
    inputSchema: {
      type: 'object',
      properties: { spreadsheetId: { type: 'string' } },
      required: ['spreadsheetId'],
    },
  },
];

export async function handleSheetsTool(
  name: string,
  args: Record<string, any>,
  auth: any
): Promise<{ content: Array<{ type: string; text: string }>; isError?: boolean }> {
  const sheets = google.sheets({ version: 'v4', auth });

  try {
    switch (name) {
      case 'sheets_create': {
        const res = await sheets.spreadsheets.create({ requestBody: { properties: { title: args.title } } });
        return { content: [{ type: 'text', text: `Spreadsheet created: "${res.data.properties?.title}" (${res.data.spreadsheetId})` }] };
      }

      case 'sheets_read_range': {
        const res = await sheets.spreadsheets.values.get({ spreadsheetId: args.spreadsheetId, range: args.range });
        return { content: [{ type: 'text', text: JSON.stringify(res.data.values ?? [], null, 2) }] };
      }

      case 'sheets_write_range': {
        await sheets.spreadsheets.values.update({
          spreadsheetId: args.spreadsheetId,
          range: args.range,
          valueInputOption: 'USER_ENTERED',
          requestBody: { values: args.values },
        });
        return { content: [{ type: 'text', text: `Values written to ${args.range}` }] };
      }

      case 'sheets_append_rows': {
        await sheets.spreadsheets.values.append({
          spreadsheetId: args.spreadsheetId,
          range: args.range,
          valueInputOption: 'USER_ENTERED',
          requestBody: { values: args.values },
        });
        return { content: [{ type: 'text', text: `${args.values.length} row(s) appended` }] };
      }

      case 'sheets_clear_range': {
        await sheets.spreadsheets.values.clear({ spreadsheetId: args.spreadsheetId, range: args.range });
        return { content: [{ type: 'text', text: `Range ${args.range} cleared` }] };
      }

      case 'sheets_get_sheet_names': {
        const res = await sheets.spreadsheets.get({
          spreadsheetId: args.spreadsheetId,
          fields: 'sheets.properties.title',
        });
        const names = (res.data.sheets ?? []).map((s) => s.properties?.title);
        return { content: [{ type: 'text', text: JSON.stringify(names) }] };
      }

      default:
        return { content: [{ type: 'text', text: `Unknown Sheets tool: ${name}` }], isError: true };
    }
  } catch (err: any) {
    return { content: [{ type: 'text', text: `Sheets error: ${err.message}` }], isError: true };
  }
}
