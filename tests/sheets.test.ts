import { describe, it, expect, vi, beforeEach } from 'vitest';

const mockSpreadsheetCreate = vi.fn();
const mockValuesGet = vi.fn();
const mockValuesUpdate = vi.fn();
const mockValuesAppend = vi.fn();
const mockValuesClear = vi.fn();
const mockSpreadsheetGet = vi.fn();

vi.mock('googleapis', () => ({
  google: {
    sheets: vi.fn(() => ({
      spreadsheets: {
        create: mockSpreadsheetCreate,
        get: mockSpreadsheetGet,
        values: {
          get: mockValuesGet,
          update: mockValuesUpdate,
          append: mockValuesAppend,
          clear: mockValuesClear,
        },
      },
    })),
  },
}));

const mockAuth = {};

describe('Sheets tools', () => {
  beforeEach(() => vi.clearAllMocks());

  it('sheets_create creates a spreadsheet', async () => {
    mockSpreadsheetCreate.mockResolvedValue({ data: { spreadsheetId: 'ss1', properties: { title: 'Budget' } } });
    const { handleSheetsTool } = await import('../src/sheets');
    const result = await handleSheetsTool('sheets_create', { title: 'Budget' }, mockAuth);
    expect(result.content[0].text).toContain('ss1');
  });

  it('sheets_read_range reads values', async () => {
    mockValuesGet.mockResolvedValue({ data: { values: [['A', 'B'], ['1', '2']] } });
    const { handleSheetsTool } = await import('../src/sheets');
    const result = await handleSheetsTool('sheets_read_range', { spreadsheetId: 'ss1', range: 'Sheet1!A1:B2' }, mockAuth);
    expect(result.content[0].text).toContain('A');
    expect(result.content[0].text).toContain('B');
  });

  it('sheets_write_range writes values', async () => {
    mockValuesUpdate.mockResolvedValue({ data: {} });
    const { handleSheetsTool } = await import('../src/sheets');
    await handleSheetsTool('sheets_write_range', {
      spreadsheetId: 'ss1',
      range: 'Sheet1!A1',
      values: [['Hello', 'World']],
    }, mockAuth);
    expect(mockValuesUpdate).toHaveBeenCalledWith(expect.objectContaining({
      valueInputOption: 'USER_ENTERED',
      requestBody: { values: [['Hello', 'World']] },
    }));
  });

  it('sheets_get_sheet_names returns sheet names', async () => {
    mockSpreadsheetGet.mockResolvedValue({
      data: { sheets: [{ properties: { title: 'Sheet1' } }, { properties: { title: 'Data' } }] },
    });
    const { handleSheetsTool } = await import('../src/sheets');
    const result = await handleSheetsTool('sheets_get_sheet_names', { spreadsheetId: 'ss1' }, mockAuth);
    expect(result.content[0].text).toContain('Sheet1');
    expect(result.content[0].text).toContain('Data');
  });
});
