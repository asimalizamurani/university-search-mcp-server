import { Server } from '@modelcontextprotocol/sdk/server/index.js';
import { StdioServerTransport } from '@modelcontextprotocol/sdk/server/stdio.js';
import { CallToolRequestSchema, ListToolsRequestSchema } from '@modelcontextprotocol/sdk/types.js';
import { UniversitySearchTool } from './tools/university-search';
import dotenv from 'dotenv';

// Load environment variables
dotenv.config();

export class UniversityMCPServer {
  private server: Server;
  private universitySearchTool: UniversitySearchTool;

  constructor() {
    this.server = new Server(
      {
        name: 'university-admission-server',
        version: '1.0.0'
      },
      // {
      //   capabilities: {
      //     tools: {}
      //   }
      // }
    );

    const geminiApiKey = process.env.GEMINI_API_KEY;
    if (!geminiApiKey) {
      throw new Error('GEMINI_API_KEY environment variable is required');
    }

    this.universitySearchTool = new UniversitySearchTool(
      geminiApiKey,
      process.env.GEMINI_MODEL
    );

    this.setupHandlers();
  }

  private setupHandlers(): void {
    // Handle tool listing
    this.server.setRequestHandler(ListToolsRequestSchema, async () => {
      return {
        tools: [this.universitySearchTool.getToolDefinition()]
      };
    });

    // Handle tool execution
    this.server.setRequestHandler(CallToolRequestSchema, async (request) => {
      const { name, arguments: args } = request.params;

      if (name === 'search_university_admissions') {
        try {
          const result = await this.universitySearchTool.execute(args);
          return {
            content: [
              {
                type: 'text',
                text: this.formatSearchResult(result)
              }
            ]
          };
        } catch (error) {
          return {
            content: [
              {
                type: 'text',
                // text: `Error: ${error.message}`
                text: `Error: ${error}`
              }
            ],
            isError: true
          };
        }
      }

      throw new Error(`Unknown tool: ${name}`);
    });
  }

  private formatSearchResult(result: any): string {
    let formatted = `# University Search Results\n\n`;
    formatted += `**Search Query:** ${result.searchQuery}\n`;
    formatted += `**Timestamp:** ${result.timestamp}\n`;
    formatted += `**Universities Found:** ${result.universities.length}\n\n`;

    // Format universities
    if (result.universities.length > 0) {
      formatted += `## Universities\n\n`;
      result.universities.forEach((uni: any, index: number) => {
        formatted += `### ${index + 1}. ${uni.name}\n`;
        formatted += `- **Country:** ${uni.country}\n`;
        formatted += `- **Website:** ${uni.website}\n`;
        if (uni.admissionPageUrl) {
          formatted += `- **Admissions Page:** ${uni.admissionPageUrl}\n`;
        }
        formatted += `\n`;
      });
    }

    // Format admission information
    if (result.admissions.length > 0) {
      formatted += `## Admission Information\n\n`;
      result.admissions.forEach((admission: any, index: number) => {
        formatted += `### ${admission.university} - ${admission.program}\n`;
        formatted += `- **Application Start:** ${admission.applicationStart}\n`;
        formatted += `- **Application Deadline:** ${admission.applicationDeadline}\n`;
        
        if (admission.requirements.length > 0) {
          formatted += `- **Requirements:**\n`;
          admission.requirements.forEach((req: string) => {
            formatted += `  - ${req}\n`;
          });
        }
        
        if (admission.tuitionFee) {
          formatted += `- **Tuition Fee:** ${admission.tuitionFee}\n`;
        }
        
        if (admission.scholarships && admission.scholarships.length > 0) {
          formatted += `- **Scholarships:** ${admission.scholarships.join(', ')}\n`;
        }
        
        if (admission.contactInfo) {
          formatted += `- **Contact:** ${admission.contactInfo}\n`;
        }
        
        formatted += `- **Last Updated:** ${admission.lastUpdated}\n\n`;
      });
    }

    return formatted;
  }

  async start(): Promise<void> {
    const transport = new StdioServerTransport();
    await this.server.connect(transport);
    console.error('University MCP Server running on stdio');
  }
}