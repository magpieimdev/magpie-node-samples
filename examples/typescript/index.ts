#!/usr/bin/env node

/**
 * Magpie Node.js SDK - TypeScript Integration Example
 * 
 * This example demonstrates the full TypeScript integration with the Magpie SDK:
 * - Type-safe API calls with full IntelliSense
 * - Custom type definitions for business logic
 * - Modern async/await patterns
 * - Proper error handling with typed exceptions
 * 
 * Run this example with: npm run typescript
 */

import * as dotenv from 'dotenv';
import Magpie from '@magpieim/magpie-node';

// Load environment variables
dotenv.config({ path: '../../.env' });

/**
 * Business type definitions for type safety
 */
interface CustomerBusinessInfo {
  segment: 'startup' | 'smb' | 'enterprise';
  industry: string;
  annualRevenue: number;
  employeeCount: number;
}

interface CustomerData {
  name: string;
  email: string;
  phone?: string;
  address?: {
    line1: string;
    line2?: string;
    city: string;
    state: string;
    postal_code: string;
    country: string;
  };
  businessInfo: CustomerBusinessInfo;
}

interface PaymentMethodData {
  type: 'card';
  card: {
    number: string;
    expMonth: number;
    expYear: number;
    cvc: string;
  };
}

interface PaymentRequest {
  customerId: string;
  amount: number;
  currency: string;
  description: string;
  paymentMethod: PaymentMethodData;
  metadata?: Record<string, string>;
}

interface PaymentResult {
  chargeId: string;
  status: 'succeeded' | 'pending' | 'failed';
  amount: number;
  currency: string;
  processingTime: number;
}

interface RefundRequest {
  amount?: number;
  reason: 'duplicate' | 'fraudulent' | 'requested_by_customer';
  metadata?: Record<string, string>;
}

interface RefundResult {
  refundId: string;
  status: string;
  amount: number;
  reason: string;
}

/**
 * TypeScript Logger with colored output
 */
class Logger {
  private context: string;

  constructor(context: string) {
    this.context = context;
  }

  private formatMessage(level: string, message: string): string {
    const timestamp = new Date().toISOString();
    return `[${timestamp}] [${this.context}] ${level}: ${message}`;
  }

  info(message: string, data?: any): void {
    console.log('\u001b[34m' + this.formatMessage('INFO', message) + '\u001b[0m');
    if (data) {
      console.log('\u001b[90m' + JSON.stringify(data, null, 2) + '\u001b[0m');
    }
  }

  success(message: string, data?: any): void {
    console.log('\u001b[32m✅ ' + this.formatMessage('SUCCESS', message) + '\u001b[0m');
    if (data) {
      console.log('\u001b[90m' + JSON.stringify(data, null, 2) + '\u001b[0m');
    }
  }

  error(message: string, error?: any): void {
    console.log('\u001b[31m❌ ' + this.formatMessage('ERROR', message) + '\u001b[0m');
    if (error) {
      if (error instanceof Error) {
        console.log('\u001b[31m' + error.message + '\u001b[0m');
        if (error.stack) {
          console.log('\u001b[90m' + error.stack + '\u001b[0m');
        }
      } else {
        console.log('\u001b[31m' + JSON.stringify(error, null, 2) + '\u001b[0m');
      }
    }
  }

  section(title: string): void {
    console.log('\n' + '\u001b[36m' + '='.repeat(60) + '\u001b[0m');
    console.log('\u001b[36m' + '  ' + title + '\u001b[0m');
    console.log('\u001b[36m' + '='.repeat(60) + '\u001b[0m');
  }
}

/**
 * Customer service with type safety
 */
class CustomerService {
  private magpie: Magpie;
  private logger: Logger;

  constructor(magpie: Magpie, logger: Logger) {
    this.magpie = magpie;
    this.logger = logger;
  }

