const { BaseSWApiClient } = require('./baseSWApiClient');
const { SWException } = require('./exceptions');
const { SWQueryBuilder } = require('./queryBuilder');

/**
 * A specialized Serwis Planner API client.
 *
 * This class inherits from the base `BaseSWApiClient` and provides methods
 * for interacting with all major endpoints of the Serwis Planner API.
 */
class SWApiClient extends BaseSWApiClient {
  // =============================================================================
  // AUTHENTICATION
  // =============================================================================
  
  /**
   * Performs a login to the /_/security/login endpoint.
   * This is typically used for interactive logins, not for API key authentication.
   * After a successful login, the token is stored and used for subsequent requests.
   *
   * @param {string} clientId - The client ID for login.
   * @param {string} authToken - The auth token for login.
   * @param {string} login - The username.
   * @param {string} password - The password.
   * @returns {Promise<string>} The authentication token string.
   */
  async login(clientId, authToken, login, password) {
    const data = {
      clientId,
      authToken,
      login,
      password,
    };
    
    const response = await this.post('/_/security/login', { data });
    const token = response.token;
    
    if (!token) {
      throw new SWException('Login failed, token not found in response.');
    }

    this.setToken(token);
    return token;
  }

  /**
   * Verifies the authentication token by making a test request to the /api/me endpoint.
   * @returns {Promise<Object>} The response from the /api/me endpoint if authentication is successful.
   * @throws {SWException} If authentication fails.
   */
  async verifyToken() {
    try {
      return await this.getMe();
    } catch (error) {
      throw new SWException('Token verification failed. Please check your token.', error);
    }
  }

  /**
   * Get current user information
   * @param {SWQueryBuilder} [queryBuilder] - Optional query builder for filtering
   * @returns {Promise<Object>} Current user data
   */
  async getMe(queryBuilder = null) {
    return this.get('/api/me', { queryBuilder });
  }

  // =============================================================================
  // PAGINATION HELPER
  // =============================================================================

  /**
   * Retrieves all items from a paginated endpoint by automatically handling pagination.
   *
   * This helper method repeatedly calls a paginated API method, adjusting the
   * page offset until all items have been fetched. It's useful for endpoints
   * that return a list of resources spread across multiple pages.
   *
   * @param {Function} paginatedMethod - The bound client method to call for each page (e.g., `client.getProducts`).
   * @param {...any} args - Arguments to pass to the paginated method.
   * @returns {Promise<Array>} A list containing all items from all pages.
   *
   * Example:
   *   // Get all products without worrying about pagination
   *   const allProducts = await client.getAllPages(client.getProducts.bind(client));
   *
   *   // Get all users for a specific company
   *   const allUsers = await client.getAllPages(
   *     client.getAccountUsers.bind(client),
   *     { queryBuilder: new SWQueryBuilder().filter("companyId", 123) }
   *   );
   */
  async getAllPages(paginatedMethod, ...args) {
    const allItems = [];
    let offset = 0;
    const limit = 100; // Default or a reasonable page size

    // Extract or create query builder from the last argument if it's an options object
    let options = {};
    let queryBuilder;
    
    if (args.length > 0 && typeof args[args.length - 1] === 'object' && args[args.length - 1] !== null) {
      options = args[args.length - 1];
      queryBuilder = options.queryBuilder || new SWQueryBuilder();
    } else {
      queryBuilder = new SWQueryBuilder();
      options = { queryBuilder };
      args.push(options);
    }

    queryBuilder.pageLimit(limit);

    while (true) {
      queryBuilder.pageOffset(offset);
      options.queryBuilder = queryBuilder;
      
      const response = await paginatedMethod(...args);
      const items = response.data || [];
      
      if (items.length === 0) {
        break;
      }
      
      allItems.push(...items);
      
      if (items.length < limit) {
        break;
      }
      
      offset += limit;
    }

    return allItems;
  }

  // =============================================================================
  // GENERIC ENTITY METHODS
  // =============================================================================

  /**
   * Get metadata for any entity/module
   * @param {string} module - The module name (e.g., 'products', 'account_companies')
   * @param {SWQueryBuilder} [queryBuilder] - Optional query builder for filtering
   * @returns {Promise<Object>} Entity metadata
   */
  async getEntityMeta(module, queryBuilder = null) {
    return this.get(`/api/${module}/meta`, { queryBuilder });
  }

  /**
   * Get autoselect data for any entity/module
   * @param {string} module - The module name
   * @param {SWQueryBuilder} [queryBuilder] - Optional query builder for filtering
   * @returns {Promise<Object>} Entity autoselect data
   */
  async getEntityAutoselect(module, queryBuilder = null) {
    return this.get(`/api/${module}/autoselect`, { queryBuilder });
  }

  /**
   * Get history records for any entity/module
   * @param {string} module - The module name
   * @param {SWQueryBuilder} [queryBuilder] - Optional query builder for filtering
   * @returns {Promise<Object>} Entity history data
   */
  async getEntityHistory(module, queryBuilder = null) {
    return this.get(`/api/${module}/history`, { queryBuilder });
  }

  /**
   * Get audit records for any entity/module
   * @param {string} module - The module name
   * @param {SWQueryBuilder} [queryBuilder] - Optional query builder for filtering
   * @returns {Promise<Object>} Entity audit data
   */
  async getEntityAudit(module, queryBuilder = null) {
    return this.get(`/api/${module}/audit`, { queryBuilder });
  }

  /**
   * Generate PDF for any entity
   * @param {string} module - The module name
   * @param {number} entityId - The entity ID
   * @param {number|string} [templateId='0'] - The template ID to use
   * @returns {Promise<Buffer>} PDF binary data
   */
  async getEntityGeneratePdf(module, entityId, templateId = '0') {
    const response = await this.get(`/api/${module}/${entityId}/generatePdf/${templateId}`, {
      responseType: 'arraybuffer'
    });
    return Buffer.from(response);
  }

  // =============================================================================
  // ACCOUNT COMPANIES ENDPOINTS
  // =============================================================================

  /**
   * Get metadata for account companies, including field information.
   * @param {SWQueryBuilder} [queryBuilder] - Optional query builder for filtering and pagination
   * @returns {Promise<Object>} Metadata for account companies
   */
  async getAccountCompaniesMeta(queryBuilder = null) {
    return this.getEntityMeta('account_companies', queryBuilder);
  }

  /**
   * Get account companies from SW API
   * @param {SWQueryBuilder} [queryBuilder] - Optional query builder for filtering and pagination
   * @returns {Promise<Object>} Account companies data
   */
  async getAccountCompanies(queryBuilder = null) {
    return this.get('/api/account_companies', { queryBuilder });
  }

  /**
   * Get a specific account company by ID
   * @param {number} companyId - Company ID
   * @param {SWQueryBuilder} [queryBuilder] - Optional query builder for filtering
   * @returns {Promise<Object>} Account company data
   */
  async getAccountCompany(companyId, queryBuilder = null) {
    return this.get(`/api/account_companies/${companyId}`, { queryBuilder });
  }

  /**
   * Create a new account company
   * @param {Object} data - Company data
   * @returns {Promise<Object>} Created company data
   */
  async createAccountCompany(data) {
    return this.post('/api/account_companies', { data });
  }

  /**
   * Partially update an account company
   * @param {number} companyId - Company ID
   * @param {Object} data - Partial company data
   * @returns {Promise<Object>} Updated company data
   */
  async patchAccountCompany(companyId, data) {
    return this.patch(`/api/account_companies/${companyId}`, { data });
  }

  /**
   * Delete an account company
   * @param {number} companyId - Company ID
   * @returns {Promise<Object>} Deletion result
   */
  async deleteAccountCompany(companyId) {
    return this.delete(`/api/account_companies/${companyId}`);
  }

  /**
   * Get the account company associated with the authenticated user.
   * @param {SWQueryBuilder} [queryBuilder] - Optional query builder for filtering and pagination
   * @returns {Promise<Object>} Account company data for the authenticated user
   */
  async getMyAccountCompany(queryBuilder = null) {
    return this.get('/api/account_companies/myCompany', { queryBuilder });
  }

  // =============================================================================
  // ACCOUNT COMPANNY ATTRIBUTES ENDPOINTS
  // =============================================================================

  /**
   * Get metadata for account company attributes, including field information.
   * @param {SWQueryBuilder} [queryBuilder] - Optional query builder for filtering
   * @returns {Promise<Object>} Metadata for account company attributes
   */
  async getAccountCompanyAttributesMeta(queryBuilder = null) {
    return this.getEntityMeta('account_company_attributes', queryBuilder);
  }

  /**
   * Get account company attributes from SW API
   * @param {SWQueryBuilder} [queryBuilder] - Optional query builder for filtering and pagination
   * @returns {Promise<Object>} Account company attributes data
   */
  async getAccountCompanyAttributes(queryBuilder = null) {
    return this.get('/api/account_company_attributes', { queryBuilder });
  }

  /**
   * Get a specific account company attribute by ID
   * @param {number} attributeId - Attribute ID
   * @param {SWQueryBuilder} [queryBuilder] - Optional query builder for filtering
   * @returns {Promise<Object>} Account company attribute data
   */
  async getAccountCompanyAttribute(attributeId, queryBuilder = null) {
    return this.get(`/api/account_company_attributes/${attributeId}`, { queryBuilder });
  }

  /**
   * Create a new account company attribute
   * @param {Object} data - Attribute data
   * @returns {Promise<Object>} Created attribute data
   */
  async createAccountCompanyAttribute(data) {
    return this.post('/api/account_company_attributes', { data });
  }

