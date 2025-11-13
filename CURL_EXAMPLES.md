# cURL Examples for DB-Talk API

This document provides practical examples for calling the DB-Talk API using cURL commands.

## Prerequisites

- Server running on `http://localhost:3000` (default)
- Valid API key from the `api_clients` table
- Replace `YOUR_API_KEY` with your actual API key in all examples

## Basic Examples

### 1. Health Check (No Authentication Required)

Check if the API server is running:

```bash
curl -X GET http://localhost:3000/health
```

Expected response:
```json
{
  "success": true,
  "message": "API is healthy",
  "database": "connected",
  "connectionEnabled": true,
  "timestamp": "2024-01-15T10:30:00.000Z"
}
```

### 2. Search API Health Check (No Authentication Required)

```bash
curl -X GET http://localhost:3000/api/search/health
```

### 3. Basic Search Query (OpenAI Provider - Default)

Search for profiles using natural language:

```bash
curl -X POST http://localhost:3000/api/search \
  -H "Content-Type: application/json" \
  -H "x-api-key: YOUR_API_KEY" \
  -d "{\"query\": \"Looking for male profiles living in USA, having PG/post graduate, age between 29-35 years\"}"
```

### 4. Search with Specific AI Provider

Use Gemini provider instead of OpenAI:

```bash
curl -X POST http://localhost:3000/api/search \
  -H "Content-Type: application/json" \
  -H "x-api-key: 12343-7890-56789-012345-67890" \
  -d "{\"query\": \"Find female profiles working in USA, born after 1996\", \"provider\": \"openai\"}"
```

### 5. Search with OpenAI Provider (Explicit)

```bash
curl -X POST http://localhost:3000/api/search \
  -H "Content-Type: application/json" \
  -H "x-api-key: 12343-7890-56789-012345-67890" \
  -d "{\"query\": \"Find profiles with post graduate education in engineering field\", \"provider\": \"openai\"}"
```

## Advanced Examples

### 6. Pretty Print JSON Response

Use `jq` to format the JSON response (if installed):

```bash
curl -X POST http://localhost:3000/api/search \
  -H "Content-Type: application/json" \
  -H "x-api-key: YOUR_API_KEY" \
  -d "{\"query\": \"Looking for male profiles in USA, age 29-35\"}" \
  | jq .
```

### 7. Save Response to File

```bash
curl -X POST http://localhost:3000/api/search \
  -H "Content-Type: application/json" \
  -H "x-api-key: YOUR_API_KEY" \
  -d "{\"query\": \"Find profiles with specific education\"}" \
  -o response.json
```

### 8. Verbose Output (See Headers)

```bash
curl -v -X POST http://localhost:3000/api/search \
  -H "Content-Type: application/json" \
  -H "x-api-key: YOUR_API_KEY" \
  -d "{\"query\": \"Search query here\"}"
```

### 9. Using Query Parameter for API Key (Alternative)

```bash
curl -X POST "http://localhost:3000/api/search?apiKey=YOUR_API_KEY" \
  -H "Content-Type: application/json" \
  -d "{\"query\": \"Your search query here\"}"
```

## Example Queries

### 10. Search by Gender and Location

```bash
curl -X POST http://localhost:3000/api/search \
  -H "Content-Type: application/json" \
  -H "x-api-key: YOUR_API_KEY" \
  -d "{\"query\": \"Find male profiles living in USA\"}"
```

### 11. Search by Age Range

```bash
curl -X POST http://localhost:3000/api/search \
  -H "Content-Type: application/json" \
  -H "x-api-key: YOUR_API_KEY" \
  -d "{\"query\": \"Looking for profiles age between 25 and 30 years\"}"
```

### 12. Search by Education

```bash
curl -X POST http://localhost:3000/api/search \
  -H "Content-Type: application/json" \
  -H "x-api-key: YOUR_API_KEY" \
  -d "{\"query\": \"Find profiles with post graduate degree in computer science\"}"
```

### 13. Complex Search Query

