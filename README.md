# SW-API-Client (Node.js)

An asynchronous Node.js client for the Serwis Planner API.

## Features

- Asynchronous design using `axios` and `async/await`
- Token-based authentication
- Helper methods for all major API endpoints
- Powerful `SWQueryBuilder` for creating complex queries with filtering, sorting, and field selection
- Automatic pagination handling
- TypeScript support (definitions included)
- Comprehensive error handling

## Installation

First, install the package:

```bash
npm install swapi-client
```

The client uses `dotenv` to manage environment variables for the example. Install it if you want to run the example code directly:

```bash
npm install dotenv
```

## Usage

### Configuration

Create a `.env` file in your project root to store your API credentials:

```env
SW_API_URL=https://your-api-url.com
SW_CLIENT_ID=your_client_id
SW_AUTH_TOKEN=your_auth_token
SW_LOGIN=your_login_email
SW_PASSWORD=your_password
```

### Basic Example

Here is a complete example demonstrating how to log in, fetch data, and use the query builder:

```javascript
const dotenv = require('dotenv');
const { SWApiClient, SWQueryBuilder } = require('swapi-client');

// Load environment variables from .env file
dotenv.config();

async function main() {
  const apiUrl = process.env.SW_API_URL;
  const clientId = process.env.SW_CLIENT_ID;
  const authToken = process.env.SW_AUTH_TOKEN;
  const loginUser = process.env.SW_LOGIN;
  const password = process.env.SW_PASSWORD;

  if (!apiUrl || !clientId || !authToken || !loginUser || !password) {
    console.log('Please set all required environment variables in a .env file.');
    return;
  }

  // Create client instance
  const client = new SWApiClient(apiUrl);

  try {
    // 1. Login to get an authentication token
    console.log('Attempting to log in...');
    const token = await client.login(clientId, authToken, loginUser, password);
    console.log(`Successfully logged in. Token starts with: ${token.substring(0, 10)}...`);

    // 2. Verify the token and get current user info
    const me = await client.getMe();
    const username = me.user?.username || 'Unknown';
    console.log(`Token verified. Logged in as: ${username}`);

    // 3. Example: Get all account companies using the pagination helper
    console.log('Fetching all account companies (with pagination)...');
    const allCompanies = await client.getAllPages(client.getAccountCompanies.bind(client));
    console.log(`Found a total of ${allCompanies.length} companies.`);
    if (allCompanies.length > 0) {
      console.log(`First company: ${allCompanies[0].name || 'Unnamed'}`);
    }

    // 4. Example: Use the SWQueryBuilder to filter, sort, and select fields
    console.log('Fetching filtered companies...');
    const query = new SWQueryBuilder()
      .filter('name', 'STB', 'contains')
      .order('name', 'asc')
      .fields(['id', 'name', 'email'])
      .pageLimit(5);
      
    const filteredCompaniesResponse = await client.getAccountCompanies(query);
    const filteredCompanies = filteredCompaniesResponse.data || [];
    console.log(`Found ${filteredCompanies.length} companies matching the filter.`);
    console.log('Filtered companies:', JSON.stringify(filteredCompanies, null, 2));

    // 5. Example: Get metadata for a module
    console.log('Fetching metadata for the \'products\' module...');
    const productsMeta = await client.getEntityMeta('products');
    const fields = productsMeta.data?.fields || {};
    const fieldEntries = Object.entries(fields).slice(0, 5);
    console.log('Available fields for products (first 5):');
    fieldEntries.forEach(([field, details]) => {
      console.log(`  - ${field}: ${details.label || 'No label'}`);
    });

    // 6. Example: Use forMetadata to get dynamic metadata
    console.log('Fetching metadata for a serviced product with specific attributes...');
    const metaQuery = new SWQueryBuilder().forMetadata({ id: 1, commissionPhase: 1 });
    const servicedProductMeta = await client.getEntityMeta('serviced_products', metaQuery);
    const commissionField = servicedProductMeta.data?.fields?.commission;
    console.log('Metadata for serviced product with for[id]=1 and for[commissionPhase]=1:');
    console.log(JSON.stringify(commissionField, null, 2));

  } catch (error) {
    console.error(`An error occurred: ${error.message}`);
    if (error.cause) {
      console.error('Caused by:', error.cause.message);
    }
  } finally {
    // Clean up the client
    await client.close();
  }
}

main().catch(console.error);
```

## SWQueryBuilder

The `SWQueryBuilder` provides a fluent interface to construct complex query parameters for the API.