  /**
   * Partially update an account company attribute
   * @param {number} attributeId - Attribute ID
   * @param {Object} data - Partial attribute data
   * @returns {Promise<Object>} Updated attribute data
   */
  async patchAccountCompanyAttribute(attributeId, data) {
    return this.patch(`/api/account_company_attributes/${attributeId}`, { data });
  }

  /**
   * Delete an account company attribute
   * @param {number} attributeId - Attribute ID
   * @returns {Promise<Object>} Deletion result
   */
  async deleteAccountCompanyAttribute(attributeId) {
    return this.delete(`/api/account_company_attributes/${attributeId}`);
  }


  /**
   * Partially update account company attributes in bulk
   * @param {SWQueryBuilder} [queryBuilder] - Optional query builder for filtering
   * @param {Object} data - Partial attributes data
   * @returns {Promise<Object>} Updated attributes data
   */
  async patchAccountCompanyAttributes(queryBuilder = null, data) {
    return this.patch('/api/account_company_attributes', { queryBuilder, data });
  }


  // =============================================================================
  // ACCOUNT COMPANY HISTORIES ENDPOINTS
  // =============================================================================

  /**
   * Get metadata for account company histories, including field information.
   * @param {SWQueryBuilder} [queryBuilder] - Optional query builder for filtering
   * @returns {Promise<Object>} Metadata for account company histories
   */
  async getAccountCompanyHistoriesMeta(queryBuilder = null) {
    return this.getEntityMeta('account_company_histories', queryBuilder);
  }

  /**
   * Get account company histories from SW API
   * @param {SWQueryBuilder} [queryBuilder] - Optional query builder for filtering
   * @returns {Promise<Object>} Account company histories data
   */  
  async getAccountCompanyHistories(queryBuilder = null) {
    return this.get('/api/account_company_histories', { queryBuilder });
  }

  /**
   * Get a specific account company history by ID
   * @param {number} historyId - History ID
   * @param {SWQueryBuilder} [queryBuilder] - Optional query builder for filtering
   * @returns {Promise<Object>} Account company history data
   */
  async getAccountCompanyHistory(historyId, queryBuilder = null) {
    return this.get(`/api/account_company_histories/${historyId}`, { queryBuilder });
  }

  /**
   * Create a new account company history
   * @param {Object} data - History data
   * @returns {Promise<Object>} Created history data
   */
  async createAccountCompanyHistory(data) {
    return this.post('/api/account_company_histories', { data });
  }

  /**
   * Partially update an account company history
   * @param {number} historyId - History ID
   * @param {Object} data - Partial history data
   * @returns {Promise<Object>} Updated history data
   */
  async patchAccountCompanyHistory(historyId, data) {
    return this.patch(`/api/account_company_histories/${historyId}`, { data });
  }

  /**
   * Delete an account company history
   * @param {number} historyId - History ID
   * @returns {Promise<Object>} Deletion result
   */
  async deleteAccountCompanyHistory(historyId) {
    return this.delete(`/api/account_company_histories/${historyId}`);
  }

  /**
   * Partially update account company histories in bulk
   * @param {SWQueryBuilder} [queryBuilder] - Optional query builder for filtering
   * @param {Object} data - Partial histories data
   * @returns {Promise<Object>} Updated histories data
   */
  async patchAccountCompanyHistories(queryBuilder = null, data) {
    return this.patch('/api/account_company_histories', { queryBuilder, data });
  }



  // =============================================================================
  // ACCOUNT USERS ENDPOINTS
  // =============================================================================

  /**
   * Get metadata for account users, including field information.
   * @param {SWQueryBuilder} [queryBuilder] - Optional query builder for filtering and pagination
   * @returns {Promise<Object>} Metadata for account users
   */
  async getAccountUsersMeta(queryBuilder = null) {
    return this.getEntityMeta('account_users', queryBuilder);
  }

  /**
   * Get account users from SW API
   * @param {SWQueryBuilder} [queryBuilder] - Optional query builder for filtering and pagination
   * @returns {Promise<Object>} Account users data
   */
  async getAccountUsers(queryBuilder = null) {
    return this.get('/api/account_users', { queryBuilder });
  }

  /**
   * Get a specific account user by ID
   * @param {number} userId - User ID
   * @param {SWQueryBuilder} [queryBuilder] - Optional query builder for filtering
   * @returns {Promise<Object>} Account user data
   */
  async getAccountUser(userId, queryBuilder = null) {
    return this.get(`/api/account_users/${userId}`, { queryBuilder });
  }

  /**
   * Create a new account user
   * @param {Object} data - User data
   * @returns {Promise<Object>} Created user data
   */
  async createAccountUser(data) {
    return this.post('/api/account_users', { data });
  }

  /**
   * Partially update an account user
   * @param {number} userId - User ID
   * @param {Object} data - Partial user data
   * @returns {Promise<Object>} Updated user data
   */
  async patchAccountUser(userId, data) {
    return this.patch(`/api/account_users/${userId}`, { data });
  }

  /**
   * Delete an account user
   * @param {number} userId - User ID
   * @returns {Promise<Object>} Deletion result
   */
  async deleteAccountUser(userId) {
    return this.delete(`/api/account_users/${userId}`);
  }

  /**
   * Partially update account users in bulk
   * @param {SWQueryBuilder} [queryBuilder] - Optional query builder for filtering
   * @param {Object} data - Partial users data
   * @returns {Promise<Object>} Updated users data
   */
  async patchAccountUsers(queryBuilder = null, data) {
    return this.patch('/api/account_users', { queryBuilder, data });
  }


  // =============================================================================
  // ACCOUNT USER ATTRIBUTES ENDPOINTS
  // =============================================================================

  /**
   * Get metadata for account user attributes, including field information.
   * @param {SWQueryBuilder} [queryBuilder] - Optional query builder for filtering
   * @returns {Promise<Object>} Metadata for account user attributes
   */
  async getAccountUserAttributesMeta(queryBuilder = null) {
    return this.getEntityMeta('account_user_attributes', queryBuilder);
  }

  /**
   * Get account user attributes from SW API
   * @param {SWQueryBuilder} [queryBuilder] - Optional query builder for filtering
   * @returns {Promise<Object>} Account user attributes data
   */  
  async getAccountUserAttributes(queryBuilder = null) {
    return this.get('/api/account_user_attributes', { queryBuilder });
  }

  /**
   * Get a specific account user attribute by ID
   * @param {number} attributeId - Attribute ID
   * @param {SWQueryBuilder} [queryBuilder] - Optional query builder for filtering
   * @returns {Promise<Object>} Account user attribute data
   */
  async getAccountUserAttribute(attributeId, queryBuilder = null) {
    return this.get(`/api/account_user_attributes/${attributeId}`, { queryBuilder });
  }

  /**
   * Create a new account user attribute
   * @param {Object} data - Attribute data
   * @returns {Promise<Object>} Created attribute data
   */
  async createAccountUserAttribute(data) {
    return this.post('/api/account_user_attributes', { data });
  }

  /**
   * Partially update an account user attribute
   * @param {number} attributeId - Attribute ID
   * @param {Object} data - Partial attribute data
   * @returns {Promise<Object>} Updated attribute data
   */
  async patchAccountUserAttribute(attributeId, data) {
    return this.patch(`/api/account_user_attributes/${attributeId}`, { data });
  }

  /**
   * Delete an account user attribute
   * @param {number} attributeId - Attribute ID
   * @returns {Promise<Object>} Deletion result
   */
  async deleteAccountUserAttribute(attributeId) {
    return this.delete(`/api/account_user_attributes/${attributeId}`);
  }

  /**
   * Partially update account user attributes in bulk
   * @param {SWQueryBuilder} [queryBuilder] - Optional query builder for filtering
   * @param {Object} data - Partial attributes data
   * @returns {Promise<Object>} Updated attributes data
   */
  async patchAccountUserAttributes(queryBuilder = null, data) {
    return this.patch('/api/account_user_attributes', { queryBuilder, data });
  }


  // =============================================================================
  // ACCOUNT USER HISTORIES ENDPOINTS
  // =============================================================================

  /**
   * Get metadata for account user histories, including field information.
   * @param {SWQueryBuilder} [queryBuilder] - Optional query builder for filtering
   * @returns {Promise<Object>} Metadata for account user histories
   */
  async getAccountUserHistoriesMeta(queryBuilder = null) {
    return this.getEntityMeta('account_user_histories', queryBuilder);
  }

  /**
   * Get account user histories from SW API
   * @param {SWQueryBuilder} [queryBuilder] - Optional query builder for filtering
   * @returns {Promise<Object>} Account user histories data
   */
  async getAccountUserHistories(queryBuilder = null) {
    return this.get('/api/account_user_histories', { queryBuilder });
  }

  /**
   * Get a specific account user history by ID
   * @param {number} historyId - History ID
   * @param {SWQueryBuilder} [queryBuilder] - Optional query builder for filtering
   * @returns {Promise<Object>} Account user history data
   */
  async getAccountUserHistory(historyId, queryBuilder = null) {
    return this.get(`/api/account_user_histories/${historyId}`, { queryBuilder });
  }

  /**
   * Create a new account user history
   * @param {Object} data - History data
   * @returns {Promise<Object>} Created history data
   */
  async createAccountUserHistory(data) {
    return this.post('/api/account_user_histories', { data });
  }

  /**
   * Partially update an account user history
   * @param {number} historyId - History ID
   * @param {Object} data - Partial history data
   * @returns {Promise<Object>} Updated history data
   */
  async patchAccountUserHistory(historyId, data) {
    return this.patch(`/api/account_user_histories/${historyId}`, { data });
  }

  // =============================================================================
  // COMMISSIONS ENDPOINTS
  // =============================================================================

