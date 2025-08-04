import { spawn } from 'child_process';

interface TestRequest {
  jsonrpc: string;
  id: number;
  method: string;
  params: {
    name: string;
    arguments: {
      query: string;
      maxResults?: number;
      country?: string;
    };
  };
}

// Test the MCP server
const server = spawn('node', ['dist/index.js'], {
  stdio: ['pipe', 'pipe', 'inherit']
});

// Test message
const testRequest: TestRequest = {
  jsonrpc: '2.0',
  id: 1,
  method: 'tools/call',
  params: {
    name: 'search_university_admissions',
    arguments: {
      query: 'computer science universities in USA',
      maxResults: 5
    }
  }
};

// Send test request
server.stdin.write(JSON.stringify(testRequest) + '\n');

// Handle response
server.stdout.on('data', (data: Buffer) => {
  console.log('Response:', data.toString());
});

// Handle errors
// server.stderr.on('data', (data: Buffer) => {
//   console.error('Error:', data.toString());
// });

// Clean up after 30 seconds
setTimeout(() => {
  server.kill();
  process.exit(0);
}, 30000);