| Method                                | Description                                                                                             |
| ------------------------------------- | ------------------------------------------------------------------------------------------------------- |
| `fields(["field1", "field2"])`        | Specifies which fields to include in the response.                                                      |
| `extraFields(["field1"])`            | Includes additional, non-default fields.                                                                |
| `forMetadata({"id": 1})`             | Simulates an object change to retrieve dynamic metadata (uses `for[fieldName]`).                        |
| `order("field", "desc")`              | Sorts the results by a field in a given direction (`asc` or `desc`).                                    |
| `pageLimit(50)`                      | Sets the number of results per page.                                                                    |
| `pageOffset(100)`                    | Sets the starting offset for the results.                                                               |
| `pageNumber(3)`                      | Sets the page number to retrieve.                                                                       |
| `filter("field", "value", "op")`      | Adds a filter condition. Operators: `eq`, `neq`, `gt`, `gte`, `lt`, `lte`, `contains`, `in`, `isNull`, etc. |
| `filterOr({...}, groupIndex)`     | Adds a group of conditions where at least one must be true.                                             |
| `filterAnd({...}, groupIndex)`    | Adds a group of conditions where all must be true.                                                      |
| `filterNested("field.subfield", "value")` | Convenient method for nested filtering using dot notation.                                     |
| `withRelations(true)`                | Includes related objects in the response.                                                               |
| `withEditableSettingsForAction()`    | Retrieves settings related to a specific action.                                                        |
| `lang("en")`                          | Sets the language for the response.                                                                     |
| `build()`                             | Returns the object of query parameters.                                                             |

### Query Builder Examples

```javascript
const { SWQueryBuilder } = require('swapi-client');

// Basic filtering
const query1 = new SWQueryBuilder()
  .filter('name', 'John')
  .filter('age', 18, 'gte')
  .filter('status', null, 'isNotNull');

// Nested filtering
const query2 = new SWQueryBuilder()
  .filter(['attributes', '476'], 'some text', 'hasText')
  .filterNested('metadata.user.id', 123);

// Complex OR filtering
const query3 = new SWQueryBuilder()
  .filterOr({
    name: { like: 'John' },
    ['attributes', '476']: { hasText: 'value' },
    status: 'active'
  });

// Combined query
const query4 = new SWQueryBuilder()
  .fields(['id', 'name', 'email'])
  .filter('active', true)
  .order('created_at', 'desc')
  .pageLimit(25)
  .withRelations(true);
```

## API Methods

The client provides a comprehensive set of methods for interacting with the Serwis Planner API. It includes specific methods for most endpoints as well as generic helpers.

### Generic Helpers

- `getAllPages(paginatedMethod, ...)`: Automatically handles pagination for any list endpoint.
- `getEntityMeta(module, ...)`: Fetches metadata for any module.
- `getEntityAutoselect(module, ...)`: Fetches autoselect data for any module.
- `getEntityHistory(module, ...)`: Fetches history records for any module.
- `getEntityAudit(module, ...)`: Fetches audit records for any module.

### Major Endpoints Covered

- Account Companies
- Account Users
- Products & Serviced Products
- Commissions
- File Uploads
- ODBC Reports
- Email Messages
- PDF Generation
- History and Auditing
- Additional i18n data

Each endpoint has corresponding `get`, `create`, `patch`, and `delete` methods where applicable.

### Authentication Methods

```javascript
// Login with credentials
const token = await client.login(clientId, authToken, login, password);

// Verify current token
const userInfo = await client.verifyToken();

// Get current user information
const me = await client.getMe();
```

### Pagination Helper

```javascript
// Get all products without worrying about pagination
const allProducts = await client.getAllPages(client.getProducts.bind(client));

// Get all users for a specific company with filtering
const query = new SWQueryBuilder().filter('companyId', 123);
const allUsers = await client.getAllPages(
  client.getAccountUsers.bind(client), 
  { queryBuilder: query }
);
```

### File Upload

```javascript
const fs = require('fs');

// Upload a file
const fileBuffer = fs.readFileSync('path/to/file.pdf');
const result = await client.uploadFile(fileBuffer, 'document.pdf', {
  description: 'Important document',
  category: 'contracts'
});
```

## Error Handling

The client uses a custom `SWException` class that provides detailed error information:

```javascript
const { SWException } = require('swapi-client');

try {
  const result = await client.getAccountCompanies();
} catch (error) {
  if (error instanceof SWException) {
    console.error('API Error:', error.message);
    if (error.cause) {
      console.error('Caused by:', error.cause.message);
    }
  } else {
    console.error('Unexpected error:', error);
  }
}
```

## TypeScript Support

The package includes TypeScript definitions. You can use it with full type safety:

```typescript
import { SWApiClient, SWQueryBuilder, SWException } from 'swapi-client';

const client = new SWApiClient('https://api.example.com');
const query = new SWQueryBuilder()
  .filter('name', 'John')
  .pageLimit(10);

const companies = await client.getAccountCompanies(query);
```

## Testing

Run the query builder tests:

```bash
npm test
```

Run the example:

```bash
npm run example
```

## Contributing

1. Fork the repository
2. Create your feature branch (`git checkout -b feature/amazing-feature`)
3. Commit your changes (`git commit -m 'Add some amazing feature'`)
4. Push to the branch (`git push origin feature/amazing-feature`)
5. Open a Pull Request

## License

This project is licensed under the MIT License - see the LICENSE file for details.

## Author

Adrian 'Qwizi' Ciołek <ciolek.adrian@proton.me>

## Related

This is the Node.js port of the original [swapi-client-python](https://github.com/qwizi/swapi-client) library.