  /**
   * Get commissions from SW API
   * @param {SWQueryBuilder} [queryBuilder] - Optional query builder for filtering and pagination
   * @returns {Promise<Object>} Commissions data
   */
  async getCommissions(queryBuilder = null) {
    return this.get('/api/commissions', { queryBuilder });
  }

  /**
   * Get a specific commission by ID
   * @param {number} commissionId - Commission ID
   * @param {SWQueryBuilder} [queryBuilder] - Optional query builder for filtering
   * @returns {Promise<Object>} Commission data
   */
  async getCommission(commissionId, queryBuilder = null) {
    return this.get(`/api/commissions/${commissionId}`, { queryBuilder });
  }

  /**
   * Create a new commission
   * @param {Object} data - Commission data
   * @returns {Promise<Object>} Created commission data
   */
  async createCommission(data) {
    return this.post('/api/commissions', { data });
  }

  /**
   * Update a commission
   * @param {number} commissionId - Commission ID
   * @param {Object} data - Updated commission data
   * @returns {Promise<Object>} Updated commission data
   */
  async patchCommission(commissionId, data) {
    return this.patch(`/api/commissions/${commissionId}`, { data });
  }

  /**
   * Delete a commission
   * @param {number} commissionId - Commission ID
   * @returns {Promise<Object>} Deletion result
   */
  async deleteCommission(commissionId) {
    return this.delete(`/api/commissions/${commissionId}`);
  }

  // =============================================================================
  // COMMISSION ATTRIBUTES ENDPOINTS
  // =============================================================================
  /**
   * Get commission attributes Meta from SW API
   * @param {SWQueryBuilder} [queryBuilder] - Optional query builder for filtering and pagination
   * @returns {Promise<Object>} Commission attributes data
   */
  async getCommissionAttributesMeta(queryBuilder = null) {
    return this.getEntityMeta('commission_attributes', queryBuilder);
  }

  /**
   * Get commission attributes from SW API
   * @param {SWQueryBuilder} [queryBuilder] - Optional query builder for filtering
   * @returns {Promise<Object>} Commission attributes data
   */  
  async getCommissionAttributes(queryBuilder = null) {
    return this.get('/api/commission_attributes', { queryBuilder });
  }

  /**
   * Get a specific commission attribute by ID
   * @param {number} attributeId - Attribute ID
   * @param {SWQueryBuilder} [queryBuilder] - Optional query builder for filtering
   * @returns {Promise<Object>} Commission attribute data
   */
  async getCommissionAttribute(attributeId, queryBuilder = null) {
    return this.get(`/api/commission_attributes/${attributeId}`, { queryBuilder });
  }

  /**
   * Create a new commission attribute
   * @param {Object} data - Attribute data
   * @returns {Promise<Object>} Created attribute data
   */
  async createCommissionAttribute(data) {
    return this.post('/api/commission_attributes', { data });
  }

  /**
   * Partially update a commission attribute
   * @param {number} attributeId - Attribute ID
   * @param {Object} data - Partial attribute data
   * @returns {Promise<Object>} Updated attribute data
   */
  async patchCommissionAttribute(attributeId, data) {
    return this.patch(`/api/commission_attributes/${attributeId}`, { data });
  }

  /**
   * Delete a commission attribute
   * @param {number} attributeId - Attribute ID
   * @returns {Promise<Object>} Deletion result
   */
  
  async deleteCommissionAttribute(attributeId) {
    return this.delete(`/api/commission_attributes/${attributeId}`);
  }

  /**
   * Partially update commission attributes in bulk
   * @param {SWQueryBuilder} [queryBuilder] - Optional query builder for filtering
   * @param {Object} data - Partial attributes data
   * @returns {Promise<Object>} Updated attributes data
   */
  async patchCommissionAttributes(queryBuilder = null, data) {
    return this.patch('/api/commission_attributes', { queryBuilder, data });
  } 

  // =============================================================================
  // COMMISSION ATTRIBUTE CRITERIAS ENDPOINTS
  // =============================================================================

  /**
   * Get commission attribute criterias Meta from SW API
   * @param {SWQueryBuilder} [queryBuilder] - Optional query builder for filtering
   * @returns {Promise<Object>} Commission attribute criterias data
   */
  async getCommissionAttributeCriteriasMeta(queryBuilder = null) {
    return this.getEntityMeta('commission_attribute_criterias', queryBuilder);
  }

  /**
   * Get commission attribute criterias from SW API
   * @param {SWQueryBuilder} [queryBuilder] - Optional query builder for filtering
   * @returns {Promise<Object>} Commission attribute criterias data
   */
  async getCommissionAttributeCriterias(queryBuilder = null) {
    return this.get('/api/commission_attribute_criterias', { queryBuilder });
  }

  /**
   * Get a specific commission attribute criteria by ID
   * @param {number} criteriaId - Criteria ID
   * @param {SWQueryBuilder} [queryBuilder] - Optional query builder for filtering
   * @returns {Promise<Object>} Commission attribute criteria data
   */
  async getCommissionAttributeCriteria(criteriaId, queryBuilder = null) {
    return this.get(`/api/commission_attribute_criterias/${criteriaId}`, { queryBuilder }
    );
  }

  /**
   * Create a new commission attribute criteria
   * @param {Object} data - Criteria data
   * @returns {Promise<Object>} Created criteria data
   */
  async createCommissionAttributeCriteria(data) {
    return this.post('/api/commission_attribute_criterias', { data });
  }

  /**
   * Partially update a commission attribute criteria
   * @param {number} criteriaId - Criteria ID
   * @param {Object} data - Partial criteria data
   * @returns {Promise<Object>} Updated criteria data
   */
  async patchCommissionAttributeCriteria(criteriaId, data) {
    return this.patch(`/api/commission_attribute_criterias/${criteriaId}`, { data });
  }

  /**
   * Delete a commission attribute criteria
   * @param {number} criteriaId - Criteria ID
   * @returns {Promise<Object>} Deletion result
   */
  async deleteCommissionAttributeCriteria(criteriaId) {
    return this.delete(`/api/commission_attribute_criterias/${criteriaId}`);
  }

  /**
  * Partially update commission attribute criterias in bulk
  * @param {SWQueryBuilder} [queryBuilder] - Optional query builder for filtering
  * @param {Object} data - Partial criterias data
  * @returns {Promise<Object>} Updated criterias data
  */
  async patchCommissionAttributeCriterias(queryBuilder = null, data) {
    return this.patch('/api/commission_attribute_criterias', { queryBuilder, data });
  }

  // =============================================================================
  // COMMISSION ATTRIBUTE RELATIONS ENDPOINTS
  // =============================================================================

  /**
   * Get commission attribute relations Meta from SW API
   * @param {SWQueryBuilder} [queryBuilder] - Optional query builder for filtering
   * @returns {Promise<Object>} Commission attribute relations data
   */
  async getCommissionAttributeRelationsMeta(queryBuilder = null) {
    return this.getEntityMeta('commission_attribute_relations', queryBuilder);
  }

  /**
   * Get commission attribute relations from SW API
   * @param {SWQueryBuilder} [queryBuilder] - Optional query builder for filtering
   * @returns {Promise<Object>} Commission attribute relations data
   */
  async getCommissionAttributeRelations(queryBuilder = null) {
    return this.get('/api/commission_attribute_relations', { queryBuilder });
  }

  /**
   * Get a specific commission attribute relation by ID
   * @param {number} relationId - Relation ID
   * @param {SWQueryBuilder} [queryBuilder] - Optional query builder for filtering
   * @returns {Promise<Object>} Commission attribute relation data
   */
  async getCommissionAttributeRelation(relationId, queryBuilder = null) {
    return this.get(`/api/commission_attribute_relations/${relationId}`, { queryBuilder });
  }

  /**
   * Create a new commission attribute relation
   * @param {Object} data - Relation data
   * @returns {Promise<Object>} Created relation data
   */
  async createCommissionAttributeRelation(data) {
    return this.post('/api/commission_attribute_relations', { data });
  }

  /**
   * Partially update a commission attribute relation
   * @param {number} relationId - Relation ID
   * @param {Object} data - Partial relation data
   * @returns {Promise<Object>} Updated relation data
   */
  async patchCommissionAttributeRelation(relationId, data) {
    return this.patch(`/api/commission_attribute_relations/${relationId}`, { data });
  }

  /**
   * Delete a commission attribute relation
   * @param {number} relationId - Relation ID
   * @returns {Promise<Object>} Deletion result
   */
  async deleteCommissionAttributeRelation(relationId) {
    return this.delete(`/api/commission_attribute_relations/${relationId}`);
  }

  /**
   * Partially update commission attribute relations in bulk
   * @param {SWQueryBuilder} [queryBuilder] - Optional query builder for filtering
   * @param {Object} data - Partial relations data
   * @returns {Promise<Object>} Updated relations data
   */
  async patchCommissionAttributeRelations(queryBuilder = null, data) {
    return this.patch('/api/commission_attribute_relations', { queryBuilder, data });
  }

  // =============================================================================
  // COMMISSION ATTRIBUTE RELATIONS ACTIONS ENDPOINTS
  // =============================================================================

  /**
   * Get commission attribute relations actions Meta from SW API
   * @param {SWQueryBuilder} [queryBuilder] - Optional query builder for filtering
   * @returns {Promise<Object>} Commission attribute relations actions data
   */
  async getCommissionAttributeRelationActionsMeta(queryBuilder = null) {
    return this.getEntityMeta('commission_attribute_relation_actions', queryBuilder);
  }

