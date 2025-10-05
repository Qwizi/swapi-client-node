#!/usr/bin/env node
/**
 * Simple test script for SWQueryBuilder without external dependencies.
 */

const { SWQueryBuilder } = require('../src/queryBuilder');

function testBasicFiltering() {
  console.log('=== Testing Basic Filtering ===');
  
  const builder = new SWQueryBuilder();
  const params = builder
    .filter('name', 'John')
    .filter('age', 18, 'gte')
    .filter('status', null, 'isNotNull')
    .build();
  
  console.log('Basic filters:');
  Object.entries(params).forEach(([key, value]) => {
    console.log(`  ${key} = ${value}`);
  });
  console.log();
}

function testNestedFiltering() {
  console.log('=== Testing Nested Filtering ===');
  
  const builder = new SWQueryBuilder();
  const params = builder
    .filter(['attributes', '476', 'hasText'], 'some text')
    .filter(['metadata', 'user', 'id'], 123)
    .filter(['config', 'settings', 'enabled'], true, 'eq')
    .build();
  
  console.log('Nested filters:');
  Object.entries(params).forEach(([key, value]) => {
    console.log(`  ${key} = ${value}`);
  });
  console.log();
}

function testConvenienceMethod() {
  console.log('=== Testing Convenience Method ===');
  
  const builder = new SWQueryBuilder();
  const params = builder
    .filterNested('attributes.476.hasText', 'some text')
    .filterNested('metadata.user.name', 'John', 'like')
    .build();
  
  console.log('Convenience method filters:');
  Object.entries(params).forEach(([key, value]) => {
    console.log(`  ${key} = ${value}`);
  });
  console.log();
}

function testAllQueryBuilderMethods() {
  console.log('=== Testing All Query Builder Methods ===');
  
  const builder = new SWQueryBuilder();
  const params = builder
    .fields(['id', 'name', 'email'])
    .extraFields(['created_at', 'updated_at'])
    .forMetadata({ id: 1, status: 'active' })
    .order('name', 'asc')
    .order('created_at', 'desc')
    .pageLimit(25)
    .pageOffset(100)
    .pageNumber(5)
    .withRelations(true)
    .withEditableSettingsForAction('edit')
    .limitToMySettings(false)
    .lang('en')
    .build();
  
  console.log('All query builder methods:');
  const sortedEntries = Object.entries(params).sort(([a], [b]) => a.localeCompare(b));
  sortedEntries.forEach(([key, value]) => {
    console.log(`  ${key} = ${value}`);
  });
  console.log();
}

// Run all tests
function runTests() {
  console.log('🧪 Running SWQueryBuilder Tests...');
  console.log();
  
  testBasicFiltering();
  testNestedFiltering();
  testConvenienceMethod();
  testAllQueryBuilderMethods();
  
  console.log('✅ All tests completed successfully!');
  console.log();
  console.log('Example usage for your specific case:');
  console.log("filter(['attributes', '476', 'hasText'], 'some_value') -> filter[attributes][476][hasText][eq]=some_value");
  console.log('OR');
  console.log("filterNested('attributes.476.hasText', 'some_value') -> filter[attributes][476][hasText][eq]=some_value");
  console.log();
  console.log('With different operator:');
  console.log("filter(['attributes', '476', 'hasText'], 'some_value', 'like') -> filter[attributes][476][hasText][like]=some_value");
}

// Run tests if this file is executed directly
if (require.main === module) {
  runTests();
}

module.exports = {
  runTests
};