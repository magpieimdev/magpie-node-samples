#!/usr/bin/env node

/**
 * Magpie Node.js SDK - Basic Integration Example
 * 
 * This example demonstrates the fundamental operations you can perform
 * with the Magpie SDK: creating customers, processing charges, and
 * handling basic payment operations.
 * 
 * Run this example with: npm run basic
 */

require('dotenv').config();
const Magpie = require('@magpieim/magpie-node');
const inquirer = require('inquirer');
const { 
  logSection, 
  logSuccess, 
  logError, 
  logInfo,
  handleMagpieError,
  createSampleCustomer,
  formatCurrency 
} = require('../../utils/helpers');

// Initialize Magpie client
const magpie = new Magpie(process.env.MAGPIE_SECRET_KEY, {
  timeout: parseInt(process.env.MAGPIE_TIMEOUT) || 10000,
  maxNetworkRetries: parseInt(process.env.MAGPIE_MAX_RETRIES) || 3,
  debug: process.env.MAGPIE_DEBUG === 'true'
});

/**
 * Demo: Create a new customer
 */
async function createCustomerDemo() {
  logSection('Creating a New Customer');
  
  try {
    const customerData = createSampleCustomer();
    logInfo('Creating customer with data:', customerData);
    
    const customer = await magpie.customers.create(customerData);
    
    logSuccess('Customer created successfully!', {
      id: customer.id,
      name: customer.name,
      email: customer.email,
      created: customer.created
    });
    
    return customer;
  } catch (error) {
    handleMagpieError(error);
    return null;
  }
}

/**
 * Demo: Retrieve customer information
 */
async function retrieveCustomerDemo(customerId) {
  logSection('Retrieving Customer Information');
  
  try {
    logInfo(`Retrieving customer: ${customerId}`);
    
    const customer = await magpie.customers.retrieve(customerId);
    
    logSuccess('Customer retrieved successfully!', {
      id: customer.id,
      name: customer.name,
      email: customer.email,
      phone: customer.phone,
      metadata: customer.metadata
    });
    
    return customer;
  } catch (error) {
    handleMagpieError(error);
    return null;
  }
}

/**
 * Demo: Create a payment source
 */
async function createPaymentSourceDemo(customerId) {
  logSection('Creating Payment Source');
  
  try {
    logInfo(`Creating payment source for customer: ${customerId}`);
    
    // Example payment source data
    const sourceData = {
      type: 'card',
      card: {
        number: '4242424242424242',
        exp_month: 12,
        exp_year: 2026,
        cvc: '123'
      },
      billing_details: {
        name: 'John Doe',
        email: 'john.doe@example.com',
        address: {
          line1: '123 Test Street',
          city: 'Manila',
          state: 'Metro Manila',
          postal_code: '1234',
          country: 'PH'
        }
      }
    };
    
    const source = await magpie.sources.create({
      ...sourceData,
      customer: customerId
    });
    
    logSuccess('Payment source created successfully!', {
      id: source.id,
      type: source.type,
      last4: source.card?.last4,
      brand: source.card?.brand
    });
    
    return source;
  } catch (error) {
    handleMagpieError(error);
    return null;
  }
}

/**
 * Demo: Process a charge
 */
async function createChargeDemo(customerId, sourceId) {
  logSection('Processing a Charge');
  
  try {
    const amount = 50000; // ₱500.00 in centavos
    
    logInfo(`Processing charge for ${formatCurrency(amount)}`);
    
    const chargeData = {
      amount: amount,
      currency: 'php',
      customer: customerId,
      source: sourceId,
      description: 'Sample charge from basic integration example',
      metadata: {
        order_id: 'ORDER-' + Date.now(),
        source: 'sample_app',
        example_type: 'basic_integration'
      }
    };
    
    const charge = await magpie.charges.create(chargeData);
    
    logSuccess('Charge processed successfully!', {
      id: charge.id,
      amount: formatCurrency(charge.amount),
      status: charge.status,
      description: charge.description,
      created: charge.created
    });
    
    return charge;
  } catch (error) {
    handleMagpieError(error);
    return null;
  }
}

/**
 * Demo: Retrieve charge information
 */
