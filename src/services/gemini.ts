import { GoogleGenerativeAI } from '@google/generative-ai';
import { GeminiSearchRequest, UniversityInfo, AdmissionInfo } from '../types';

export class GeminiService {
  private genAI: GoogleGenerativeAI;
  private model: any;

  constructor(apiKey: string, modelName: string = 'gemini-1.5-flash') {
    this.genAI = new GoogleGenerativeAI(apiKey);
    this.model = this.genAI.getGenerativeModel({ model: modelName });
  }

  async searchUniversities(request: GeminiSearchRequest): Promise<UniversityInfo[]> {
    const prompt = this.buildUniversitySearchPrompt(request);
    
    try {
      const result = await this.model.generateContent(prompt);
      const response = await result.response;
      const text = response.text();
      
      return this.parseUniversityResponse(text);
    } catch (error) {
      console.error('Error searching universities:', error);
      throw new Error('Failed to search universities');
    }
  }

  async getAdmissionInfo(university: UniversityInfo): Promise<AdmissionInfo[]> {
    const prompt = this.buildAdmissionInfoPrompt(university);
    
    try {
      const result = await this.model.generateContent(prompt);
      const response = await result.response;
      const text = response.text();
      
      return this.parseAdmissionResponse(text, university.name);
    } catch (error) {
      console.error('Error getting admission info:', error);
      throw new Error('Failed to get admission information');
    }
  }

  private buildUniversitySearchPrompt(request: GeminiSearchRequest): string {
    return `
Search for universities that match the following criteria:
- Query: ${request.query}
- Country: ${request.country || 'Any'}
- Program Type: ${request.programType || 'Undergraduate'}
- Maximum Results: ${request.maxResults || 10}

Please provide a JSON response with the following structure:
{
  "universities": [
    {
      "name": "University Name",
      "country": "Country",
      "website": "https://university-website.edu",
      "admissionPageUrl": "https://university-website.edu/admissions"
    }
  ]
}

Focus on well-known, accredited universities. Include their official websites and admission pages if available.
`;
  }

  private buildAdmissionInfoPrompt(university: UniversityInfo): string {
    return `
Please provide current undergraduate admission information for ${university.name} in ${university.country}.
Website: ${university.website}

I need the following information in JSON format:
{
  "admissions": [
    {
      "university": "${university.name}",
      "program": "Program Name",
      "applicationStart": "YYYY-MM-DD or description",
      "applicationDeadline": "YYYY-MM-DD or description",
      "requirements": ["requirement1", "requirement2"],
      "tuitionFee": "Fee information",
      "scholarships": ["scholarship1", "scholarship2"],
      "contactInfo": "Contact information",
      "lastUpdated": "Current date"
    }
  ]
}

Provide information for major undergraduate programs. If exact dates are not available, provide typical timeframes (e.g., "Usually opens in September", "Deadline is typically in January").
`;
  }

  private parseUniversityResponse(text: string): UniversityInfo[] {
    try {
      // Clean the response text to extract JSON
      const jsonMatch = text.match(/\{[\s\S]*\}/);
      if (!jsonMatch) {
        throw new Error('No JSON found in response');
      }
      
      const data = JSON.parse(jsonMatch[0]);
      return data.universities || [];
    } catch (error) {
      console.error('Error parsing university response:', error);
      // Fallback parsing logic
      return this.fallbackParseUniversities(text);
    }
  }

  private parseAdmissionResponse(text: string, universityName: string): AdmissionInfo[] {
    try {
      const jsonMatch = text.match(/\{[\s\S]*\}/);
      if (!jsonMatch) {
        throw new Error('No JSON found in response');
      }
      
      const data = JSON.parse(jsonMatch[0]);
      return data.admissions || [];
    } catch (error) {
      console.error('Error parsing admission response:', error);
      return this.fallbackParseAdmissions(text, universityName);
    }
  }

  private fallbackParseUniversities(text: string): UniversityInfo[] {
    // Simple fallback parsing logic
    const universities: UniversityInfo[] = [];
    const lines = text.split('\n');
    
    for (const line of lines) {
      if (line.includes('University') || line.includes('College')) {
        const match = line.match(/([^,]+University[^,]*|[^,]+College[^,]*)/i);
        if (match) {
          universities.push({
            name: match[1].trim(),
            country: 'Unknown',
            website: 'Not available'
          });
        }
      }
    }
    
    return universities.slice(0, 5); // Limit to 5 results
  }

  private fallbackParseAdmissions(text: string, universityName: string): AdmissionInfo[] {
    return [{
      university: universityName,
      program: 'General Undergraduate Programs',
      applicationStart: 'Information not available - please check university website',
      applicationDeadline: 'Information not available - please check university website',
      requirements: ['Please check university website for specific requirements'],
      lastUpdated: new Date().toISOString().split('T')[0]
    }];
  }
}