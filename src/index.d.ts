declare module 'swapi-client' {
  // ============================================================================
  // TYPES
  // ============================================================================
  
  export interface QueryParams {
    [key: string]: string;
  }

  export interface ApiResponse {
    data?: any[];
    [key: string]: any;
  }

  export interface RequestOptions {
    queryBuilder?: SWQueryBuilder;
    data?: any;
    params?: Record<string, any>;
    headers?: Record<string, string>;
    responseType?: string;
    [key: string]: any;
  }

  export interface PaginationInfo {
    limit: number;
    offset: number;
    total?: number;
  }

  // ============================================================================
  // EXCEPTION
  // ============================================================================
  
  export class SWException extends Error {
    cause?: Error;
    constructor(message: string, cause?: Error);
  }

  // ============================================================================
  // QUERY BUILDER
  // ============================================================================
  
  export class SWQueryBuilder {
    constructor();

    // Settings methods
    withRelations(value?: boolean): SWQueryBuilder;
    withEditableSettingsForAction(action?: string | null): SWQueryBuilder;
    withCache(value?: boolean): SWQueryBuilder;
    limitToMySettings(value?: boolean): SWQueryBuilder;
    lang(language?: string): SWQueryBuilder;

    // Field methods
    fields(fieldList: string[]): SWQueryBuilder;
    extraFields(fieldList: string[]): SWQueryBuilder;
    forMetadata(fields: Record<string, any>): SWQueryBuilder;

    // Ordering and pagination
    order(field: string, direction?: 'asc' | 'desc'): SWQueryBuilder;
    pageLimit(limit?: number): SWQueryBuilder;
    pageOffset(offset: number): SWQueryBuilder;
    pageNumber(number?: number): SWQueryBuilder;

    // Filtering methods
    filter(field: string | string[], value?: any, operator?: string): SWQueryBuilder;
    filterOr(filters: Record<string | string[], any>, groupIndex?: number): SWQueryBuilder;
    filterAnd(filters: Record<string | string[], any>, groupIndex?: number): SWQueryBuilder;
    filterNested(fieldPath: string, value?: any, operator?: string): SWQueryBuilder;

    // Build method
    build(): QueryParams;
  }

  // ============================================================================
  // BASE CLIENT
  // ============================================================================
  
  export class BaseSWApiClient {
    constructor(
      apiUrl: string,
      token?: string | null,
      timeout?: number,
      userAgent?: string
    );

    setToken(token: string): void;
    request(method: string, path: string, options?: RequestOptions): Promise<any>;
    get(path: string, options?: RequestOptions): Promise<any>;
    post(path: string, options?: RequestOptions): Promise<any>;
    put(path: string, options?: RequestOptions): Promise<any>;
    patch(path: string, options?: RequestOptions): Promise<any>;
    delete(path: string, options?: RequestOptions): Promise<any>;
    close(): Promise<void>;
  }

  // ============================================================================
  // MAIN CLIENT
  // ============================================================================
  
  export class SWApiClient extends BaseSWApiClient {
    // Authentication
    login(clientId: string, authToken: string, login: string, password: string): Promise<string>;
    verifyToken(): Promise<ApiResponse>;
    getMe(queryBuilder?: SWQueryBuilder): Promise<ApiResponse>;

    // Pagination helper
    getAllPages(paginatedMethod: (...args: any[]) => Promise<ApiResponse>, ...args: any[]): Promise<any[]>;

    // Generic entity methods
    getEntityMeta(module: string, queryBuilder?: SWQueryBuilder): Promise<ApiResponse>;
    getEntityAutoselect(module: string, queryBuilder?: SWQueryBuilder): Promise<ApiResponse>;
    getEntityHistory(module: string, queryBuilder?: SWQueryBuilder): Promise<ApiResponse>;
    getEntityAudit(module: string, queryBuilder?: SWQueryBuilder): Promise<ApiResponse>;
    getEntityGeneratePdf(module: string, entityId: number, templateId?: number | string): Promise<Buffer>;

    // Account Companies
    getAccountCompaniesMeta(queryBuilder?: SWQueryBuilder): Promise<ApiResponse>;
    getAccountCompanies(queryBuilder?: SWQueryBuilder): Promise<ApiResponse>;
    getAccountCompany(companyId: number, queryBuilder?: SWQueryBuilder): Promise<ApiResponse>;
    createAccountCompany(data: any): Promise<ApiResponse>;
    patchAccountCompany(companyId: number, data: any): Promise<ApiResponse>;
    deleteAccountCompany(companyId: number): Promise<ApiResponse>;
    getMyAccountCompany(queryBuilder?: SWQueryBuilder): Promise<ApiResponse>;

    // Account Users
    getAccountUsersMeta(queryBuilder?: SWQueryBuilder): Promise<ApiResponse>;
    getAccountUsers(queryBuilder?: SWQueryBuilder): Promise<ApiResponse>;
    getAccountUser(userId: number, queryBuilder?: SWQueryBuilder): Promise<ApiResponse>;
    createAccountUser(data: any): Promise<ApiResponse>;
    patchAccountUser(userId: number, data: any): Promise<ApiResponse>;
    deleteAccountUser(userId: number): Promise<ApiResponse>;

    // Products
    getProducts(queryBuilder?: SWQueryBuilder): Promise<ApiResponse>;
    getProduct(productId: number, queryBuilder?: SWQueryBuilder): Promise<ApiResponse>;
    createProduct(data: any): Promise<ApiResponse>;
    patchProduct(productId: number, data: any): Promise<ApiResponse>;
    deleteProduct(productId: number): Promise<ApiResponse>;

    // Commissions
    getCommissions(queryBuilder?: SWQueryBuilder): Promise<ApiResponse>;
    getCommission(commissionId: number, queryBuilder?: SWQueryBuilder): Promise<ApiResponse>;
    createCommission(data: any): Promise<ApiResponse>;
    patchCommission(commissionId: number, data: any): Promise<ApiResponse>;
    deleteCommission(commissionId: number): Promise<ApiResponse>;

    // File Upload
    uploadFile(file: Buffer | File, filename: string, options?: Record<string, any>): Promise<ApiResponse>;

    // Utility methods
    getAdditionalI18ns(module: string, queryBuilder?: SWQueryBuilder): Promise<ApiResponse>;
    getOdbcReports(entityType: string, queryBuilder?: SWQueryBuilder): Promise<ApiResponse>;
    getOdbcReport(entityType: string, entityId: number, reportId: number, queryBuilder?: SWQueryBuilder): Promise<ApiResponse>;
  }

  // ============================================================================
  // EXPORTS
  // ============================================================================
  
  export {
    SWApiClient as default,
    BaseSWApiClient,
    SWQueryBuilder,
    SWException
  };
}