  async createCustomer(data: CustomerData): Promise<Magpie.Customer> {
    try {
      this.logger.info(`Creating customer: ${data.name}`);

      const customer = await this.magpie.customers.create({
        name: data.name,
        email: data.email,
        phone: data.phone,
        address: data.address,
        metadata: {
          segment: data.businessInfo.segment,
          industry: data.businessInfo.industry,
          annual_revenue: data.businessInfo.annualRevenue.toString(),
          employee_count: data.businessInfo.employeeCount.toString(),
          created_by: 'typescript_demo'
        }
      });

      this.logger.success(`Customer created: ${customer.id}`, {
        id: customer.id,
        name: customer.name,
        email: customer.email,
        segment: data.businessInfo.segment
      });

      return customer;
    } catch (error) {
      this.logger.error('Failed to create customer', error);
      throw error;
    }
  }

  async getRecentCustomers(): Promise<Magpie.Customer[]> {
    try {
      const customers = await this.magpie.customers.list({ limit: 10 });
      this.logger.info(`Retrieved ${customers.data.length} recent customers`);
      return customers.data;
    } catch (error) {
      this.logger.error('Failed to get recent customers', error);
      throw error;
    }
  }

  async getCustomerMetrics(customerIds: string[]): Promise<{
    totalCustomers: number;
    enterpriseCount: number;
    smbCount: number;
    startupCount: number;
  }> {
    // This is a mock implementation for demo purposes
    const metrics = {
      totalCustomers: customerIds.length,
      enterpriseCount: Math.floor(customerIds.length * 0.2),
      smbCount: Math.floor(customerIds.length * 0.5),
      startupCount: Math.floor(customerIds.length * 0.3)
    };

    this.logger.info('Generated customer metrics', metrics);
    return metrics;
  }
}

/**
 * Payment service with type safety
 */
class PaymentService {
  private magpie: Magpie;
  private logger: Logger;

  constructor(magpie: Magpie, logger: Logger) {
    this.magpie = magpie;
    this.logger = logger;
  }

  private formatCurrency(amount: number): string {
    return `₱${(amount / 100).toFixed(2)}`;
  }

  async processPayment(request: PaymentRequest): Promise<PaymentResult> {
    const startTime = Date.now();

    try {
      this.logger.info(
        `Processing payment for ${this.formatCurrency(request.amount)}`,
        { customerId: request.customerId, description: request.description }
      );

      // Create payment source
      const source = await this.magpie.sources.create({
        type: request.paymentMethod.type,
        card: request.paymentMethod.card,
        customer: request.customerId
      });

      this.logger.info(`Payment source created: ${source.id}`);

      // Create charge
      const charge = await this.magpie.charges.create({
        amount: request.amount,
        currency: request.currency,
        customer: request.customerId,
        source: source.id,
        description: request.description,
        metadata: request.metadata
      });

      const processingTime = Date.now() - startTime;

      const result: PaymentResult = {
        chargeId: charge.id,
        status: charge.status === 'succeeded' ? 'succeeded' : 'pending',
        amount: charge.amount,
        currency: charge.currency,
        processingTime
      };

      this.logger.success(
        `Payment processed in ${processingTime}ms`,
        {
          chargeId: result.chargeId,
          amount: this.formatCurrency(result.amount),
          status: result.status
        }
      );

      return result;
    } catch (error) {
      this.logger.error('Payment processing failed', error);
      throw error;
    }
  }

  async processRefund(chargeId: string, request: RefundRequest): Promise<RefundResult> {
    try {
      this.logger.info(`Processing refund for charge: ${chargeId}`, request);

      const refund = await this.magpie.refunds.create({
        charge: chargeId,
        amount: request.amount,
        reason: request.reason,
        metadata: request.metadata
      });

      const result: RefundResult = {
        refundId: refund.id,
        status: refund.status || 'pending',
        amount: refund.amount,
        reason: refund.reason || request.reason
      };

      this.logger.success(
        `Refund processed: ${this.formatCurrency(result.amount)}`,
        result
      );

      return result;
    } catch (error) {
      this.logger.error('Refund processing failed', error);
      throw error;
    }
  }
}

