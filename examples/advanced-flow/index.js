#!/usr/bin/env node

/**
 * Magpie Node.js SDK - Advanced Payment Flow Example
 * 
 * This example demonstrates advanced payment processing workflows:
 * - Checkout sessions for hosted payment pages
 * - Payment links for invoices and billing
 * - Refund processing
 * - Complex payment scenarios with metadata
 * 
 * Run this example with: npm run advanced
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
  formatCurrency,
  sleep
} = require('../../utils/helpers');

// Initialize Magpie client
const magpie = new Magpie(process.env.MAGPIE_SECRET_KEY, {
  timeout: parseInt(process.env.MAGPIE_TIMEOUT) || 10000,
  maxNetworkRetries: parseInt(process.env.MAGPIE_MAX_RETRIES) || 3,
  debug: process.env.MAGPIE_DEBUG === 'true'
});

/**
 * Demo: Create a checkout session for hosted payments
 */
async function createCheckoutSessionDemo() {
  logSection('Creating Checkout Session');
  
  try {
    // Create a customer first
    const customer = await magpie.customers.create(createSampleCustomer('checkout'));
    logInfo('Created customer for checkout:', { id: customer.id, name: customer.name });
    
    // Define line items for the checkout
    const lineItems = [
      {
        name: 'Premium Subscription',
        amount: 99900, // ₱999.00
        currency: 'php',
        quantity: 1,
        description: 'Monthly premium subscription'
      },
      {
        name: 'Setup Fee',
        amount: 50000, // ₱500.00
        currency: 'php',
        quantity: 1,
        description: 'One-time setup fee'
      }
    ];
    
    const totalAmount = lineItems.reduce((sum, item) => sum + (item.amount * item.quantity), 0);
    
    logInfo(`Creating checkout session for ${formatCurrency(totalAmount)} with ${lineItems.length} items`);
    
    const sessionData = {
      line_items: lineItems,
      customer: customer.id,
      success_url: 'https://example.com/success?session_id={CHECKOUT_SESSION_ID}',
      cancel_url: 'https://example.com/cancel',
      mode: 'payment',
      payment_method_types: ['card'],
      expires_at: Math.floor((Date.now() + 24 * 60 * 60 * 1000) / 1000), // 24 hours from now
      metadata: {
        order_id: 'ORDER-' + Date.now(),
        customer_type: 'premium',
        source: 'advanced_flow_demo'
      }
    };
    
    const session = await magpie.checkout.sessions.create(sessionData);
    
    logSuccess('Checkout session created successfully!', {
      id: session.id,
      url: session.url,
      customer: session.customer,
      amount_total: formatCurrency(session.amount_total || totalAmount),
      status: session.status,
      expires_at: new Date(session.expires_at * 1000).toLocaleString()
    });
    
    logInfo('🔗 Customer can complete payment at:', session.url);
    
    return { session, customer };
  } catch (error) {
    handleMagpieError(error);
    return null;
  }
}

/**
 * Demo: Create payment links for invoicing
 */
async function createPaymentLinkDemo() {
  logSection('Creating Payment Link');
  
  try {
    const linkData = {
      line_items: [
        {
          name: 'Consulting Services',
          amount: 250000, // ₱2,500.00
          currency: 'php',
          quantity: 4,
          description: 'Professional consulting hours'
        },
        {
          name: 'Documentation',
          amount: 75000, // ₱750.00
          currency: 'php',
          quantity: 1,
          description: 'Project documentation and reports'
        }
      ],
      after_completion: {
        type: 'redirect',
        redirect: {
          url: 'https://example.com/invoice-paid'
        }
      },
      allow_promotion_codes: true,
      billing_address_collection: 'required',
      shipping_address_collection: {
        allowed_countries: ['PH']
      },
      metadata: {
        invoice_id: 'INV-' + Date.now(),
        client: 'Acme Corporation',
        project: 'Website Redesign',
        source: 'advanced_flow_demo'
      }
    };
    
    const totalAmount = linkData.line_items.reduce(
      (sum, item) => sum + (item.amount * item.quantity), 0
    );
    
    logInfo(`Creating payment link for invoice ${formatCurrency(totalAmount)}`);
    
    const paymentLink = await magpie.paymentLinks.create(linkData);
    
    logSuccess('Payment link created successfully!', {
      id: paymentLink.id,
      url: paymentLink.url,
      active: paymentLink.active,
      amount_total: formatCurrency(totalAmount)
    });
    
    logInfo('📧 Send this link to your customer:', paymentLink.url);
    
    return paymentLink;
  } catch (error) {
    handleMagpieError(error);
    return null;
  }
}