  /**
   * Get commission attribute relations actions from SW API
   * @param {SWQueryBuilder} [queryBuilder] - Optional query builder for filtering
   * @returns {Promise<Object>} Commission attribute relations actions data
   */
  async getCommissionAttributeRelationActions(queryBuilder = null) {
    return this.get('/api/commission_attribute_relation_actions', { queryBuilder });
  }

  /**
   * Get a specific commission attribute relation action by ID
   * @param {number} actionId - Action ID
   * @param {SWQueryBuilder} [queryBuilder] - Optional query builder for filtering
   * @returns {Promise<Object>} Commission attribute relation action data
   */
  async getCommissionAttributeRelationAction(actionId, queryBuilder = null) {
    return this.get(`/api/commission_attribute_relation_actions/${actionId}`, { queryBuilder });
  }

  /**
   * Create a new commission attribute relation action
   * @param {Object} data - Action data
   * @returns {Promise<Object>} Created action data
   */
  async createCommissionAttributeRelationAction(data) {
    return this.post('/api/commission_attribute_relation_actions', { data });
  }

  /**
   * Partially update a commission attribute relation action
   * @param {number} actionId - Action ID
   * @param {Object} data - Partial action data
   * @returns {Promise<Object>} Updated action data
   */
  async patchCommissionAttributeRelationAction(actionId, data) {
    return this.patch(`/api/commission_attribute_relation_actions/${actionId}`, { data });
  }

  /**
   * Delete a commission attribute relation action
   * @param {number} actionId - Action ID
   * @returns {Promise<Object>} Deletion result
   */
  async deleteCommissionAttributeRelationAction(actionId) {
    return this.delete(`/api/commission_attribute_relation_actions/${actionId}`);
  }


  /**
   * Partially update commission attribute relation actions in bulk
   * @param {SWQueryBuilder} [queryBuilder] - Optional query builder for filtering
   * @param {Object} data - Partial actions data
   * @returns {Promise<Object>} Updated actions data
   */
  async patchCommissionAttributeRelationActions(queryBuilder = null, data) {
    return this.patch('/api/commission_attribute_relation_actions', { queryBuilder, data });
  }

  // =============================================================================
  // COMMISSION HISTORIES ENDPOINTS
  // =============================================================================

  /**
   * Get metadata for commission histories, including field information.
   * @param {SWQueryBuilder} [queryBuilder] - Optional query builder for filtering
   * @returns {Promise<Object>} Metadata for commission histories
   */
  async getCommissionHistoriesMeta(queryBuilder = null) {
    return this.getEntityMeta('commission_histories', queryBuilder);
  }

  /**
   * Get commission histories from SW API
   * @param {SWQueryBuilder} [queryBuilder] - Optional query builder for filtering
   * @returns {Promise<Object>} Commission histories data
   */
  async getCommissionHistories(queryBuilder = null) {
    return this.get('/api/commission_histories', { queryBuilder });
  }

  /**
   * Get a specific commission history by ID
   * @param {number} historyId - History ID
   * @param {SWQueryBuilder} [queryBuilder] - Optional query builder for filtering
   * @returns {Promise<Object>} Commission history data
   */
  async getCommissionHistory(historyId, queryBuilder = null) {
    return this.get(`/api/commission_histories/${historyId}`, { queryBuilder });
  }

  /**
   * Create a new commission history
   * @param {Object} data - History data
   * @returns {Promise<Object>} Created history data
   */
  async createCommissionHistory(data) {
    return this.post('/api/commission_histories', { data });
  }

  /**
   * Partially update a commission history
   * @param {number} historyId - History ID
   * @param {Object} data - Partial history data
   * @returns {Promise<Object>} Updated history data
   */
  async patchCommissionHistory(historyId, data) {
    return this.patch(`/api/commission_histories/${historyId}`, { data });
  }

  /**
   * Delete a commission history
   * @param {number} historyId - History ID
   * @returns {Promise<Object>} Deletion result
   */
  async deleteCommissionHistory(historyId) {
    return this.delete(`/api/commission_histories/${historyId}`);
  }

  /**
   * Partially update commission histories in bulk
   * @param {SWQueryBuilder} [queryBuilder] - Optional query builder for filtering
   * @param {Object} data - Partial histories data
   * @returns {Promise<Object>} Updated histories data
   */
  async patchCommissionHistories(queryBuilder = null, data) {
    return this.patch('/api/commission_histories', { queryBuilder, data });
  }


  // =============================================================================
  // COMMISSION PHASES ENDPOINTS
  // =============================================================================
  /**
   * Get commission phases meta from SW API
   * @param {SWQueryBuilder} [queryBuilder] - Optional query builder for filtering and pagination
   * @returns {Promise<Object>} Commission phases data
   */
  async getCommissionPhasesMeta(queryBuilder = null) {
    return this.getEntityMeta('commission_phases', queryBuilder);
  }

  /**
   * Get commission phases from SW API
   * @param {SWQueryBuilder} [queryBuilder] - Optional query builder for filtering and pagination
   * @returns {Promise<Object>} Commission phases data
   */
  async getCommissionPhases(queryBuilder = null) {
    return this.get('/api/commission_phases', { queryBuilder });
  }

  /**
   * Get a specific commission phase by ID
   * @param {number} phaseId - Phase ID
   * @param {SWQueryBuilder} [queryBuilder] - Optional query builder for filtering
   * @returns {Promise<Object>} Commission phase data
   */
  async getCommissionPhase(phaseId, queryBuilder = null) {
    return this.get(`/api/commission_phases/${phaseId}`, { queryBuilder });
  }

  /**
   * Create a new commission phase
   * @param {Object} data - Commission phase data
   * @returns {Promise<Object>} Created commission phase data
   */
  async createCommissionPhase(data) {
    return this.post('/api/commission_phases', { data });
  }

  /**
   * Update a commission phase
   * @param {number} phaseId - Phase ID
   * @param {Object} data - Commission phase data
   * @returns {Promise<Object>} Updated commission phase data
   */
  async patchCommissionPhase(phaseId, data) {
    return this.patch(`/api/commission_phases/${phaseId}`, { data });
  }

  /**
   * Delete a commission phase
   * @param {number} phaseId - Phase ID
   * @returns {Promise<Object>} Deletion result
   */
  async deleteCommissionPhase(phaseId) {
    return this.delete(`/api/commission_phases/${phaseId}`);
  }

  /**
   * Partially update commission phases in bulk
   * @param {SWQueryBuilder} [queryBuilder] - Optional query builder for filtering
   * @param {Object} data - Partial phases data
   * @returns {Promise<Object>} Updated phases data
   */
  async patchCommissionPhases(queryBuilder = null, data) {
    return this.patch('/api/commission_phases', { queryBuilder, data });
  }
  
  // =============================================================================
  // COMMISSION SCOPE TYPE ENDPOINTS
  // =============================================================================
  /**
   * Get commission scope types meta from SW API
   * @param {SWQueryBuilder} [queryBuilder] - Optional query builder for filtering and pagination
   * @returns {Promise<Object>} Commission scope types data
   */
  async getCommissionScopeTypesMeta(queryBuilder = null) {
    return this.getEntityMeta('commission_scope_types', queryBuilder);
  }

  /**
   * Get commission scope types from SW API
   * @param {SWQueryBuilder} [queryBuilder] - Optional query builder for filtering
   *  @returns {Promise<Object>} Commission scope types data
   */
  async getCommissionScopeTypes(queryBuilder = null) {
    return this.get('/api/commission_scope_types', { queryBuilder });
  }

  /**
   * Get a specific commission scope type by ID
   * @param {number} typeId - Type ID
   * @param {SWQueryBuilder} [queryBuilder] - Optional query builder for filtering
   * @returns {Promise<Object>} Commission scope type data
   */
  async getCommissionScopeType(typeId, queryBuilder = null) {
    return this.get(`/api/commission_scope_types/${typeId}`, { queryBuilder });
  }

  /**
   * Create a new commission scope type
   * @param {Object} data - Commission scope type data
   * @returns {Promise<Object>} Created commission scope type data
   */
  async createCommissionScopeType(data) {
    return this.post('/api/commission_scope_types', { data });
  }

  /**
   * Update a commission scope type
   * @param {number} typeId - Type ID
   * @param {Object} data - Commission scope type data
   * @returns {Promise<Object>} Updated commission scope type data
   */
  async patchCommissionScopeType(typeId, data) {
    return this.patch(`/api/commission_scope_types/${typeId}`, { data });
  }

  /**
   * Delete a commission scope type
   * @param {number} typeId - Type ID
   * @returns {Promise<Object>} Deletion result
   */
  async deleteCommissionScopeType(typeId) {
    return this.delete(`/api/commission_scope_types/${typeId}`);
  }
  /**
   * Partially update commission scope types in bulk
   * @param {SWQueryBuilder} [queryBuilder] - Optional query builder for filtering
   * @param {Object} data - Partial types data
   * @returns {Promise<Object>} Updated types data
   */
  async patchCommissionScopeTypes(queryBuilder = null, data) {
    return this.patch('/api/commission_scope_types', { queryBuilder, data });
  }


  // =============================================================================
  // COMMISSION SHORTCUTS ENDPOINTS
  // =============================================================================

  /**
   * Get commission shortcuts meta from SW API
   * @param {SWQueryBuilder} [queryBuilder] - Optional query builder for filtering and pagination
   * @returns {Promise<Object>} Commission shortcuts meta data
   */
  async getCommissionShortcutsMeta(queryBuilder = null) {
    return this.getEntityMeta('commission_shortcuts', queryBuilder);
  }

  /**
   * Get commission shortcuts from SW API
   * @param {SWQueryBuilder} [queryBuilder] - Optional query builder for filtering
   * @returns {Promise<Object>} Commission shortcuts data
   */
  async getCommissionShortcuts(queryBuilder = null) {
    return this.get('/api/commission_shortcuts', { queryBuilder });
  }

