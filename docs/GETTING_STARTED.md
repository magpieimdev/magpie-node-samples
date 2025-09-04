# Getting Started with Magpie Node.js SDK

This guide will help you get up and running with the Magpie Node.js SDK samples in just a few minutes.

## Prerequisites

Before you begin, make sure you have:

- **Node.js 18+** installed on your machine
- A **Magpie account** with API access
- **Basic JavaScript/Node.js knowledge**

## Step 1: Get Your API Key

1. Sign up at [Magpie Dashboard](https://dashboard.magpie.im)
2. Navigate to **Developers** → **API Keys**
3. Copy your **Test Secret Key** (starts with `sk_test_`)
4. Keep this key secure - never share it publicly!

## Step 2: Clone and Setup

```bash
# Clone the samples repository
git clone https://github.com/magpieim/magpie-node-samples.git
cd magpie-node-samples

# Install dependencies
npm install

# Copy environment template
cp .env.example .env
```

## Step 3: Configure Environment

Edit your `.env` file and add your API key:

```bash
# Required: Your Magpie API key
MAGPIE_SECRET_KEY=sk_test_your_actual_key_here

# Optional: Keep these defaults for testing
MAGPIE_ENVIRONMENT=test
MAGPIE_DEBUG=true
```

## Step 4: Run The Example

```bash
npm run basic
```

```bash
# Advanced payment flows
npm run advanced

# TypeScript integration
npm run typescript

# Customer management deep dive
npm run basic:customer
```

### Explore the Code

- **Basic Example**: `examples/basic/index.js`
- **Advanced Example**: `examples/advanced-flow/index.js`
- **TypeScript Example**: `examples/typescript/index.ts`
- **Utilities**: `utils/helpers.js`

### Key Concepts to Understand

1. **Customers**: Represent people or businesses who make payments
2. **Sources**: Payment methods (credit cards, bank accounts, etc.)
3. **Charges**: Individual payment transactions
4. **Checkout Sessions**: Hosted payment pages for complex flows
5. **Payment Links**: Shareable links for invoices and billing

## Common First-Time Issues

### "Authentication failed"

Make sure your `.env` file has the correct API key:
```bash
MAGPIE_SECRET_KEY=sk_test_your_actual_key_here
```

### "Module not found"

Run `npm install` to install dependencies:
```bash
npm install
```

### TypeScript errors

Install TypeScript globally:
```bash
npm install -g typescript
```

## Understanding Test vs Live Mode

- **Test Mode** (`sk_test_...`): Safe for development, no real money
- **Live Mode** (`sk_live_...`): Real payments, use only in production

All our examples use test mode by default.

## Ready for Production?

When you're ready to go live:

1. Get your **Live API Key** from the Magpie Dashboard
2. Update your `.env` file:
   ```bash
   MAGPIE_SECRET_KEY=sk_live_your_live_key_here
   MAGPIE_ENVIRONMENT=live
   MAGPIE_DEBUG=false
   ```
3. Test thoroughly in a staging environment first!

## Need Help?

- Check the [full documentation](../README.md)
- Join our [Discord community](https://discord.gg/magpie)
- Email us at support@magpie.im

---

**You're all set!** 🎉 Start building amazing payment experiences with Magpie!
