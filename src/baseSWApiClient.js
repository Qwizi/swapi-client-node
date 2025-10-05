const axios = require('axios');
const { SWException } = require('./exceptions');

/**
 * Asynchronous client for the Serwis Planner API.
 *
 * This client handles HTTP requests to the API, including authentication,
 * rate limiting, and error handling. It provides methods for making GET, POST,
 * PUT, and DELETE requests.
 */
class BaseSWApiClient {
  /**
   * Initializes the API client.
   *
   * @param {string} apiUrl - The base URL of the Serwis Planner API.
   * @param {string} [token] - An optional authentication token to use for requests.
   * @param {number} [timeout=30000] - The request timeout in milliseconds.
   * @param {string} [userAgent] - The User-Agent header for requests.
   */
  constructor(
    apiUrl,
    token = null,
    timeout = 30000,
    userAgent = 'SWApiClient/1.0 (Node.js client)'
  ) {
    this.apiUrl = apiUrl.replace(/\/$/, ''); // Remove trailing slash
    this._token = token;
    this.timeout = timeout;
    this.userAgent = userAgent;
    this._client = null;
    this._initialized = false;
  }

  /**
   * Initialize the HTTP client with proper headers
   * @private
   */
  _initializeClient() {
    if (this._initialized) return;

    const headers = {
      'Content-Type': 'application/json',
      'Accept': 'application/json',
      'User-Agent': this.userAgent,
    };

    if (this._token) {
      headers['Authorization'] = `Bearer ${this._token}`;
    }

    this._client = axios.create({
      baseURL: this.apiUrl,
      timeout: this.timeout,
      headers: headers,
    });

    // Add response interceptor for error handling
    this._client.interceptors.response.use(
      (response) => response,
      (error) => {
        if (error.response) {
          // The request was made and the server responded with a status code
          // that falls out of the range of 2xx
          const message = `API request failed: ${error.response.status} ${error.response.data || error.response.statusText}`;
          throw new SWException(message, error);
        } else if (error.request) {
          // The request was made but no response was received
          throw new SWException('No response received from server', error);
        } else {
          // Something happened in setting up the request that triggered an Error
          throw new SWException(`Request setup error: ${error.message}`, error);
        }
      }
    );

    this._initialized = true;
  }

  /**
   * Set the authentication token and update client headers
   * @param {string} token - The authentication token
   */
  setToken(token) {
    this._token = token;
    if (this._client) {
      this._client.defaults.headers['Authorization'] = `Bearer ${token}`;
    }
  }

  /**
   * Makes an HTTP request to the API.
   *
   * @param {string} method - The HTTP method (GET, POST, PUT, DELETE).
   * @param {string} path - The API endpoint path.
   * @param {Object} [options={}] - Additional options for the request.
   * @param {SWQueryBuilder} [options.queryBuilder] - Query builder instance for query parameters.
   * @param {Object} [options.data] - Request body data.
   * @param {Object} [options.params] - URL query parameters.
   * @returns {Promise<Object>} The JSON response data.
   *
   * @throws {SWException} If the API returns an error.
   */
  async request(method, path, options = {}) {
    this._initializeClient();

    const { queryBuilder, data, params = {}, ...otherOptions } = options;

    // Merge query builder params with existing params
    let finalParams = { ...params };
    if (queryBuilder) {
      finalParams = { ...finalParams, ...queryBuilder.build() };
    }

    const requestConfig = {
      method: method.toLowerCase(),
      url: path,
      params: finalParams,
      ...otherOptions,
    };

    // Add data for POST/PUT/PATCH requests
    if (data && ['post', 'put', 'patch'].includes(method.toLowerCase())) {
      requestConfig.data = data;
    }

    try {
      const response = await this._client.request(requestConfig);
      return response.data;
    } catch (error) {
      if (error instanceof SWException) {
        throw error;
      }
      throw new SWException(`An unexpected error occurred: ${error.message}`, error);
    }
  }

  /**
   * Performs a GET request.
   * @param {string} path - The API endpoint path.
   * @param {Object} [options={}] - Request options.
   * @returns {Promise<Object>}
   */
  async get(path, options = {}) {
    return this.request('GET', path, options);
  }

  /**
   * Performs a POST request.
   * @param {string} path - The API endpoint path.
   * @param {Object} [options={}] - Request options.
   * @returns {Promise<Object>}
   */
  async post(path, options = {}) {
    return this.request('POST', path, options);
  }

  /**
   * Performs a PUT request.
   * @param {string} path - The API endpoint path.
   * @param {Object} [options={}] - Request options.
   * @returns {Promise<Object>}
   */
  async put(path, options = {}) {
    return this.request('PUT', path, options);
  }

  /**
   * Performs a PATCH request.
   * @param {string} path - The API endpoint path.
   * @param {Object} [options={}] - Request options.
   * @returns {Promise<Object>}
   */
  async patch(path, options = {}) {
    return this.request('PATCH', path, options);
  }

  /**
   * Performs a DELETE request.
   * @param {string} path - The API endpoint path.
   * @param {Object} [options={}] - Request options.
   * @returns {Promise<Object>}
   */
  async delete(path, options = {}) {
    return this.request('DELETE', path, options);
  }

  /**
   * Cleanup method to close the client (if needed)
   */
  async close() {
    // Axios doesn't require explicit cleanup, but this method
    // is provided for consistency with the Python version
    this._initialized = false;
    this._client = null;
  }
}

module.exports = {
  BaseSWApiClient
};