  /**
   * Get a specific commission shortcut by ID
   * @param {number} shortcutId - Shortcut ID
   * @param {SWQueryBuilder} [queryBuilder] - Optional query builder for filtering
   * @returns {Promise<Object>} Commission shortcut data
   */
  async getCommissionShortcut(shortcutId, queryBuilder = null) {
    return this.get(`/api/commission_shortcuts/${shortcutId}`, { queryBuilder });
  }

  /**
   * Create a new commission shortcut
   * @param {Object} data - Commission shortcut data
   * @returns {Promise<Object>} Created commission shortcut data
   */
  async createCommissionShortcut(data) {
    return this.post('/api/commission_shortcuts', { data });
  }


  /**
   * Update a commission shortcut
   * @param {number} shortcutId - Shortcut ID
   * @param {Object} data - Commission shortcut data
   * @returns {Promise<Object>} Updated commission shortcut data
   */
  async patchCommissionShortcut(shortcutId, data) {
    return this.patch(`/api/commission_shortcuts/${shortcutId}`, { data });
  }

  /**
   * Delete a commission shortcut
   * @param {number} shortcutId - Shortcut ID
   * @returns {Promise<Object>} Deletion result
   */
  async deleteCommissionShortcut(shortcutId) {
    return this.delete(`/api/commission_shortcuts/${shortcutId}`);
  }

  /**
   * Partially update commission shortcuts in bulk
   * @param {SWQueryBuilder} [queryBuilder] - Optional query builder for filtering
   * @param {Object} data - Partial shortcuts data
   * @returns {Promise<Object>} Updated shortcuts data
   */
  async patchCommissionShortcuts(queryBuilder = null, data) {
    return this.patch('/api/commission_shortcuts', { queryBuilder, data });
  }

  // =============================================================================
  // COMMISSION Templates ENDPOINTS
  // =============================================================================
  /**
   * Get commission templates meta from SW API
   * @param {SWQueryBuilder} [queryBuilder] - Optional query builder for filtering and pagination
   * @returns {Promise<Object>} Commission templates meta data
   */
  async getCommissionTemplatesMeta(queryBuilder = null) {
    return this.getEntityMeta('commission_templates', queryBuilder);
  }

  /**
   * Get commission templates from SW API
   * @param {SWQueryBuilder} [queryBuilder] - Optional query builder for filtering
   * @returns {Promise<Object>} Commission templates data
   */
  async getCommissionTemplates(queryBuilder = null) {
    return this.get('/api/commission_templates', { queryBuilder });
  }

  /**
   * Get a specific commission template by ID
   * @param {number} templateId - Template ID
   * @param {SWQueryBuilder} [queryBuilder] - Optional query builder for filtering
   * @returns {Promise<Object>} Commission template data
   */
  async getCommissionTemplate(templateId, queryBuilder = null) {
    return this.get(`/api/commission_templates/${templateId}`, { queryBuilder });
  }

  /**
   * Create a new commission template
   * @param {Object} data - Commission template data
   * @returns {Promise<Object>} Created commission template data
   */
  async createCommissionTemplate(data) {
    return this.post('/api/commission_templates', { data });
  }

  /**
   * Update a commission template
   * @param {number} templateId - Template ID
   * @param {Object} data - Commission template data
   * @returns {Promise<Object>} Updated commission template data
   */
  async patchCommissionTemplate(templateId, data) {
    return this.patch(`/api/commission_templates/${templateId}`, { data });
  }

  /**
   * Delete a commission template
   * @param {number} templateId - Template ID
   * @returns {Promise<Object>} Deletion result
   */
  async deleteCommissionTemplate(templateId) {
    return this.delete(`/api/commission_templates/${templateId}`);
  }

  /**
   * Partially update commission templates in bulk
   * @param {SWQueryBuilder} [queryBuilder] - Optional query builder for filtering
   * @param {Object} data - Partial templates data
   * @returns {Promise<Object>} Updated templates data
   */
  async patchCommissionTemplates(queryBuilder = null, data) {
    return this.patch('/api/commission_templates', { queryBuilder, data });
  }


  // =============================================================================
  // COMMISSION USER USERS ENDPOINTS
  // =============================================================================
  /**
   * Get commission users meta from SW API
   * @param {SWQueryBuilder} [queryBuilder] - Optional query builder for filtering and pagination
   * @returns {Promise<Object>} Commission users meta data
   */
  async getCommissionUsersMeta(queryBuilder = null) {
    return this.getEntityMeta('commission_user_userss', queryBuilder);
  }

  /**
   * Get commission users from SW API
   * @param {SWQueryBuilder} [queryBuilder] - Optional query builder for filtering
   * @returns {Promise<Object>} Commission users data
   */
  async getCommissionUsers(queryBuilder = null) {
    return this.get('/api/commission_user_userss', { queryBuilder });
  }

  /**
   * Get a specific commission user by ID
   * @param {number} userId - User ID
   * @param {SWQueryBuilder} [queryBuilder] - Optional query builder for filtering
   * @returns {Promise<Object>} Commission user data
   */
  async getCommissionUser(userId, queryBuilder = null) {
    return this.get(`/api/commission_user_userss/${userId}`, { queryBuilder });
  }

  /**
   * Create a new commission user
   * @param {Object} data - Commission user data
   * @returns {Promise<Object>} Created commission user data
   */
  async createCommissionUser(data) {
    return this.post('/api/commission_user_userss', { data });
  }

  /**
   * Update a commission user
   * @param {number} userId - User ID
   * @param {Object} data - Commission user data
   * @returns {Promise<Object>} Updated commission user data
   */
  async patchCommissionUser(userId, data) {
    return this.patch(`/api/commission_user_userss/${userId}`, { data });
  }

  /**
   * Delete a commission user
   * @param {number} userId - User ID
   * @returns {Promise<Object>} Deletion result
   */
  async deleteCommissionUser(userId) {
    return this.delete(`/api/commission_user_userss/${userId}`);
  }

  /**
   * Partially update commission users in bulk
   * @param {SWQueryBuilder} [queryBuilder] - Optional query builder for filtering
   * @param {Object} data - Partial users data
   * @returns {Promise<Object>} Updated users data
   */
  async patchCommissionUsers(queryBuilder = null, data) {
    return this.patch('/api/commission_user_userss', { queryBuilder, data });
  }


  // =============================================================================
  // KANBANS ENDPOINTS
  // =============================================================================

  /**
   * Get kanbans meta from SW API
   * @param {SWQueryBuilder} [queryBuilder] - Optional query builder for filtering
   *  @return {Promise<Object>} Kanbans meta data
   */ 
  async getKanbansMeta(queryBuilder = null) {
    return this.getEntityMeta('kanbans', queryBuilder);
  }

  /**
   * Get kanbans from SW API
   * @param {SWQueryBuilder} [queryBuilder] - Optional query builder for filtering
   * @returns {Promise<Object>} Kanbans data
   */
  async getKanbans(queryBuilder = null) {
    return this.get('/api/kanbans', { queryBuilder });
  }

  /**
   * Get a specific kanban by ID
   * @param {number} kanbanId - Kanban ID
   * @param {SWQueryBuilder} [queryBuilder] - Optional query builder for filtering
   * @returns {Promise<Object>} Kanban data
   */
  async getKanban(kanbanId, queryBuilder = null) {
    return this.get(`/api/kanbans/${kanbanId}`, { queryBuilder });
  }

  /**
   * Create a new kanban
   * @param {Object} data - Kanban data
   * @returns {Promise<Object>} Created kanban data
   */
  async createKanban(data) {
    return this.post('/api/kanbans', { data });
  }

  /**
   * Update a kanban
   * @param {number} kanbanId - Kanban ID
   * @param {Object} data - Kanban data
   * @returns {Promise<Object>} Updated kanban data
   */
  async patchKanban(kanbanId, data) {
    return this.patch(`/api/kanbans/${kanbanId}`, { data });
  }

  /**
   * Delete a kanban
   * @param {number} kanbanId - Kanban ID
   * @returns {Promise<Object>} Deletion result
   */
  async deleteKanban(kanbanId) {
    return this.delete(`/api/kanbans/${kanbanId}`);
  }

  /**
   * Partially update kanbans in bulk
   * @param {SWQueryBuilder} [queryBuilder] - Optional query builder for filtering
   * @param {Object} data - Partial kanbans data
   * @returns {Promise<Object>} Updated kanbans data
   */
  async patchKanbans(queryBuilder = null, data) {
    return this.patch('/api/kanbans', { queryBuilder, data });
  }


  // =============================================================================
  // FILES ENDPOINTS
  // =============================================================================

  /**
   * Delete File by ID
   * @param {number} fileId - File ID
   * @returns {Promise<Object>} Deletion result
   */
  async deleteFile(fileId) {
    return this.delete(`/api/files/${fileId}`);
  }

  /**
   * Patch File by ID
   * @param {number} fileId - File ID
   * @param {Object} data - Partial file data
   * @returns {Promise<Object>} Updated file data
   */
  async patchFile(fileId, data) {
    return this.patch(`/api/files/${fileId}`, { data });
  }

  /**
   * Create a new file record
   * @param {Object} data - File data
   * @returns {Promise<Object>} Created file data
   */
  async createFile(data) {
    return this.post('/api/files', { data });
  }

  // =============================================================================
  // PLACES ENDPOINTS
  // =============================================================================

  /**
   * Get places meta from SW API
   * @param {SWQueryBuilder} [queryBuilder] - Optional query builder for filtering
   * @returns {Promise<Object>} Places meta data
   */
  async getPlacesMeta(queryBuilder = null) {
    return this.getEntityMeta('places', queryBuilder);
  }