async function retrieveChargeDemo(chargeId) {
  logSection('Retrieving Charge Information');
  
  try {
    logInfo(`Retrieving charge: ${chargeId}`);
    
    const charge = await magpie.charges.retrieve(chargeId);
    
    logSuccess('Charge retrieved successfully!', {
      id: charge.id,
      amount: formatCurrency(charge.amount),
      status: charge.status,
      customer: charge.customer,
      source: charge.source,
      created: charge.created,
      metadata: charge.metadata
    });
    
    return charge;
  } catch (error) {
    handleMagpieError(error);
    return null;
  }
}

/**
 * Demo: List customers
 */
async function listCustomersDemo() {
  logSection('Listing Recent Customers');
  
  try {
    logInfo('Retrieving customer list...');
    
    const customers = await magpie.customers.list({ limit: 5 });
    
    logSuccess(`Retrieved ${customers.data.length} customers:`);
    
    customers.data.forEach((customer, index) => {
      console.log(`\n${index + 1}. ${customer.name} (${customer.email})`);
      console.log(`   ID: ${customer.id}`);
      console.log(`   Created: ${new Date(customer.created * 1000).toLocaleDateString()}`);
    });
    
    return customers;
  } catch (error) {
    handleMagpieError(error);
    return null;
  }
}

/**
 * Interactive menu for running demos
 */
async function runInteractiveDemo() {
  console.log('\n🎯 Welcome to Magpie SDK Basic Integration Demo!\n');
  
  const choices = [
    { name: '1. Full Demo (Create Customer → Source → Charge)', value: 'full' },
    { name: '2. Create Customer Only', value: 'customer' },
    { name: '3. List Recent Customers', value: 'list' },
    { name: '4. Exit', value: 'exit' }
  ];
  
  const { action } = await inquirer.prompt([
    {
      type: 'list',
      name: 'action',
      message: 'What would you like to demonstrate?',
      choices: choices
    }
  ]);
  
  switch (action) {
    case 'full':
      await runFullDemo();
      break;
      
    case 'customer':
      await createCustomerDemo();
      break;
      
    case 'list':
      await listCustomersDemo();
      break;
      
    case 'exit':
      logInfo('Thanks for trying the Magpie SDK! 👋');
      return;
  }
  
  // Ask if they want to run another demo
  const { runAgain } = await inquirer.prompt([
    {
      type: 'confirm',
      name: 'runAgain',
      message: 'Would you like to run another demo?',
      default: true
    }
  ]);
  
  if (runAgain) {
    await runInteractiveDemo();
  } else {
    logInfo('Thanks for trying the Magpie SDK! 👋');
  }
}

/**
 * Run the complete demo workflow
 */
async function runFullDemo() {
  logSection('Full Integration Demo - Customer → Source → Charge');
  
  // Step 1: Create customer
  const customer = await createCustomerDemo();
  if (!customer) return;
  
  // Step 2: Create payment source
  const source = await createPaymentSourceDemo(customer.id);
  if (!source) return;
  
  // Step 3: Process charge
  const charge = await createChargeDemo(customer.id, source.id);
  if (!charge) return;
  
  // Step 4: Retrieve charge details
  await retrieveChargeDemo(charge.id);
  
  logSection('Demo Complete! 🎉');
  logInfo('You have successfully demonstrated the core Magpie SDK functionality.');
}

/**
 * Main execution
 */
async function main() {
  // Check if API key is configured
  if (!process.env.MAGPIE_SECRET_KEY) {
    logError('MAGPIE_SECRET_KEY not found in environment variables.');
    logInfo('Please copy .env.example to .env and add your API key.');
    process.exit(1);
  }
  
  logInfo(`Using environment: ${process.env.MAGPIE_ENVIRONMENT || 'test'}`);
  logInfo(`SDK Debug mode: ${process.env.MAGPIE_DEBUG === 'true' ? 'ON' : 'OFF'}`);
  
  // Check if running with arguments or interactively
  const args = process.argv.slice(2);
  if (args.length > 0 && args[0] === '--full') {
    await runFullDemo();
  } else {
    await runInteractiveDemo();
  }
}

// Run the demo
if (require.main === module) {
  main().catch((error) => {
    logError('Unexpected error in main:', error);
    process.exit(1);
  });
}

module.exports = {
  createCustomerDemo,
  createPaymentSourceDemo,
  createChargeDemo,
  retrieveChargeDemo,
  listCustomersDemo,
  runFullDemo
};
