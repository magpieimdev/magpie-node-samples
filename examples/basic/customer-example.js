#!/usr/bin/env node

/**
 * Magpie Node.js SDK - Customer Management Example
 * 
 * This example focuses specifically on customer operations:
 * creating, retrieving, updating, and listing customers.
 * 
 * Run this example with: npm run basic:customer
 */

require('dotenv').config();
const Magpie = require('@magpieim/magpie-node');
const { 
  logSection, 
  logSuccess, 
  logError, 
  logInfo,
  handleMagpieError,
  createSampleCustomer 
} = require('../../utils/helpers');

// Initialize Magpie client
const magpie = new Magpie(process.env.MAGPIE_SECRET_KEY, {
  timeout: parseInt(process.env.MAGPIE_TIMEOUT) || 10000,
  maxNetworkRetries: parseInt(process.env.MAGPIE_MAX_RETRIES) || 3,
  debug: process.env.MAGPIE_DEBUG === 'true'
});

/**
 * Demo: Create multiple customers with different data patterns
 */
async function createMultipleCustomersDemo() {
  logSection('Creating Multiple Customers');
  
  const customers = [];
  
  // Customer 1: Basic information
  try {
    const customer1 = await magpie.customers.create({
      name: 'Alice Johnson',
      email: `alice.johnson+${Date.now()}@example.com`,
      phone: '+63917111111',
      metadata: {
        segment: 'premium',
        source: 'website'
      }
    });
    
    customers.push(customer1);
    logSuccess('Created premium customer:', { 
      id: customer1.id, 
      name: customer1.name, 
      email: customer1.email 
    });
  } catch (error) {
    handleMagpieError(error);
  }
  
  // Customer 2: With address information
  try {
    const customer2 = await magpie.customers.create({
      name: 'Bob Smith',
      email: `bob.smith+${Date.now()}@example.com`,
      phone: '+63917222222',
      address: {
        line1: '456 Business Ave',
        line2: 'Suite 789',
        city: 'Makati',
        state: 'Metro Manila',
        postal_code: '1234',
        country: 'PH'
      },
      metadata: {
        segment: 'business',
        company: 'Smith Enterprises',
        source: 'referral'
      }
    });
    
    customers.push(customer2);
    logSuccess('Created business customer:', { 
      id: customer2.id, 
      name: customer2.name, 
      company: customer2.metadata?.company 
    });
  } catch (error) {
    handleMagpieError(error);
  }
  
  // Customer 3: Minimal information
  try {
    const customer3 = await magpie.customers.create({
      email: `minimal.user+${Date.now()}@example.com`,
      metadata: {
        segment: 'standard',
        source: 'mobile_app'
      }
    });
    
    customers.push(customer3);
    logSuccess('Created minimal customer:', { 
      id: customer3.id, 
      email: customer3.email 
    });
  } catch (error) {
    handleMagpieError(error);
  }
  
  return customers;
}

/**
 * Demo: Update customer information
 */
async function updateCustomerDemo(customerId) {
  logSection('Updating Customer Information');
  
  try {
    logInfo(`Updating customer: ${customerId}`);
    
    const updatedCustomer = await magpie.customers.update(customerId, {
      phone: '+63917999999',
      address: {
        line1: '789 Updated Street',
        city: 'Quezon City',
        state: 'Metro Manila',
        postal_code: '1100',
        country: 'PH'
      },
      metadata: {
        segment: 'vip',
        last_updated: new Date().toISOString(),
        updated_by: 'sample_script'
      }
    });
    
    logSuccess('Customer updated successfully:', {
      id: updatedCustomer.id,
      name: updatedCustomer.name,
      phone: updatedCustomer.phone,
      segment: updatedCustomer.metadata?.segment,
      address: updatedCustomer.address
    });
    
    return updatedCustomer;
  } catch (error) {
    handleMagpieError(error);
    return null;
  }
}

/**
 * Demo: Search and filter customers
 */