```bash
curl -X POST http://localhost:3000/api/search \
  -H "Content-Type: application/json" \
  -H "x-api-key: YOUR_API_KEY" \
  -d "{\"query\": \"Looking for male profiles living in USA, having PG/post graduate, age between 29-35 years, having parents and siblings\"}"
```

## Testing with Database Connection Disabled

When `DB_ENABLE_CONNECTION=false`, the API will:
- Still require an API key header (for consistency)
- Skip database validation of the API key
- Return the generated SQL without executing it

This allows you to test query generation without a database connection:

```bash
curl -X POST http://localhost:3000/api/search \
  -H "Content-Type: application/json" \
  -H "x-api-key: YOUR_API_KEY" \
  -d "{\"query\": \"Find male profiles in USA\"}"
```

Expected response (when DB connection is disabled):
```json
{
  "success": true,
  "message": "Query generated successfully (database connection disabled)",
  "data": {
    "profiles": [],
    "count": 0
  },
  "metadata": {
    "originalQuery": "Find male profiles in USA",
    "generatedSQL": "SELECT ...",
    "provider": "openai",
    "executionTime": "1234ms",
    "executed": false,
    "note": "Database connection is disabled. Set DB_ENABLE_CONNECTION=true to execute queries."
  }
}
```

## Error Examples

### 14. Missing API Key

```bash
curl -X POST http://localhost:3000/api/search \
  -H "Content-Type: application/json" \
  -d "{\"query\": \"Test query\"}"
```

Expected response:
```json
{
  "success": false,
  "error": {
    "message": "API key is required",
    "code": "MISSING_API_KEY"
  }
}
```

### 15. Invalid API Key

```bash
curl -X POST http://localhost:3000/api/search \
  -H "Content-Type: application/json" \
  -H "x-api-key: invalid-key-123" \
  -d "{\"query\": \"Test query\"}"
```

### 16. Empty Query

```bash
curl -X POST http://localhost:3000/api/search \
  -H "Content-Type: application/json" \
  -H "x-api-key: YOUR_API_KEY" \
  -d "{\"query\": \"\"}"
```

### 17. Missing Query Field

```bash
curl -X POST http://localhost:3000/api/search \
  -H "Content-Type: application/json" \
  -H "x-api-key: YOUR_API_KEY" \
  -d "{}"
```

## Windows PowerShell Examples

If you're using PowerShell on Windows, use these formats:

### Basic Search (PowerShell)

```powershell
curl.exe -X POST http://localhost:3000/api/search `
  -H "Content-Type: application/json" `
  -H "x-api-key: YOUR_API_KEY" `
  -d '{\"query\": \"Find male profiles in USA\"}'
```

### Using Invoke-RestMethod (PowerShell Alternative)

```powershell
$headers = @{
    "Content-Type" = "application/json"
    "x-api-key" = "YOUR_API_KEY"
}

$body = @{
    query = "Find male profiles in USA"
} | ConvertTo-Json

Invoke-RestMethod -Uri "http://localhost:3000/api/search" `
  -Method Post `
  -Headers $headers `
  -Body $body
```

## Rate Limiting

The API has rate limiting (50 requests per 15 minutes per API key). Check the response headers:

```bash
curl -i -X POST http://localhost:3000/api/search \
  -H "Content-Type: application/json" \
  -H "x-api-key: YOUR_API_KEY" \
  -d "{\"query\": \"Test query\"}"
```

Look for these headers in the response:
- `X-RateLimit-Limit`: Maximum requests allowed (50)
- `X-RateLimit-Remaining`: Remaining requests in current window
- `X-RateLimit-Reset`: When the rate limit window resets

## Tips

1. **Replace YOUR_API_KEY**: Always replace `YOUR_API_KEY` with your actual API key from the database
2. **Check Server Status**: Use `/health` endpoint first to verify the server is running
3. **Database Connection**: If you get authentication errors when `DB_ENABLE_CONNECTION=false`, note that authentication requires database access
4. **JSON Escaping**: In bash, use single quotes around the JSON or escape double quotes with `\"`
5. **Pretty Print**: Install `jq` for better JSON formatting: `brew install jq` (Mac) or `apt-get install jq` (Linux)