/**
 * Main TypeScript demonstration class
 */
class MagpieTypeScriptDemo {
  private readonly magpie: Magpie;
  private readonly customerService: CustomerService;
  private readonly paymentService: PaymentService;
  private readonly logger: Logger;

  constructor(apiKey: string) {
    // Initialize Magpie client with type safety
    this.magpie = new Magpie(apiKey, {
      timeout: parseInt(process.env.MAGPIE_TIMEOUT || '10000', 10),
      maxNetworkRetries: parseInt(process.env.MAGPIE_MAX_RETRIES || '3', 10),
      debug: process.env.MAGPIE_DEBUG === 'true'
    });

    // Initialize services with dependency injection
    this.logger = new Logger('MagpieTypeScriptDemo');
    this.customerService = new CustomerService(this.magpie, this.logger);
    this.paymentService = new PaymentService(this.magpie, this.logger);
  }

  /**
   * Demonstrate type-safe customer management
   */
  async demonstrateCustomerManagement(): Promise<Magpie.Customer[]> {
    this.logger.section('TypeScript Customer Management Demo');

    try {
      // Create customers with full type safety
      const customerData: CustomerData[] = [
        {
          name: 'Alice TypeScript',
          email: `alice.ts+${Date.now()}@example.com`,
          phone: '+63917111111',
          address: {
            line1: '123 TypeScript Street',
            city: 'Manila',
            state: 'Metro Manila',
            postal_code: '1000',
            country: 'PH'
          },
          businessInfo: {
            segment: 'enterprise',
            industry: 'technology',
            annualRevenue: 5000000,
            employeeCount: 50
          }
        },
        {
          name: 'Bob JavaScript',
          email: `bob.js+${Date.now()}@example.com`,
          phone: '+63917222222',
          businessInfo: {
            segment: 'startup',
            industry: 'fintech',
            annualRevenue: 500000,
            employeeCount: 5
          }
        }
      ];

      // Process customers with type safety
      const createdCustomers = await Promise.all(
        customerData.map(data => this.customerService.createCustomer(data))
      );

      this.logger.success(
        `Created ${createdCustomers.length} customers with full type safety`
      );

      // Demonstrate customer analytics with types
      const metrics = await this.customerService.getCustomerMetrics(
        createdCustomers.map(c => c.id)
      );

      this.logger.info('Customer metrics:', metrics);

      return createdCustomers;
    } catch (error) {
      this.logger.error('Customer management demo failed', error);
      throw error;
    }
  }

  /**
   * Demonstrate type-safe payment processing
   */
  async demonstratePaymentProcessing(): Promise<void> {
    this.logger.section('TypeScript Payment Processing Demo');

    try {
      // Create a customer for payment demo
      const customerData: CustomerData = {
        name: 'Payment Customer',
        email: `payment+${Date.now()}@example.com`,
        phone: '+63917333333',
        businessInfo: {
          segment: 'smb',
          industry: 'retail',
          annualRevenue: 1000000,
          employeeCount: 10
        }
      };

      const customer = await this.customerService.createCustomer(customerData);

      // Process payment with full type safety
      const paymentResult: PaymentResult = await this.paymentService.processPayment({
        customerId: customer.id,
        amount: 150000, // ₱1,500.00
        currency: 'php',
        description: 'TypeScript Demo Payment',
        paymentMethod: {
          type: 'card',
          card: {
            number: '4242424242424242',
            expMonth: 12,
            expYear: 2026,
            cvc: '123'
          }
        },
        metadata: {
          demoType: 'typescript',
          processedAt: new Date().toISOString()
        }
      });

      this.logger.success('Payment processed successfully:', paymentResult);

      // Demonstrate refund processing
      if (paymentResult.status === 'succeeded') {
        const refundResult = await this.paymentService.processRefund(
          paymentResult.chargeId,
          {
            amount: 50000, // ₱500.00 partial refund
            reason: 'requested_by_customer',
            metadata: {
              refundType: 'partial',
              requestedBy: 'customer_service'
            }
          }
        );

        this.logger.success('Refund processed:', refundResult);
      }

    } catch (error) {
      this.logger.error('Payment processing demo failed', error);
      throw error;
    }
  }

