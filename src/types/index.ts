export interface UniversityInfo {
  name: string;
  country: string;
  website: string;
  admissionPageUrl?: string;
}

export interface AdmissionInfo {
  university: string;
  program: string;
  applicationStart: string;
  applicationDeadline: string;
  requirements: string[];
  tuitionFee?: string;
  scholarships?: string[];
  contactInfo?: string;
  lastUpdated: string;
}

export interface SearchResult {
  universities: UniversityInfo[];
  admissions: AdmissionInfo[];
  searchQuery: string;
  timestamp: string;
}

export interface GeminiSearchRequest {
  query: string;
  maxResults?: number;
  country?: string;
  programType?: string;
}