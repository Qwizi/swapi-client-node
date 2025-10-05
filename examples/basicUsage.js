const dotenv = require('dotenv');
const { SWApiClient, SWQueryBuilder } = require('../src');

// Load environment variables from .env file
dotenv.config();

/**
 * Main function to demonstrate the usage of the SWApiClient.
 */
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
    const test = await client.getCommissionPhases();
    console.log(`Successfully logged in. Token starts with: ${token.substring(0, 10)}...`);

    // 2. Verify the token and get current user info
    const me = await client.getMe();
    const username = me.user?.username || 'Unknown';
    console.log(`Token verified. Logged in as: ${username}`);
    console.log('-'.repeat(30));

    // 3. Example: Get all account companies using the pagination helper
    console.log('Fetching all account companies (with pagination)...');
    const allCompanies = await client.getAllPages(client.getAccountCompanies.bind(client));
    console.log(`Found a total of ${allCompanies.length} companies.`);
    if (allCompanies.length > 0) {
      console.log(`First company: ${allCompanies[0].name || 'Unnamed'}`);
    }
    console.log('-'.repeat(30));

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
    console.log('-'.repeat(30));

    // 5. Example: Get metadata for a module
    console.log('Fetching metadata for the \'products\' module...');
    const productsMeta = await client.getEntityMeta('products');
    const fields = productsMeta.data?.fields || {};
    const fieldEntries = Object.entries(fields).slice(0, 5);
    console.log('Available fields for products (first 5):');
    fieldEntries.forEach(([field, details]) => {
      console.log(`  - ${field}: ${details.label || 'No label'}`);
    });
    console.log('-'.repeat(30));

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

// Run the example if this file is executed directly
if (require.main === module) {
  main().catch(console.error);
}

module.exports = { main };