  /**
   * Demonstrate advanced TypeScript features with Magpie SDK
   */
  async demonstrateAdvancedFeatures(): Promise<void> {
    this.logger.section('Advanced TypeScript Features Demo');

    try {
      // Generic function with type constraints
      const processEntities = async <T extends { id: string }>(
        entities: T[],
        processor: (entity: T) => Promise<void>
      ): Promise<void> => {
        for (const entity of entities) {
          await processor(entity);
        }
      };

      // Use generic function with customer data
      const customers = await this.customerService.getRecentCustomers();
      
      await processEntities(customers, async (customer) => {
        this.logger.info(`Processing customer: ${customer.name} (${customer.id})`);
        // Additional processing logic here
      });

      // Conditional types and utility types
      type PaymentMethodType = NonNullable<PaymentRequest['paymentMethod']>;
      type CustomerBusinessInfo = NonNullable<CustomerData['businessInfo']>;
      type RequiredCustomerData = Required<Pick<CustomerData, 'name' | 'email'>>;

      // Type guards
      const isEnterpriseCustomer = (customer: any): customer is CustomerData => {
        return customer.metadata?.segment === 'enterprise';
      };

      // Filter and process enterprise customers
      const enterpriseCustomers = customers.filter(isEnterpriseCustomer);
      
      this.logger.success(
        `Found ${enterpriseCustomers.length} enterprise customers`
      );

      // Demonstrate advanced error handling with typed errors
      const handleTypedError = (error: unknown): void => {
        if (error instanceof Error) {
          this.logger.info(`Standard Error: ${error.message}`);
        } else if (typeof error === 'string') {
          this.logger.info(`String Error: ${error}`);
        } else {
          this.logger.info('Unknown Error Type');
        }
      };

      // Example usage
      try {
        throw new Error('Demo typed error');
      } catch (error) {
        handleTypedError(error);
      }

    } catch (error) {
      this.logger.error('Advanced features demo failed', error);
      throw error;
    }
  }

  /**
   * Run all TypeScript demonstrations
   */
  async runAllDemonstrations(): Promise<void> {
    this.logger.info('Starting Magpie TypeScript SDK Demonstrations');
    this.logger.info(`Environment: ${process.env.MAGPIE_ENVIRONMENT || 'test'}`);
    
    try {
      await this.demonstrateCustomerManagement();
      await this.demonstratePaymentProcessing();
      await this.demonstrateAdvancedFeatures();

      this.logger.section('All TypeScript Demos Complete! 🎉');
      this.logger.success(
        'You have successfully demonstrated type-safe Magpie SDK integration!'
      );

    } catch (error) {
      this.logger.error('Demo execution failed', error);
      throw error;
    }
  }
}

/**
 * Main execution function
 */
async function main(): Promise<void> {
  // Validate environment
  const apiKey = process.env.MAGPIE_SECRET_KEY;
  
  if (!apiKey) {
    console.error('❌ MAGPIE_SECRET_KEY not found in environment variables.');
    console.log('ℹ️  Please copy .env.example to .env and add your API key.');
    process.exit(1);
  }

  // Create and run demo
  const demo = new MagpieTypeScriptDemo(apiKey);
  await demo.runAllDemonstrations();
}

// Execute if called directly
if (require.main === module) {
  main().catch((error: Error) => {
    console.error('💥 Unexpected error in main:', error.message);
    console.error(error.stack);
    process.exit(1);
  });
}

export default MagpieTypeScriptDemo;
export type {
  CustomerData,
  PaymentRequest,
  PaymentResult,
  RefundRequest,
  RefundResult
};
