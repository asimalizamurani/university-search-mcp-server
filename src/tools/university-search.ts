import { Tool } from '@modelcontextprotocol/sdk/types.js';
import { GeminiService } from '../services/gemini';
import { WebScraperService } from '../services/web-scraper';
import { SearchResult, GeminiSearchRequest } from '../types';

export class UniversitySearchTool {
  private geminiService: GeminiService;
  private webScraperService: WebScraperService;

  constructor(geminiApiKey: string, modelName?: string) {
    this.geminiService = new GeminiService(geminiApiKey, modelName);
    this.webScraperService = new WebScraperService();
  }

  getToolDefinition(): Tool {
    return {
      name: 'search_university_admissions',
      description: 'Search for universities and their undergraduate admission information including application start dates and deadlines',
      inputSchema: {
        type: 'object',
        properties: {
          query: {
            type: 'string',
            description: 'Search query for universities (e.g., "engineering universities in USA", "medical schools in UK")'
          },
          country: {
            type: 'string',
            description: 'Specific country to search in (optional)'
          },
          maxResults: {
            type: 'number',
            description: 'Maximum number of universities to return (default: 10)',
            default: 10
          },
          includeDetailedInfo: {
            type: 'boolean',
            description: 'Whether to fetch detailed admission information (default: true)',
            default: true
          }
        },
        required: ['query']
      }
    };
  }

  async execute(args: any): Promise<SearchResult> {
    const request: GeminiSearchRequest = {
      query: args.query,
      country: args.country,
      maxResults: args.maxResults || 10,
      programType: 'undergraduate'
    };

    try {
      console.log('Searching for universities with query:', request.query);
      
      // Step 1: Search for universities
      const universities = await this.geminiService.searchUniversities(request);
      console.log(`Found ${universities.length} universities`);

      // Step 2: Get detailed admission information if requested
      let admissions = [];
      if (args.includeDetailedInfo !== false) {
        console.log('Fetching detailed admission information...');
        
        for (const university of universities.slice(0, 5)) { // Limit to 5 for performance
          try {
            const admissionInfo = await this.geminiService.getAdmissionInfo(university);
            admissions.push(...admissionInfo);
            
            // Add a small delay to avoid rate limiting
            await this.sleep(1000);
          } catch (error) {
            console.error(`Error getting admission info for ${university.name}:`, error);
          }
        }
      }

      const result: SearchResult = {
        universities,
        admissions,
        searchQuery: request.query,
        timestamp: new Date().toISOString()
      };

      console.log('Search completed successfully');
      return result;
    } catch (error) {
      console.error('Error executing university search:', error);
      throw new Error(`University search failed: ${error}`);
    }
  }

  private sleep(ms: number): Promise<void> {
    return new Promise(resolve => setTimeout(resolve, ms));
  }
}