async function searchCustomersDemo() {
  logSection('Searching and Filtering Customers');
  
  try {
    // Get recent customers
    logInfo('Fetching recent customers...');
    const recentCustomers = await magpie.customers.list({
      limit: 10,
      created: {
        gte: Math.floor((Date.now() - 24 * 60 * 60 * 1000) / 1000) // Last 24 hours
      }
    });
    
    logSuccess(`Found ${recentCustomers.data.length} customers created in the last 24 hours:`);
    
    recentCustomers.data.forEach((customer, index) => {
      console.log(`\n${index + 1}. ${customer.name || 'No name'} (${customer.email})`);
      console.log(`   ID: ${customer.id}`);
      console.log(`   Created: ${new Date(customer.created * 1000).toLocaleString()}`);
      if (customer.metadata?.segment) {
        console.log(`   Segment: ${customer.metadata.segment}`);
      }
    });
    
    // Get customers with pagination
    logInfo('\nDemonstrating pagination...');
    const firstPage = await magpie.customers.list({ limit: 3 });
    
    logSuccess(`First page: ${firstPage.data.length} customers`);
    if (firstPage.has_more) {
      const secondPage = await magpie.customers.list({
        limit: 3,
        starting_after: firstPage.data[firstPage.data.length - 1].id
      });
      logSuccess(`Second page: ${secondPage.data.length} customers`);
    }
    
    return recentCustomers;
  } catch (error) {
    handleMagpieError(error);
    return null;
  }
}

/**
 * Demo: Customer lifecycle management
 */
async function customerLifecycleDemo() {
  logSection('Customer Lifecycle Management Demo');
  
  // Create a customer
  const customerData = createSampleCustomer('lifecycle');
  logInfo('Creating customer for lifecycle demo:', customerData);
  
  let customer;
  try {
    customer = await magpie.customers.create(customerData);
    logSuccess('✅ Step 1: Customer created', { id: customer.id, name: customer.name });
  } catch (error) {
    handleMagpieError(error);
    return null;
  }
  
  // Retrieve the customer
  try {
    const retrievedCustomer = await magpie.customers.retrieve(customer.id);
    logSuccess('✅ Step 2: Customer retrieved', { 
      id: retrievedCustomer.id, 
      name: retrievedCustomer.name 
    });
  } catch (error) {
    handleMagpieError(error);
  }
  
  // Update the customer
  try {
    const updatedCustomer = await magpie.customers.update(customer.id, {
      metadata: {
        ...customer.metadata,
        lifecycle_stage: 'active',
        last_interaction: new Date().toISOString(),
        total_orders: 0
      }
    });
    logSuccess('✅ Step 3: Customer updated', { 
      lifecycle_stage: updatedCustomer.metadata?.lifecycle_stage 
    });
  } catch (error) {
    handleMagpieError(error);
  }
  
  // Delete the customer (optional - be careful in production!)
  try {
    const deletedCustomer = await magpie.customers.delete(customer.id);
    if (deletedCustomer.deleted) {
      logSuccess('✅ Step 4: Customer deleted', { id: customer.id });
    }
  } catch (error) {
    // Note: Not all APIs support customer deletion
    logInfo('Customer deletion not supported or failed - this is normal for some implementations');
  }
  
  return customer;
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
  
  console.log('\n🧑‍💼 Magpie SDK - Customer Management Examples\n');
  logInfo(`Using environment: ${process.env.MAGPIE_ENVIRONMENT || 'test'}`);
  
  try {
    // Run all customer management demos
    const customers = await createMultipleCustomersDemo();
    
    if (customers.length > 0) {
      // Update the first customer as an example
      await updateCustomerDemo(customers[0].id);
    }
    
    await searchCustomersDemo();
    await customerLifecycleDemo();
    
    logSection('Customer Management Demo Complete! 🎉');
    logInfo('You have successfully demonstrated customer management with the Magpie SDK.');
    
  } catch (error) {
    logError('Unexpected error in customer demo:', error);
  }
}

// Run the demo
if (require.main === module) {
  main().catch((error) => {
    logError('Unexpected error in main:', error);
    process.exit(1);
  });
}
