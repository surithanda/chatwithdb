# AI-Powered Database Search API

A modular Node.js API that uses AI models (OpenAI/Gemini) to convert natural language queries into SQL queries for searching profiles in a MySQL database. The system automatically understands the database schema and generates appropriate queries.

## Features

- **Natural Language to SQL**: Convert plain text queries into SQL queries using AI
- **Automatic Schema Understanding**: Parses database schema from SQL file
- **Multi-AI Provider Support**: Supports OpenAI (default) and Google Gemini
- **API Key Authentication**: Secure API access with API key validation
- **Rate Limiting**: 50 requests per user per 15-minute window
- **Full Profile Data**: Returns complete profile objects with all related data
- **Modular Design**: Each component can be imported and used independently

## Prerequisites

- Node.js (v18 or higher)
- MySQL database (8.0 or higher)
- OpenAI API key or Google Gemini API key

## Installation

1. Clone the repository:
```bash
git clone <repository-url>
cd DB-Talk
```

2. Install dependencies:
```bash
npm install
```

3. Create a `.env` file in the root directory:
```env
# Server Configuration
PORT=3000
NODE_ENV=development

# Database Configuration
DB_HOST=localhost
DB_USER=root
DB_PASSWORD=your_password
DB_NAME=matrimony_services
DB_PORT=3306
DB_ENABLE_CONNECTION=true  # Set to 'false' to disable database connection (query generation only)

# AI Provider Configuration
AI_PROVIDER=openai
OPENAI_API_KEY=your_openai_api_key
OPENAI_MODEL=gpt-4
GEMINI_API_KEY=your_gemini_api_key
GEMINI_MODEL=gemini-pro

# Authentication
API_KEY_HEADER=x-api-key
```

4. Ensure your database is set up with the schema from `database/databse.sql`

5. Create an API client in the `api_clients` table:
```sql
INSERT INTO api_clients (partner_name, api_key, is_active) 
VALUES ('Test Client', 'your-api-key-here', 1);
```

## Usage

### Database Connection Mode

You can control whether the API executes queries against the database or only generates and validates them:

**Query Generation Only (Recommended for Testing):**
- Set `DB_ENABLE_CONNECTION=false` in your `.env` file
- The API will generate SQL queries from natural language and validate them
- No database connection will be established
- Responses will include the generated SQL query without executing it
- Useful for testing query generation before enabling database execution

**Full Mode (Default):**
- Set `DB_ENABLE_CONNECTION=true` or omit the variable (defaults to true)
- The API will generate SQL queries and execute them against the database
- Full database connection and query execution

### Start the Server

```bash
npm start
```

For development with auto-reload:
```bash
npm run dev
```

### API Endpoints

#### POST /api/search

Search profiles using natural language queries.

**Headers:**
- `x-api-key`: Your API key (required)

**Request Body:**
```json
{
  "query": "Looking for male profiles living in USA, having PG/post graduate, age between 29-35 years, having parents and siblings",
  "provider": "openai"  // Optional: "openai" or "gemini"
}
```

**Response:**
```json
{
  "success": true,
  "data": {
    "profiles": [
      {
        "profile_id": 1,
        "account_id": 1,
        "personal": {
          "first_name": "John",
          "last_name": "Doe",
          "gender": 1,
          "birth_date": "1990-01-01",
          "email_id": "john@example.com",
          ...
        },
        "education": [...],
        "employment": [...],
        "family": [...],
        "addresses": [...],
        "photos": [...]
      }
    ],
    "count": 1
  },
  "metadata": {
    "query": "Looking for male profiles...",
    "sql": "SELECT ...",
    "provider": "openai",
    "executionTime": "150ms",
    "timestamp": "2024-01-01T00:00:00.000Z"
  }
}
```

#### GET /health

Health check endpoint (no authentication required).

**Response:**
```json
{
  "success": true,
  "message": "API is healthy",
  "database": "connected",
  "timestamp": "2024-01-01T00:00:00.000Z"
}
```

### Example Queries

1. **Male profiles in USA, age 29-35, with PG degree:**
```json
{
  "query": "Looking for male profiles living in USA, having PG/post graduate, age between 29-35 years, having parents and siblings"
}
```

2. **Female working in USA, born after 1996:**
```json
{
  "query": "Looking for female working in USA, born after 1996 and 2000"
}
```