/**
 * Demo: Process refunds
 */
async function processRefundDemo() {
  logSection('Processing Refunds');
  
  try {
    // First create a charge to refund
    const customer = await magpie.customers.create(createSampleCustomer('refund'));
    
    // Create a payment source
    const source = await magpie.sources.create({
      type: 'card',
      card: {
        number: '4242424242424242',
        exp_month: 12,
        exp_year: 2026,
        cvc: '123'
      },
      customer: customer.id
    });
    
    // Create the charge
    const chargeAmount = 100000; // ₱1,000.00
    const charge = await magpie.charges.create({
      amount: chargeAmount,
      currency: 'php',
      customer: customer.id,
      source: source.id,
      description: 'Charge for refund demonstration',
      metadata: {
        order_id: 'ORDER-REFUND-' + Date.now(),
        refund_reason: 'demonstration'
      }
    });
    
    logSuccess('Created charge for refund demo:', {
      id: charge.id,
      amount: formatCurrency(charge.amount),
      status: charge.status
    });
    
    // Wait a moment (in real scenarios, you might want to verify charge status)
    await sleep(2000);
    
    // Process partial refund (50%)
    const partialRefundAmount = Math.floor(chargeAmount * 0.5);
    
    logInfo(`Processing partial refund of ${formatCurrency(partialRefundAmount)}`);
    
    const partialRefund = await magpie.refunds.create({
      charge: charge.id,
      amount: partialRefundAmount,
      reason: 'requested_by_customer',
      metadata: {
        refund_type: 'partial',
        processed_by: 'advanced_flow_demo',
        customer_request_id: 'REQ-' + Date.now()
      }
    });
    
    logSuccess('Partial refund processed:', {
      id: partialRefund.id,
      amount: formatCurrency(partialRefund.amount),
      status: partialRefund.status,
      reason: partialRefund.reason
    });
    
    await sleep(2000);
    
    // Process full refund of remaining amount
    const remainingAmount = chargeAmount - partialRefundAmount;
    
    logInfo(`Processing remaining refund of ${formatCurrency(remainingAmount)}`);
    
    const fullRefund = await magpie.refunds.create({
      charge: charge.id,
      amount: remainingAmount,
      reason: 'fraudulent',
      metadata: {
        refund_type: 'remaining_balance',
        processed_by: 'advanced_flow_demo'
      }
    });
    
    logSuccess('Remaining refund processed:', {
      id: fullRefund.id,
      amount: formatCurrency(fullRefund.amount),
      status: fullRefund.status
    });
    
    // Retrieve updated charge to show refunds
    const updatedCharge = await magpie.charges.retrieve(charge.id);
    
    logInfo('Updated charge status:', {
      id: updatedCharge.id,
      amount_refunded: formatCurrency(updatedCharge.amount_refunded || 0),
      refunded: updatedCharge.refunded
    });
    
    return { charge, refunds: [partialRefund, fullRefund] };
  } catch (error) {
    handleMagpieError(error);
    return null;
  }
}

/**
 * Demo: Complex payment scenario with multiple steps
 */
