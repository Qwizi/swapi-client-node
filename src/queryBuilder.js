/**
 * Helper class to build complex SW API query parameters.
 * 
 * Enhanced filtering capabilities:
 * - Basic filtering: filter("name", "value") -> filter[name][eq]=value
 * - Operator filtering: filter("age", 18, "gte") -> filter[age][gte]=18  
 * - Nested filtering: filter(["attributes", "476"], "some text", "hasText") 
 *                    -> filter[attributes][476][hasText]=some text
 * - Complex OR filters: filterOr({("attributes", "476"): {"hasText": "text"}})
 *                      -> filterOr[0][attributes][476][hasText]=text
 * - Complex AND filters: filterAnd({("nested", "field"): "value"})
 *                       -> filterAnd[0][nested][field][eq]=value
 * 
 * Note: Operator is always placed at the end of the filter structure for consistency.
 * Supported operators: eq, ne, gt, lt, gte, lte, in, notIn, like, ilike, notLike, 
 *                     isNull, isNotNull, hasText, and more.
 */
class SWQueryBuilder {
  constructor() {
    this.params = {};
  }

  /**
   * Set with_relations parameter
   * @param {boolean} value 
   * @returns {SWQueryBuilder}
   */
  withRelations(value = true) {
    this.params['setting[with_relations]'] = value.toString().toLowerCase();
    return this;
  }

  /**
   * Set with_editable_settings_for_action parameter
   * @param {string} action 
   * @returns {SWQueryBuilder}
   */
  withEditableSettingsForAction(action = null) {
    this.params['setting[with_editable_settings_for_action]'] = action || 'null';
    return this;
  }

  /**
   * Set with_cache parameter (deprecated)
   * @param {boolean} value 
   * @returns {SWQueryBuilder}
   */
  withCache(value = false) {
    this.params['setting[with_cache]'] = value.toString().toLowerCase();
    return this;
  }

  /**
   * Set limit_to_my_settings parameter
   * @param {boolean} value 
   * @returns {SWQueryBuilder}
   */
  limitToMySettings(value = true) {
    this.params['setting[limit_to_my_settings]'] = value.toString().toLowerCase();
    return this;
  }

  /**
   * Set language parameter
   * @param {string} language 
   * @returns {SWQueryBuilder}
   */
  lang(language = 'pl') {
    this.params['setting[lang]'] = language;
    return this;
  }

  /**
   * Set fields to include in response
   * @param {string[]} fieldList 
   * @returns {SWQueryBuilder}
   */
  fields(fieldList) {
    this.params['fields'] = fieldList.join(',');
    return this;
  }

  /**
   * Set extra fields to include in response
   * @param {string[]} fieldList 
   * @returns {SWQueryBuilder}
   */
  extraFields(fieldList) {
    this.params['extra_fields'] = fieldList.join(',');
    return this;
  }

  /**
   * Determines for which field values the meta data will be returned.
   * Simulates an object change to get metadata for specific values.
   * @param {Object} fields 
   * @returns {SWQueryBuilder}
   */
  forMetadata(fields) {
    Object.entries(fields).forEach(([field, value]) => {
      this.params[`for[${field}]`] = String(value);
    });
    return this;
  }

  /**
   * Add ordering parameter
   * @param {string} field 
   * @param {string} direction 
   * @returns {SWQueryBuilder}
   */
  order(field, direction = 'asc') {
    this.params[`order[${field}]`] = direction;
    return this;
  }

  /**
   * Set page limit
   * @param {number} limit 
   * @returns {SWQueryBuilder}
   */
  pageLimit(limit = 20) {
    this.params['page[limit]'] = String(limit);
    return this;
  }

  /**
   * Set page offset
   * @param {number} offset 
   * @returns {SWQueryBuilder}
   */
  pageOffset(offset) {
    this.params['page[offset]'] = String(offset);
    return this;
  }

  /**
   * Set page number
   * @param {number} number 
   * @returns {SWQueryBuilder}
   */
  pageNumber(number = 1) {
    this.params['page[number]'] = String(number);
    return this;
  }

