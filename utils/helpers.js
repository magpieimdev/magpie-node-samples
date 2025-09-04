const chalk = require('chalk');

/**
 * Format currency amount in centavos to peso display
 * @param {number} amount - Amount in centavos
 * @returns {string} Formatted amount (e.g., "₱500.00")
 */
function formatCurrency(amount) {
  return `₱${(amount / 100).toFixed(2)}`;
}

/**
 * Log success message with green color
 * @param {string} message - Message to log
 * @param {any} data - Optional data to display
 */
function logSuccess(message, data = null) {
  console.log(chalk.green('✅ ' + message));
  if (data) {
    console.log(chalk.gray(JSON.stringify(data, null, 2)));
  }
}

/**
 * Log error message with red color
 * @param {string} message - Error message to log
 * @param {Error} error - Optional error object
 */
function logError(message, error = null) {
  console.log(chalk.red('❌ ' + message));
  if (error) {
    console.log(chalk.red(error.message));
    if (error.errors) {
      console.log(chalk.gray('Details:', JSON.stringify(error.errors, null, 2)));
    }
  }
}

/**
 * Log info message with blue color
 * @param {string} message - Info message to log
 * @param {any} data - Optional data to display
 */
function logInfo(message, data = null) {
  console.log(chalk.blue('ℹ️  ' + message));
  if (data) {
    console.log(chalk.gray(JSON.stringify(data, null, 2)));
  }
}

/**
 * Log a section header
 * @param {string} title - Section title
 */
function logSection(title) {
  console.log('\n' + chalk.cyan.bold('='.repeat(50)));
  console.log(chalk.cyan.bold(title));
  console.log(chalk.cyan.bold('='.repeat(50)));
}

/**
 * Create sample customer data
 * @param {string} suffix - Suffix to make email unique
 * @returns {object} Customer data
 */
function createSampleCustomer(suffix = '') {
  const timestamp = Date.now();
  const uniqueSuffix = suffix || timestamp;
  
  return {
    name: `${process.env.SAMPLE_CUSTOMER_NAME || 'John Doe'} ${uniqueSuffix}`,
    email: process.env.SAMPLE_CUSTOMER_EMAIL 
      ? process.env.SAMPLE_CUSTOMER_EMAIL.replace('@', `+${uniqueSuffix}@`)
      : `john.doe+${uniqueSuffix}@example.com`,
    phone: process.env.SAMPLE_CUSTOMER_PHONE || '+63917123456',
    metadata: {
      source: 'sample_project',
      created_at: new Date().toISOString(),
      example: 'basic_integration'
    }
  };
}

/**
 * Handle Magpie API errors with proper logging
 * @param {Error} error - The error to handle
 */
function handleMagpieError(error) {
  if (error.constructor.name === 'AuthenticationError') {
    logError('Authentication failed - check your API key');
  } else if (error.constructor.name === 'ValidationError') {
    logError('Validation error - check your parameters', error);
  } else if (error.constructor.name === 'RateLimitError') {
    logError('Rate limit exceeded - please wait before retrying');
  } else if (error.constructor.name === 'NetworkError') {
    logError('Network error - check your connection');
  } else {
    logError('Unexpected error occurred', error);
  }
}

/**
 * Wait for a specified amount of time
 * @param {number} ms - Milliseconds to wait
 */
function sleep(ms) {
  return new Promise(resolve => setTimeout(resolve, ms));
}

module.exports = {
  formatCurrency,
  logSuccess,
  logError,
  logInfo,
  logSection,
  createSampleCustomer,
  handleMagpieError,
  sleep
};