async function complexPaymentScenarioDemo() {
  logSection('Complex Payment Scenario - E-commerce Order');
  
  try {
    // Scenario: Customer places a large order with multiple items,
    // gets a discount, and later requests partial refund
    
    logInfo('Setting up complex e-commerce scenario...');
    
    // Create customer with address
    const customer = await magpie.customers.create({
      ...createSampleCustomer('ecommerce'),
      address: {
        line1: '123 E-commerce Street',
        city: 'Manila',
        state: 'Metro Manila',
        postal_code: '1000',
        country: 'PH'
      }
    });
    
    // Create checkout session with complex line items
    const complexSessionData = {
      line_items: [
        {
          name: 'Laptop Computer',
          amount: 4500000, // ₱45,000.00
          currency: 'php',
          quantity: 1,
          description: 'High-performance laptop for business'
        },
        {
          name: 'Wireless Mouse',
          amount: 150000, // ₱1,500.00
          currency: 'php',
          quantity: 2,
          description: 'Ergonomic wireless mouse'
        },
        {
          name: 'Extended Warranty',
          amount: 500000, // ₱5,000.00
          currency: 'php',
          quantity: 1,
          description: '2-year extended warranty coverage'
        }
      ],
      customer: customer.id,
      success_url: 'https://shop.example.com/success',
      cancel_url: 'https://shop.example.com/cart',
      mode: 'payment',
      allow_promotion_codes: true,
      shipping_address_collection: {
        allowed_countries: ['PH']
      },
      metadata: {
        order_type: 'electronics',
        customer_tier: 'gold',
        promotion_applied: 'NEWCUSTOMER10',
        source: 'advanced_flow_demo',
        sales_rep: 'john.doe@example.com'
      }
    };
    
    const complexSession = await magpie.checkout.sessions.create(complexSessionData);
    
    const totalAmount = complexSessionData.line_items.reduce(
      (sum, item) => sum + (item.amount * item.quantity), 0
    );
    
    logSuccess('Complex checkout session created:', {
      id: complexSession.id,
      customer: customer.name,
      total_amount: formatCurrency(totalAmount),
      items_count: complexSessionData.line_items.length,
      checkout_url: complexSession.url
    });
    
    // Create a payment intent for server-side processing
    logInfo('Creating payment intent for server-side processing...');
    
    const paymentIntent = await magpie.paymentIntents.create({
      amount: totalAmount,
      currency: 'php',
      customer: customer.id,
      description: 'Complex e-commerce order payment',
      payment_method_types: ['card'],
      metadata: {
        order_id: 'ORDER-COMPLEX-' + Date.now(),
        session_id: complexSession.id,
        processing_method: 'server_side'
      }
    });
    
    logSuccess('Payment intent created:', {
      id: paymentIntent.id,
      amount: formatCurrency(paymentIntent.amount),
      status: paymentIntent.status,
      client_secret: paymentIntent.client_secret ? '***' + paymentIntent.client_secret.slice(-4) : 'N/A'
    });
    
    return {
      customer,
      session: complexSession,
      paymentIntent,
      totalAmount
    };
    
  } catch (error) {
    handleMagpieError(error);
    return null;
  }
}

/**
 * Interactive menu for advanced demos
 */
async function runInteractiveDemo() {
  console.log('\n💳 Welcome to Magpie SDK Advanced Payment Flow Demo!\n');
  
  const choices = [
    { name: '1. Checkout Session Demo', value: 'checkout' },
    { name: '2. Payment Links Demo', value: 'payment-links' },
    { name: '3. Refunds Processing Demo', value: 'refunds' },
    { name: '4. Complex E-commerce Scenario', value: 'complex' },
    { name: '5. Run All Demos', value: 'all' },
    { name: '6. Exit', value: 'exit' }
  ];
  
  const { action } = await inquirer.prompt([
    {
      type: 'list',
      name: 'action',
      message: 'Which advanced demo would you like to run?',
      choices: choices
    }
  ]);
  
  switch (action) {
    case 'checkout':
      await createCheckoutSessionDemo();
      break;
      
    case 'payment-links':
      await createPaymentLinkDemo();
      break;
      
    case 'refunds':
      await processRefundDemo();
      break;
      
    case 'complex':
      await complexPaymentScenarioDemo();
      break;
      
    case 'all':
      await runAllDemos();
      break;
      
    case 'exit':
      logInfo('Thanks for exploring advanced Magpie SDK features! 👋');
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
    logInfo('Thanks for exploring advanced Magpie SDK features! 👋');
  }
}

/**
 * Run all advanced demos in sequence
 */
async function runAllDemos() {
  logSection('Running All Advanced Payment Flow Demos');
  
  logInfo('This will demonstrate all advanced features in sequence...');
  
  // Demo 1: Checkout Session
  await createCheckoutSessionDemo();
  await sleep(2000);
  
  // Demo 2: Payment Links
  await createPaymentLinkDemo();
  await sleep(2000);
  
  // Demo 3: Refunds
  await processRefundDemo();
  await sleep(2000);
  
  // Demo 4: Complex Scenario
  await complexPaymentScenarioDemo();
  
  logSection('All Advanced Demos Complete! 🎉');
  logInfo('You have successfully demonstrated all advanced Magpie SDK payment flows.');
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
  
  // Check if running with arguments or interactively
  const args = process.argv.slice(2);
  if (args.length > 0) {
    switch (args[0]) {
      case '--checkout':
        await createCheckoutSessionDemo();
        break;
      case '--payment-links':
        await createPaymentLinkDemo();
        break;
      case '--refunds':
        await processRefundDemo();
        break;
      case '--complex':
        await complexPaymentScenarioDemo();
        break;
      case '--all':
        await runAllDemos();
        break;
      default:
        await runInteractiveDemo();
    }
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
  createCheckoutSessionDemo,
  createPaymentLinkDemo,
  processRefundDemo,
  complexPaymentScenarioDemo,
  runAllDemos
};
