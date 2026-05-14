# google-workspace-mcp

MCP server for Google Workspace — 25 tools covering Drive, Docs (with full content editing), Sheets, and Gmail.

## Tools

**Google Drive (8):** `drive_list_files`, `drive_search_files`, `drive_get_file`, `drive_create_folder`, `drive_move_file`, `drive_rename_file`, `drive_delete_file`, `drive_share_file`

**Google Docs (7):** `docs_create`, `docs_get_content`, `docs_append_text`, `docs_replace_text`, `docs_insert_text`, `docs_clear_content`, `docs_export`

**Google Sheets (6):** `sheets_create`, `sheets_read_range`, `sheets_write_range`, `sheets_append_rows`, `sheets_clear_range`, `sheets_get_sheet_names`

**Gmail (4):** `gmail_send`, `gmail_search`, `gmail_get_thread`, `gmail_create_draft`

## Setup

### 1. Google Cloud Project

1. Go to [console.cloud.google.com](https://console.cloud.google.com)
2. Create a project (or use existing)
3. Enable these APIs: Google Drive API, Google Docs API, Google Sheets API, Gmail API
4. Go to **APIs & Services → Credentials**

### 2. Choose Auth Method

#### Option A: OAuth2 (personal use)

1. Create **OAuth 2.0 Client ID** (Desktop app)
2. Download JSON → save as `credentials.json` in project root
3. On first run, browser opens for authorization
4. Token saved to `~/.google-workspace-mcp/token.json`

#### Option B: Service Account (n8n / automation)

1. Create a **Service Account** in Google Cloud Console
2. Download the JSON key file
3. Share your Drive files/folders with the service account email
4. Set env var: `GOOGLE_SERVICE_ACCOUNT_KEY=/path/to/key.json` (or paste JSON directly)

### 3. Install and Build

```bash
npm install
npm run build
```

### 4. Add to Claude Code (`~/.claude/mcp.json`)

**OAuth2:**
```json
{
  "mcpServers": {
    "google-workspace": {
      "command": "node",
      "args": ["/absolute/path/to/google-workspace-mcp/dist/index.js"]
    }
  }
}
```

**Service Account:**
```json
{
  "mcpServers": {
    "google-workspace": {
      "command": "node",
      "args": ["/absolute/path/to/google-workspace-mcp/dist/index.js"],
      "env": {
        "GOOGLE_SERVICE_ACCOUNT_KEY": "/path/to/service-account.json"
      }
    }
  }
}
```

## Required Google OAuth Scopes

```
https://www.googleapis.com/auth/drive
https://www.googleapis.com/auth/documents
https://www.googleapis.com/auth/spreadsheets
https://www.googleapis.com/auth/gmail.modify
```

## Development

```bash
npm run dev      # run without building (uses tsx)
npm test         # run tests
npm run build    # compile to dist/
```