3. **Profiles with specific education:**
```json
{
  "query": "Find profiles with post graduate education in engineering field"
}
```

## Architecture

### Core Components

1. **Schema Parser** (`src/database/schema-parser.js`)
   - Parses MySQL schema from SQL dump file
   - Extracts table structures, columns, relationships
   - Builds schema metadata for AI prompts

2. **AI Providers** (`src/ai/providers/`)
   - Base provider interface
   - OpenAI provider (default)
   - Gemini provider
   - Factory pattern for provider selection

3. **Query Generator** (`src/query/generator.js`)
   - Builds detailed prompts from schema metadata
   - Uses AI to generate SQL queries
   - Validates and sanitizes generated SQL

4. **Search Service** (`src/services/search-service.js`)
   - Orchestrates schema parsing, AI query generation, and execution
   - Formats response data

5. **API Routes** (`src/routes/search-routes.js`)
   - POST `/api/search` endpoint
   - Request validation
   - Error handling

### Using as a Module

You can import and use the search service in your own code:

```javascript
import { SearchService } from './src/services/search-service.js';

const searchService = new SearchService();
const results = await searchService.search(
  'male profiles in USA, age 29-35, with PG degree'
);

console.log(results);
```

## Configuration

### Environment Variables

| Variable | Description | Default |
|----------|-------------|---------|
| `PORT` | Server port | 3000 |
| `NODE_ENV` | Environment | development |
| `DB_HOST` | Database host | localhost |
| `DB_USER` | Database user | root |
| `DB_PASSWORD` | Database password | (empty) |
| `DB_NAME` | Database name | matrimony_services |
| `DB_PORT` | Database port | 3306 |
| `DB_ENABLE_CONNECTION` | Enable/disable database connection | true |
| `AI_PROVIDER` | AI provider | openai |
| `OPENAI_API_KEY` | OpenAI API key | (required) |
| `OPENAI_MODEL` | OpenAI model | gpt-4 |
| `GEMINI_API_KEY` | Gemini API key | (required if using Gemini) |
| `GEMINI_MODEL` | Gemini model | gemini-pro |
| `API_KEY_HEADER` | API key header name | x-api-key |

### Rate Limiting

- **Limit**: 50 requests per user per 15-minute window
- **Headers**: Rate limit information is included in response headers
  - `X-RateLimit-Limit`: Maximum requests allowed
  - `X-RateLimit-Remaining`: Remaining requests
  - `X-RateLimit-Reset`: Reset time

## Security

- **SQL Injection Prevention**: All generated SQL queries are validated and sanitized
- **API Key Authentication**: All endpoints require valid API keys
- **Rate Limiting**: Prevents abuse with per-user rate limits
- **Input Validation**: All inputs are validated using Joi schemas

## Error Handling

The API returns structured error responses:

```json
{
  "success": false,
  "error": {
    "message": "Error message",
    "type": "Error",
    "code": "ERROR_CODE"
  },
  "timestamp": "2024-01-01T00:00:00.000Z"
}
```

### Common Error Codes

- `MISSING_API_KEY`: API key not provided
- `INVALID_API_KEY`: Invalid or inactive API key
- `VALIDATION_ERROR`: Request validation failed
- `RATE_LIMIT_EXCEEDED`: Rate limit exceeded
- `AI_PROVIDER_NOT_CONFIGURED`: AI provider not configured
- `INVALID_QUERY`: Generated SQL query is invalid
- `SEARCH_ERROR`: General search error

## Development

### Project Structure

```
DB-Talk/
├── src/
│   ├── ai/
│   │   ├── providers/
│   │   │   ├── base-provider.js
│   │   │   ├── openai-provider.js
│   │   │   └── gemini-provider.js
│   │   └── ai-factory.js
│   ├── database/
│   │   ├── connection.js
│   │   └── schema-parser.js
│   ├── query/
│   │   ├── generator.js
│   │   └── validator.js
│   ├── services/
│   │   └── search-service.js
│   ├── routes/
│   │   └── search-routes.js
│   ├── middleware/
│   │   ├── auth.js
│   │   └── rate-limit.js
│   ├── utils/
│   │   └── response-formatter.js
│   └── app.js
├── database/
│   └── databse.sql
├── config/
│   └── config.js
├── package.json
└── README.md
```

## License

ISC

## Support

For issues and questions, please open an issue in the repository.