  /**
   * Get places from SW API
   * @param {SWQueryBuilder} [queryBuilder] - Optional query builder for filtering
   * @returns {Promise<Object>} Places data
   */
  async getPlaces(queryBuilder = null) {
    return this.get('/api/places', { queryBuilder });
  }

  /**
   * Get a specific place by ID
   * @param {number} placeId - Place ID
   * @param {SWQueryBuilder} [queryBuilder] - Optional query builder for filtering
   * @returns {Promise<Object>} Place data
   */
  async getPlace(placeId, queryBuilder = null) {
    return this.get(`/api/places/${placeId}`, { queryBuilder });
  }

  /**
   * Create a new place
   * @param {Object} data - Place data
   * @returns {Promise<Object>} Created place data
   */
  async createPlace(data) {
    return this.post('/api/places', { data });
  }

  /**
   * Update a place
   * @param {number} placeId - Place ID
   * @param {Object} data - Place data
   * @returns {Promise<Object>} Updated place data
   */
  async patchPlace(placeId, data) {
    return this.patch(`/api/places/${placeId}`, { data });
  }

  /**
   * Delete a place
   * @param {number} placeId - Place ID
   * @returns {Promise<Object>} Deletion result
   */
  async deletePlace(placeId) {
    return this.delete(`/api/places/${placeId}`);
  }

  /**
   * Partially update places in bulk
   * @param {SWQueryBuilder} [queryBuilder] - Optional query builder for filtering
   * @param {Object} data - Partial places data
   * @returns {Promise<Object>} Updated places data
   */
  async patchPlaces(queryBuilder = null, data) {
    return this.patch('/api/places', { queryBuilder, data });
  }

  // =============================================================================
  // PLACE ATTRIBUTES ENDPOINTS
  // =============================================================================

  /**
   * Get place attributes meta from SW API
   * @param {SWQueryBuilder} [queryBuilder] - Optional query builder for filtering
   * @returns {Promise<Object>} Place attributes meta data
   */
  async getPlaceAttributesMeta(queryBuilder = null) {
    return this.getEntityMeta('place_attributes', queryBuilder);
  }

  /**
   * Get place attributes from SW API
   * @param {SWQueryBuilder} [queryBuilder] - Optional query builder for filtering
   * @returns {Promise<Object>} Place attributes data
   */
  async getPlaceAttributes(queryBuilder = null) {
    return this.get('/api/place_attributes', { queryBuilder });
  }

  /**
   * Get a specific place attribute by ID
   * @param {number} attributeId - Attribute ID
   * @param {SWQueryBuilder} [queryBuilder] - Optional query builder for filtering
   * @returns {Promise<Object>} Place attribute data
   */
  async getPlaceAttribute(attributeId, queryBuilder = null) {
    return this.get(`/api/place_attributes/${attributeId}`, { queryBuilder });
  }

  /**
   * Create a new place attribute
   * @param {Object} data - Place attribute data
   * @returns {Promise<Object>} Created place attribute data
   */
  async createPlaceAttribute(data) {
    return this.post('/api/place_attributes', { data });
  }

  /**
   * Update a place attribute
   * @param {number} attributeId - Attribute ID
   * @param {Object} data - Place attribute data
   * @returns {Promise<Object>} Updated place attribute data
   */
  async patchPlaceAttribute(attributeId, data) {
    return this.patch(`/api/place_attributes/${attributeId}`, { data });
  }

  /**
   * Delete a place attribute
   * @param {number} attributeId - Attribute ID
   * @returns {Promise<Object>} Deletion result
   */
  async deletePlaceAttribute(attributeId) {
    return this.delete(`/api/place_attributes/${attributeId}`);
  }

  /**
   * Partially update place attributes in bulk
   * @param {SWQueryBuilder} [queryBuilder] - Optional query builder for filtering
   * @param {Object} data - Partial place attributes data
   * @returns {Promise<Object>} Updated place attributes data
   */
  async patchPlaceAttributes(queryBuilder = null, data) {
    return this.patch('/api/place_attributes', { queryBuilder, data });
  }

  // =============================================================================
  // PRODUCTS ENDPOINTS
  // =============================================================================

  /**
   * Get products meta from SW API
   * @param {SWQueryBuilder} [queryBuilder] - Optional query builder for filtering
   * @returns {Promise<Object>} Products meta data
   * 
   */
  async getProductsMeta(queryBuilder = null) {
    return this.getEntityMeta('products', queryBuilder);
  }

  /**
   * Get products from SW API
   * @param {SWQueryBuilder} [queryBuilder] - Optional query builder for filtering and pagination
   * @returns {Promise<Object>} Products data
   */
  async getProducts(queryBuilder = null) {
    return this.get('/api/products', { queryBuilder });
  }

  /**
   * Get a specific product by ID
   * @param {number} productId - Product ID
   * @param {SWQueryBuilder} [queryBuilder] - Optional query builder for filtering
   * @returns {Promise<Object>} Product data
   */
  async getProduct(productId, queryBuilder = null) {
    return this.get(`/api/products/${productId}`, { queryBuilder });
  }

  /**
   * Create a new product
   * @param {Object} data - Product data
   * @returns {Promise<Object>} Created product data
   */
  async createProduct(data) {
    return this.post('/api/products', { data });
  }

  /**
   * Update a product
   * @param {number} productId - Product ID
   * @param {Object} data - Product data
   * @returns {Promise<Object>} Updated product data
   */
  async patchProduct(productId, data) {
    return this.patch(`/api/products/${productId}`, { data });
  }

  /**
   * Delete a product
   * @param {number} productId - Product ID
   * @returns {Promise<Object>} Deletion result
   */
  async deleteProduct(productId) {
    return this.delete(`/api/products/${productId}`);
  }

  /**
   * Partially update products in bulk
   * @param {SWQueryBuilder} [queryBuilder] - Optional query builder for filtering
   * @param {Object} data - Partial products data
   * @returns {Promise<Object>} Updated products data
   */
  async patchProducts(queryBuilder = null, data) {
    return this.patch('/api/products', { queryBuilder, data });
  }

  // =============================================================================
  // PRODUCT ATTRIBUTES ENDPOINTS
  // =============================================================================

  /**
   * Get product attributes meta from SW API
   * @param {SWQueryBuilder} [queryBuilder] - Optional query builder for filtering
   * @returns {Promise<Object>} Product attributes meta data
   */
  async getProductAttributesMeta(queryBuilder = null) {
    return this.getEntityMeta('product_attributes', queryBuilder);
  }

  /**
   * Get product attributes from SW API
   * @param {SWQueryBuilder} [queryBuilder] - Optional query builder for filtering
   * @returns {Promise<Object>} Product attributes data
   */
  async getProductAttributes(queryBuilder = null) {
    return this.get('/api/product_attributes', { queryBuilder });
  }

  /**
   * Get a specific product attribute by ID
   * @param {number} attributeId - Attribute ID
   * @param {SWQueryBuilder} [queryBuilder] - Optional query builder for filtering
   * @returns {Promise<Object>} Product attribute data
   */
  async getProductAttribute(attributeId, queryBuilder = null) {
    return this.get(`/api/product_attributes/${attributeId}`, { queryBuilder });
  }

  /**
   * Create a new product attribute
   * @param {Object} data - Product attribute data
   * @returns {Promise<Object>} Created product attribute data
   */
  async createProductAttribute(data) {
    return this.post('/api/product_attributes', { data });
  }

  /**
   * Update a product attribute
   * @param {number} attributeId - Attribute ID
   * @param {Object} data - Product attribute data
   * @returns {Promise<Object>} Updated product attribute data
   */
  async patchProductAttribute(attributeId, data) {
    return this.patch(`/api/product_attributes/${attributeId}`, { data });
  }

  /**
   * Delete a product attribute
   * @param {number} attributeId - Attribute ID
   * @returns {Promise<Object>} Deletion result
   */
  async deleteProductAttribute(attributeId) {
    return this.delete(`/api/product_attributes/${attributeId}`);
  }

  /**
   * Partially update product attributes in bulk
   * @param {SWQueryBuilder} [queryBuilder] - Optional query builder for filtering
   * @param {Object} data - Partial product attributes data
   * @returns {Promise<Object>} Updated product attributes data
   */
  async patchProductAttributes(queryBuilder = null, data) {
    return this.patch('/api/product_attributes', { queryBuilder, data });
  }


  // =============================================================================
  // PRODUCT CATEGORIES ENDPOINTS
  // =============================================================================
  /**
   * Get product categories meta from SW API
   * @param {SWQueryBuilder} [queryBuilder] - Optional query builder for filtering
   * @returns {Promise<Object>} Product categories meta data
   */
  async getProductCategoriesMeta(queryBuilder = null) {
    return this.getEntityMeta('product_categories', queryBuilder);
  }

  /**
   * Get product categories from SW API
   * @param {SWQueryBuilder} [queryBuilder] - Optional query builder for filtering
   * @returns {Promise<Object>} Product categories data
   */
  async getProductCategories(queryBuilder = null) {
    return this.get('/api/product_categories', { queryBuilder });
  }

  /**
   * Get a specific product category by ID
   * @param {number} categoryId - Category ID
   * @param {SWQueryBuilder} [queryBuilder] - Optional query builder for filtering
   * @returns {Promise<Object>} Product category data
   */
  async getProductCategory(categoryId, queryBuilder = null) {
    return this.get(`/api/product_categories/${categoryId}`, { queryBuilder });
  }

  /**
   * Create a new product category
   * @param {Object} data - Product category data
   * @returns {Promise<Object>} Created product category data
   */
  async createProductCategory(data) {
    return this.post('/api/product_categories', { data });
  }

