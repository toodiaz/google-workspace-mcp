import { Server } from '@modelcontextprotocol/sdk/server/index.js';
import { StdioServerTransport } from '@modelcontextprotocol/sdk/server/stdio.js';
import { CallToolRequestSchema, ListToolsRequestSchema } from '@modelcontextprotocol/sdk/types.js';
import { getAuthClient } from './auth';
import { driveTools, handleDriveTool } from './drive';
import { docsTools, handleDocsTool } from './docs';
import { sheetsTools, handleSheetsTool } from './sheets';
import { gmailTools, handleGmailTool } from './gmail';

const allTools = [...driveTools, ...docsTools, ...sheetsTools, ...gmailTools];

async function main() {
  const auth = await getAuthClient();

  const server = new Server(
    { name: 'google-workspace-mcp', version: '1.0.0' },
    { capabilities: { tools: {} } }
  );

  server.setRequestHandler(ListToolsRequestSchema, async () => ({ tools: allTools }));

  server.setRequestHandler(CallToolRequestSchema, async (request) => {
    const { name, arguments: args = {} } = request.params;

    if (driveTools.some((t) => t.name === name)) {
      return handleDriveTool(name, args as Record<string, any>, auth);
    }
    if (docsTools.some((t) => t.name === name)) {
      return handleDocsTool(name, args as Record<string, any>, auth);
    }
    if (sheetsTools.some((t) => t.name === name)) {
      return handleSheetsTool(name, args as Record<string, any>, auth);
    }
    if (gmailTools.some((t) => t.name === name)) {
      return handleGmailTool(name, args as Record<string, any>, auth);
    }

    return { content: [{ type: 'text', text: `Unknown tool: ${name}` }], isError: true };
  });

  const transport = new StdioServerTransport();
  await server.connect(transport);
  console.error('Google Workspace MCP server running');
}

main().catch((err) => {
  console.error('Fatal error:', err);
  process.exit(1);
});