  /**
   * Add filter parameter with support for nested field paths.
   * 
   * @param {string|string[]} field - Field name as string or array of nested field names.
   *                                  Examples: 
   *                                  - "name" -> filter[name][operator]
   *                                  - ["attributes", "476"] -> filter[attributes][476][operator]
   * @param {any} value - The value to filter by
   * @param {string} operator - The operator to use (eq, ne, gt, lt, gte, lte, in, notIn, 
   *                           like, ilike, notLike, isNull, isNotNull, hasText, etc.)
   * @returns {SWQueryBuilder}
   */
  filter(field, value = null, operator = 'eq') {
    // Build the field path
    let filterKey;
    if (Array.isArray(field)) {
      const fieldPath = field.join('][');
      filterKey = `filter[${fieldPath}]`;
    } else {
      filterKey = `filter[${field}]`;
    }

    // Always add operator at the end for consistency
    if (['isNull', 'isNotNull'].includes(operator)) {
      this.params[`${filterKey}[${operator}]`] = '';
    } else {
      const filterValue = Array.isArray(value) 
        ? value.map(String).join(',')
        : String(value);
      this.params[`${filterKey}[${operator}]`] = filterValue;
    }
    return this;
  }

  /**
   * Add filterOr parameters with support for nested field paths.
   * 
   * @param {Object} filters - Object where keys can be:
   *                          - Simple field names (string): "name"
   *                          - Nested field arrays: ["attributes", "476", "hasText"]
   *                          Values can be:
   *                          - Simple values for equality comparison
   *                          - Object with operator and value: {"hasText": "some_value"}
   * @param {number} groupIndex - The OR group index
   * @returns {SWQueryBuilder}
   */
  filterOr(filters, groupIndex = 0) {
    Object.entries(filters).forEach(([field, filterConfig]) => {
      // Build field path
      let baseKey;
      if (Array.isArray(field)) {
        const fieldPath = field.join('][');
        baseKey = `filterOr[${groupIndex}][${fieldPath}]`;
      } else {
        baseKey = `filterOr[${groupIndex}][${field}]`;
      }

      if (typeof filterConfig === 'object' && filterConfig !== null && !Array.isArray(filterConfig)) {
        Object.entries(filterConfig).forEach(([operator, value]) => {
          if (['isNull', 'isNotNull'].includes(operator)) {
            this.params[`${baseKey}[${operator}]`] = '';
          } else {
            const filterValue = Array.isArray(value)
              ? value.map(String).join(',')
              : String(value);
            this.params[`${baseKey}[${operator}]`] = filterValue;
          }
        });
      } else {
        // For simple values, default to 'eq' operator
        this.params[`${baseKey}[eq]`] = String(filterConfig);
      }
    });
    return this;
  }

  /**
   * Add filterAnd parameters with support for nested field paths.
   * 
   * @param {Object} filters - Object where keys can be:
   *                          - Simple field names (string): "name"
   *                          - Nested field arrays: ["attributes", "476"]
   *                          Values can be:
   *                          - Simple values for equality comparison
   *                          - Object with operator and value: {"hasText": "some_value"}
   * @param {number} groupIndex - The AND group index
   * @returns {SWQueryBuilder}
   */
  filterAnd(filters, groupIndex = 0) {
    Object.entries(filters).forEach(([field, filterConfig]) => {
      // Build field path
      let baseKey;
      if (Array.isArray(field)) {
        const fieldPath = field.join('][');
        baseKey = `filterAnd[${groupIndex}][${fieldPath}]`;
      } else {
        baseKey = `filterAnd[${groupIndex}][${field}]`;
      }

      if (typeof filterConfig === 'object' && filterConfig !== null && !Array.isArray(filterConfig)) {
        Object.entries(filterConfig).forEach(([operator, value]) => {
          if (['isNull', 'isNotNull'].includes(operator)) {
            this.params[`${baseKey}[${operator}]`] = '';
          } else {
            const filterValue = Array.isArray(value)
              ? value.map(String).join(',')
              : String(value);
            this.params[`${baseKey}[${operator}]`] = filterValue;
          }
        });
      } else {
        // For simple values, default to 'eq' operator
        this.params[`${baseKey}[eq]`] = String(filterConfig);
      }
    });
    return this;
  }

  /**
   * Convenience method for creating nested filters using dot notation.
   * 
   * @param {string} fieldPath - Dot-separated field path like "attributes.476"
   * @param {any} value - The value to filter by
   * @param {string} operator - The operator to use
   * @returns {SWQueryBuilder}
   * 
   * Example:
   *   filterNested("attributes.476", "some text", "hasText")
   *   -> filter[attributes][476][hasText]=some text
   */
  filterNested(fieldPath, value = null, operator = 'eq') {
    const fieldList = fieldPath.split('.');
    return this.filter(fieldList, value, operator);
  }

  /**
   * Build and return the query parameters
   * @returns {Object}
   */
  build() {
    return { ...this.params };
  }
}

module.exports = {
  SWQueryBuilder
};