  /**
   * Update a product category
   * @param {number} categoryId - Category ID
   * @param {Object} data - Product category data
   * @returns {Promise<Object>} Updated product category data
   */
  async patchProductCategory(categoryId, data) {
    return this.patch(`/api/product_categories/${categoryId}`, { data });
  }

  /**
   * Delete a product category
   * @param {number} categoryId - Category ID
   * @returns {Promise<Object>} Deletion result
   */
  async deleteProductCategory(categoryId) {
    return this.delete(`/api/product_categories/${categoryId}`);
  }

  /**
   * Partially update product categories in bulk
   * @param {SWQueryBuilder} [queryBuilder] - Optional query builder for filtering
   * @param {Object} data - Partial product categories data
   * @returns {Promise<Object>} Updated product categories data
   */
  async patchProductCategories(queryBuilder = null, data) {
    return this.patch('/api/product_categories', { queryBuilder, data });
  }


  // =============================================================================
  // PRODUCT TEMPLATES ENDPOINTS
  // =============================================================================

  /**
   * Get product templates meta from SW API
   * @param {SWQueryBuilder} [queryBuilder] - Optional query builder for filtering
   * @returns {Promise<Object>} Product templates meta data
   */
  async getProductTemplatesMeta(queryBuilder = null) {
    return this.getEntityMeta('product_templates', queryBuilder);
  }

  /**
   * Get product templates from SW API
   * @param {SWQueryBuilder} [queryBuilder] - Optional query builder for filtering
   * @returns {Promise<Object>} Product templates data
   */
  async getProductTemplates(queryBuilder = null) {
    return this.get('/api/product_templates', { queryBuilder });
  }

  /**
   * Get a specific product template by ID
   * @param {number} templateId - Template ID
   * @param {SWQueryBuilder} [queryBuilder] - Optional query builder for filtering
   * @returns {Promise<Object>} Product template data
   */
  async getProductTemplate(templateId, queryBuilder = null) {
    return this.get(`/api/product_templates/${templateId}`, { queryBuilder });
  }

  /**
   * Create a new product template
   * @param {Object} data - Product template data
   * @returns {Promise<Object>} Created product template data
   */
  async createProductTemplate(data) {
    return this.post('/api/product_templates', { data });
  }

  /**
   * Update a product template
   * @param {number} templateId - Template ID
   * @param {Object} data - Product template data
   * @returns {Promise<Object>} Updated product template data
   */
  async patchProductTemplate(templateId, data) {
    return this.patch(`/api/product_templates/${templateId}`, { data });
  }

  /**
   * Delete a product template
   * @param {number} templateId - Template ID
   * @returns {Promise<Object>} Deletion result
   */
  async deleteProductTemplate(templateId) {
    return this.delete(`/api/product_templates/${templateId}`);
  }

  /**
   * Partially update product templates in bulk
   * @param {SWQueryBuilder} [queryBuilder] - Optional query builder for filtering
   * @param {Object} data - Partial product templates data
   * @returns {Promise<Object>} Updated product templates data
   */
  async patchProductTemplates(queryBuilder = null, data) {
    return this.patch('/api/product_templates', { queryBuilder, data });
  }


  // =============================================================================
  // SERVICED PRODUCTS ENDPOINTS
  // =============================================================================
  /**
   * Get serviced products meta from SW API
   * @param {SWQueryBuilder} [queryBuilder] - Optional query builder for filtering
   * @returns {Promise<Object>} Serviced products meta data
   */

  async getServicedProductsMeta(queryBuilder = null) {
    return this.getEntityMeta('serviced_products', queryBuilder);
  }

  /**
   * Get serviced products from SW API
   * @param {SWQueryBuilder} [queryBuilder] - Optional query builder for filtering
   * @returns {Promise<Object>} Serviced products data
   */
  async getServicedProducts(queryBuilder = null) {
    return this.get('/api/serviced_products', { queryBuilder });
  }

  /**
   * Get a specific serviced product by ID
   * @param {number} servicedProductId - Serviced Product ID
   * @param {SWQueryBuilder} [queryBuilder] - Optional query builder for filtering
   * @returns {Promise<Object>} Serviced product data
   */
  async getServicedProduct(servicedProductId, queryBuilder = null) {
    return this.get(`/api/serviced_products/${servicedProductId}`, { queryBuilder
    });
  }

  /**
   * Create a new serviced product
   * @param {Object} data - Serviced product data
   * @returns {Promise<Object>} Created serviced product data
   */
  async createServicedProduct(data) {
    return this.post('/api/serviced_products', { data });
  }

  /**
   * Update a serviced product
   *  @param {number} servicedProductId - Serviced Product ID
   * @param {Object} data - Serviced product data
   * @returns {Promise<Object>} Updated serviced product data
   */
  async patchServicedProduct(servicedProductId, data) {
    return this.patch(`/api/serviced_products/${servicedProductId}`, { data });
  }

  /**
   * Delete a serviced product
   * @param {number} servicedProductId - Serviced Product ID
   * @returns {Promise<Object>} Deletion result
   */
  async deleteServicedProduct(servicedProductId) {
    return this.delete(`/api/serviced_products/${servicedProductId}`);
  }

  /**
   * Partially update serviced products in bulk
   * @param {SWQueryBuilder} [queryBuilder] - Optional query builder for filtering
   * @param {Object} data - Partial serviced products data
   * @returns {Promise<Object>} Updated serviced products data
   */
  async patchServicedProducts(queryBuilder = null, data) {
    return this.patch('/api/serviced_products', { queryBuilder, data });
  }

  // =============================================================================
  // SERVICED PRODUCT ATTRIBUTES ENDPOINTS
  // =============================================================================
  /**
   * Get serviced product attributes meta from SW API
   * @param {SWQueryBuilder} [queryBuilder] - Optional query builder for filtering
   * @returns {Promise<Object>} Serviced product attributes meta data
   */
  async getServicedProductAttributesMeta(queryBuilder = null) {
    return this.getEntityMeta('serviced_product_attributes', queryBuilder);
  }

  /**
   * Get serviced product attributes from SW API
   * @param {SWQueryBuilder} [queryBuilder] - Optional query builder for filtering
   * @returns {Promise<Object>} Serviced product attributes data
   */
  async getServicedProductAttributes(queryBuilder = null) {
    return this.get('/api/serviced_product_attributes', { queryBuilder });
  }

  /**
   * Get a specific serviced product attribute by ID
   * @param {number} attributeId - Attribute ID
   * @param {SWQueryBuilder} [queryBuilder] - Optional query builder for filtering
   * @returns {Promise<Object>} Serviced product attribute data
   */
  async getServicedProductAttribute(attributeId, queryBuilder = null) {
    return this.get(`/api/serviced_product_attributes/${attributeId}`, { queryBuilder });
  }

  /**
   * Create a new serviced product attribute
   * @param {Object} data - Serviced product attribute data
   * @returns {Promise<Object>} Created serviced product attribute data
   */
  async createServicedProductAttribute(data) {
    return this.post('/api/serviced_product_attributes', { data });
  } 

  /**
   * Update a serviced product attribute
   * @param {number} attributeId - Attribute ID
   * @param {Object} data - Serviced product attribute data
   * @returns {Promise<Object>} Updated serviced product attribute data
   */
  async patchServicedProductAttribute(attributeId, data) {
    return this.patch(`/api/serviced_product_attributes/${attributeId}`, { data });
  }

  /**
   * Delete a serviced product attribute
   * @param {number} attributeId - Attribute ID
   * @returns {Promise<Object>} Deletion result
   */
  async deleteServicedProductAttribute(attributeId) {
    return this.delete(`/api/serviced_product_attributes/${attributeId}`);
  }

  /**
   * Partially update serviced product attributes in bulk
   * @param {SWQueryBuilder} [queryBuilder] - Optional query builder for filtering
   * @param {Object} data - Partial serviced product attributes data
   * @returns {Promise<Object>} Updated serviced product attributes data
   */
  async patchServicedProductAttributes(queryBuilder = null, data) {
    return this.patch('/api/serviced_product_attributes', { queryBuilder, data });
  }


  // =============================================================================
  // USER PROFILES ENDPOINTS
  // =============================================================================
  
  /**
   * Get user profiles meta from SW API
   * @param {SWQueryBuilder} [queryBuilder] - Optional query builder for filtering
   * @returns {Promise<Object>} User profiles meta data
   */
  async getUserProfilesMeta(queryBuilder = null) {
    return this.getEntityMeta('user_profiles', queryBuilder);
  }

  /**
   * Get user profiles from SW API
   * @param {SWQueryBuilder} [queryBuilder] - Optional query builder for filtering
   * @returns {Promise<Object>} User profiles data
   */
  async getUserProfiles(queryBuilder = null) {
    return this.get('/api/user_profiles', { queryBuilder });
  }

  /**
   * Get a specific user profile by ID
   * @param {number} profileId - Profile ID
   * @param {SWQueryBuilder} [queryBuilder] - Optional query builder for filtering
   * @returns {Promise<Object>} User profile data
   */
  async getUserProfile(profileId, queryBuilder = null) {
    return this.get(`/api/user_profiles/${profileId}`, { queryBuilder });
  }

  /**
   * Create a new user profile
   * @param {Object} data - User profile data
   * @returns {Promise<Object>} Created user profile data
   */
  async createUserProfile(data) {
    return this.post('/api/user_profiles', { data });
  }

  /**
   * Update a user profile
   * @param {number} profileId - Profile ID
   * @param {Object} data - User profile data
   * @returns {Promise<Object>} Updated user profile data
   */
  async patchUserProfile(profileId, data) {
    return this.patch(`/api/user_profiles/${profileId}`, { data });
  }

