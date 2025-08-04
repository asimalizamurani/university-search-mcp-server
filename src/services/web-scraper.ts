import axios from 'axios';
import * as cheerio from 'cheerio';

export class WebScraperService {
  private readonly timeout: number;

  constructor(timeout: number = 10000) {
    this.timeout = timeout;
  }

  async scrapeUniversityPage(url: string): Promise<string> {
    try {
      const response = await axios.get(url, {
        timeout: this.timeout,
        headers: {
          'User-Agent': 'Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36'
        }
      });

      const $ = cheerio.load(response.data);
      
      // Remove script and style elements
      $('script, style').remove();
      
      // Extract text content
      const textContent = $('body').text();
      
      // Clean up whitespace
      return textContent.replace(/\s+/g, ' ').trim();
    } catch (error) {
      console.error('Error scraping university page:', error);
      return '';
    }
  }

  async findAdmissionDates(content: string): Promise<{start?: string, deadline?: string}> {
    const dates: {start?: string, deadline?: string} = {};
    
    // Simple date extraction patterns
    const startPatterns = [
      /application\s+opens?\s+on\s+([^.]+)/i,
      /applications?\s+start\s+([^.]+)/i,
      /admission\s+opens?\s+([^.]+)/i
    ];
    
    const deadlinePatterns = [
      /application\s+deadline\s+([^.]+)/i,
      /applications?\s+close\s+([^.]+)/i,
      /deadline\s+([^.]+)/i
    ];
    
    for (const pattern of startPatterns) {
      const match = content.match(pattern);
      if (match) {
        dates.start = match[1].trim();
        break;
      }
    }
    
    for (const pattern of deadlinePatterns) {
      const match = content.match(pattern);
      if (match) {
        dates.deadline = match[1].trim();
        break;
      }
    }
    
    return dates;
  }
}