  /**
   * Delete a user profile
   * @param {number} profileId - Profile ID
   * @returns {Promise<Object>} Deletion result
   */
  async deleteUserProfile(profileId) {
    return this.delete(`/api/user_profiles/${profileId}`);
  }

  /**
   * Partially update user profiles in bulk
   * @param {SWQueryBuilder} [queryBuilder] - Optional query builder for filtering
   * @param {Object} data - Partial user profiles data
   * @returns {Promise<Object>} Updated user profiles data
   */
  async patchUserProfiles(queryBuilder = null, data) {
    return this.patch('/api/user_profiles', { queryBuilder, data });
  }


  // =============================================================================
  // USER USERS ENDPOINTS
  // =============================================================================

  /**
   * Get user users meta from SW API
   * @param {SWQueryBuilder} [queryBuilder] - Optional query builder for filtering
   * @returns {Promise<Object>} User users meta data
   */
  async getUsersMeta(queryBuilder = null) {
    return this.getEntityMeta('user_users', queryBuilder);
  }
  

  /**
   * Get user users from SW API
   * @param {SWQueryBuilder} [queryBuilder] - Optional query builder for filtering
   * @returns {Promise<Object>} User users data
   */
  async getUsers(queryBuilder = null) {
    return this.get('/api/user_users', { queryBuilder });
  }

  /**
   * Get a specific user by ID
   * @param {number} userId - User ID
   * @param {SWQueryBuilder} [queryBuilder] - Optional query builder for filtering
   * @returns {Promise<Object>} User data
   */
  async getUser(userId, queryBuilder = null) {
    return this.get(`/api/user_users/${userId}`, { queryBuilder });
  }

  /**
   * Create a new user
   * @param {Object} data - User data
   * @returns {Promise<Object>} Created user data
   */
  async createUser(data) {
    return this.post('/api/user_users', { data });
  }
  /**
   * Update a user
   * @param {number} userId - User ID
   * @param {Object} data - User data
   * @returns {Promise<Object>} Updated user data
   */
  async patchUser(userId, data) {
    return this.patch(`/api/user_users/${userId}`, { data });
  }

  /**
   * Delete a user
   * @param {number} userId - User ID
   * @returns {Promise<Object>} Deletion result
   */
  async deleteUser(userId) {
    return this.delete(`/api/user_users/${userId}`);
  }

  /**
   * Partially update users in bulk
   * @param {SWQueryBuilder} [queryBuilder] - Optional query builder for filtering
   * @param {Object} data - Partial users data
   * @returns {Promise<Object>} Updated users data
   */
  async patchUsers(queryBuilder = null, data) {
    return this.patch('/api/user_users', { queryBuilder, data });
  }


  // =============================================================================
  // USER USER ATTRIBUTES ENDPOINTS
  // =============================================================================
  /**
   * Get user attributes meta from SW API
   * @param {SWQueryBuilder} [queryBuilder] - Optional query builder for filtering
   * @returns {Promise<Object>} User attributes meta data
   */
  async getUserAttributesMeta(queryBuilder = null) {
    return this.getEntityMeta('user_user_attributes', queryBuilder);
  }

  /**
   * Get user attributes from SW API
   * @param {SWQueryBuilder} [queryBuilder] - Optional query builder for filtering
   * @returns {Promise<Object>} User attributes data
   */
  async getUserAttributes(queryBuilder = null) {
    return this.get('/api/user_user_attributes', { queryBuilder });
  }

  /**
   * Get a specific user attribute by ID
   * @param {number} attributeId - Attribute ID
   * @param {SWQueryBuilder} [queryBuilder] - Optional query builder for filtering
   * @returns {Promise<Object>} User attribute data
   */
  async getUserAttribute(attributeId, queryBuilder = null) {
    return this.get(`/api/user_user_attributes/${attributeId}`, { queryBuilder });
  }

  /**
   * Create a new user attribute
   * @param {Object} data - User attribute data
   * @returns {Promise<Object>} Created user attribute data
   */
  async createUserAttribute(data) {
    return this.post('/api/user_user_attributes', { data });
  }

  /**
   * Update a user attribute
   * @param {number} attributeId - Attribute ID
   *  @param {Object} data - User attribute data
   * @returns {Promise<Object>} Updated user attribute data
   */
  async patchUserAttribute(attributeId, data) {
    return this.patch(`/api/user_user_attributes/${attributeId}`, { data });
  }

  /**
   * Delete a user attribute
   * @param {number} attributeId - Attribute ID
   * @returns {Promise<Object>} Deletion result
   */
  async deleteUserAttribute(attributeId) {
    return this.delete(`/api/user_user_attributes/${attributeId}`);
  }

  /**
   * Partially update user attributes in bulk
   * @param {SWQueryBuilder} [queryBuilder] - Optional query builder for filtering
   * @param {Object} data - Partial user attributes data
   * @returns {Promise<Object>} Updated user attributes data
   */
  async patchUserAttributes(queryBuilder = null, data) {
    return this.patch('/api/user_user_attributes', { queryBuilder, data });
  }


  // =============================================================================
  // USER USER HISTORIES ENDPOINTS
  // =============================================================================
  /**
   * Get user histories meta from SW API
   * @param {SWQueryBuilder} [queryBuilder] - Optional query builder for filtering
   * @returns {Promise<Object>} User histories meta data
   */
  async getUserHistoriesMeta(queryBuilder = null) {
    return this.getEntityMeta('user_user_histories', queryBuilder);
  }

  /**
   * Get user histories from SW API
   * @param {SWQueryBuilder} [queryBuilder] - Optional query builder for filtering
   * @returns {Promise<Object>} User histories data
   */
  async getUserHistories(queryBuilder = null) {
    return this.get('/api/user_user_histories', { queryBuilder });
  }
  
  /**
   * Get a specific user history by ID
   * @param {number} historyId - History ID
   * @param {SWQueryBuilder} [queryBuilder] - Optional query builder for filtering
   * @returns {Promise<Object>} User history data
   */
  async getUserHistory(historyId, queryBuilder = null) {
    return this.get(`/api/user_user_histories/${historyId}`, { queryBuilder });
  }

  /**
   * Create a new user history
   * @param {Object} data - User history data
   * @returns {Promise<Object>} Created user history data
   */
  async createUserHistory(data) {
    return this.post('/api/user_user_histories', { data });
  }

  /**
   * Update a user history
   * @param {number} historyId - History ID
   * @param {Object} data - User history data
   * @returns {Promise<Object>} Updated user history data
   */
  async patchUserHistory(historyId, data) {
    return this.patch(`/api/user_user_histories/${historyId}`, { data });
  }

  /**
   * Delete a user history
   * @param {number} historyId - History ID
   * @returns {Promise<Object>} Deletion result
   */
  async deleteUserHistory(historyId) {
    return this.delete(`/api/user_user_histories/${historyId}`);
  }

  /**
   * Partially update user histories in bulk
   * @param {SWQueryBuilder} [queryBuilder] - Optional query builder for filtering
   * @param {Object} data - Partial user histories data
   * @returns {Promise<Object>} Updated user histories data
   */
  async patchUserHistories(queryBuilder = null, data) {
    return this.patch('/api/user_user_histories', { queryBuilder, data });
  }



  // =============================================================================
  // FILE UPLOAD ENDPOINTS
  // =============================================================================

  /**
   * Upload a file
   * @param {Buffer|File} file - File data to upload
   * @param {string} filename - Name of the file
   * @param {Object} [options={}] - Additional upload options
   * @returns {Promise<Object>} Upload result
   */
  async uploadFile(file, filename, options = {}) {
    const FormData = require('form-data');
    const formData = new FormData();
    
    formData.append('file', file, filename);
    
    // Add any additional form fields
    Object.entries(options).forEach(([key, value]) => {
      formData.append(key, value);
    });

    return this.post('/api/files/upload', {
      data: formData,
      headers: {
        ...formData.getHeaders(),
      },
    });
  }

  // =============================================================================
  // ADDITIONAL UTILITY METHODS
  // =============================================================================

  /**
   * Get home data
   * @returns {Promise<Object>} Home data
   */
  async getHome() {
    return this.get('/api/home');
  }

  /**
   * Get additional i18n data for a specific module.
   * @param {string} module - The module name to fetch i18n data for.
   * @param {SWQueryBuilder} [queryBuilder] - Optional query builder for filtering and pagination.
   * @returns {Promise<Object>} Additional i18n data for the specified module.
   */
  async getAdditionalI18ns(module, queryBuilder = null) {
    return this.get(`/api/additional_i18ns/${module}`, { queryBuilder });
  }

  /**
   * Get ODBC reports for a specific entity
   * @param {string} entityType - The entity type (e.g., 'account_companies')
   * @param {SWQueryBuilder} [queryBuilder] - Optional query builder for filtering and pagination
   * @returns {Promise<Object>} ODBC reports data
   */
  async getOdbcReports(entityType, queryBuilder = null) {
    return this.get(`/api/${entityType}/odbc_reports`, { queryBuilder });
  }

  /**
   * Get a specific ODBC report
   * @param {string} entityType - The entity type
   * @param {number} entityId - The entity ID
   * @param {number} reportId - The report ID
   * @param {SWQueryBuilder} [queryBuilder] - Optional query builder for filtering
   * @returns {Promise<Object>} ODBC report data
   */
  async getOdbcReport(entityType, entityId, reportId, queryBuilder = null) {
    return this.get(`/api/${entityType}/${entityId}/odbc_reports/${reportId}`, { queryBuilder });
  }
}

module.exports = {
  SWApiClient
};