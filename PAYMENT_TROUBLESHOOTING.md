# Payment Verification Troubleshooting

## Error: "Failed to verify payment: Forbidden"

This error occurs when the x402 middleware cannot verify the payment authorization from your purchaser account.

### Common Causes

1. **Insufficient USDC Balance** (Most Common)
   - Your purchaser account doesn't have enough USDC to fulfill the payment
   - Faucet limits have been reached

2. **Insufficient ETH for Gas**
   - The account needs ETH to pay for gas fees when verifying payments

3. **Invalid Payment Signature**
   - Rare, usually caused by network or timing issues

## How This Error Occurs

The "Failed to verify payment: Forbidden" error happens during the x402 payment verification flow:

1. **Payment Request**: Your app attempts to access a paywalled endpoint (e.g., `/blog` or `/api/add`)
2. **Authorization Created**: The x402-fetch library creates a signed payment authorization from your purchaser account
3. **Verification Fails**: The middleware cannot verify the payment because the purchaser account lacks sufficient USDC to fulfill the authorization
4. **Error Returned**: The server returns "Forbidden" instead of processing the request

**Common Triggers:**
- 💸 **CDP Faucet Limits**: You've exceeded the daily/hourly faucet request limits
- 🆕 **New Account**: First-time setup before funds arrive
- 📉 **Depleted Balance**: Previous transactions used up all available USDC
- ⏱️ **Pending Transactions**: Funds are in transit but not yet confirmed

## Quick Fix: Fund Your Purchaser Account

### Step 1: Get Your Purchaser Account Address

When you run the dev server, look for this line in the logs:
```
Purchaser account address: 0x...
```

Example from logs: **`0x0D25ebF6C6f87a515d34c04f13692f06C3026B7D`**

### Step 2: Fund with Testnet USDC

**Option A: Circle Faucet (Recommended - 10 USDC)**
1. Go to: https://faucet.circle.com/
2. Select "Base Sepolia" network
3. Enter your purchaser address
4. Complete verification (if required)
5. Request USDC (you'll get 10 USDC = 10,000 micro-payments)

**Option B: Alchemy Faucet (ETH + Some tokens)**
1. Visit: https://www.alchemy.com/faucets/base-sepolia
2. Connect wallet or paste your purchaser address
3. Request testnet ETH (automatically includes some test tokens)

**Option C: QuickNode Faucet**
1. Visit: https://faucet.quicknode.com/base/sepolia
2. Enter your purchaser address
3. Request testnet assets

**Option D: Bridge from Another Testnet**
1. Get Sepolia USDC from other faucets
2. Use Superbridge: https://superbridge.app/base-sepolia
3. Bridge Sepolia USDC to Base Sepolia

**Option E: Transfer from Another Wallet**
If you have testnet USDC in another wallet:
1. Open your wallet (MetaMask, Coinbase Wallet, etc.)
2. Switch to Base Sepolia network
3. Send USDC to your purchaser address
4. USDC Token Address: `0x036CbD53842c5426634e7929541eC2318f3dCF7e`

### Step 3: Verify Funds Arrived

**Check on BaseScan:**
```
https://sepolia.basescan.org/address/[YOUR_ADDRESS]
```

Look for:
- **ETH Balance**: Should have at least 0.001 ETH for gas fees
- **USDC Balance**: Should show testnet USDC tokens (minimum 0.1 USDC for testing)

**Note:** It may take 1-2 minutes for transactions to confirm on the blockchain.

## Understanding the Payment Flow

When you run a job with "Enable Payment":

1. **First Request (402 Payment Required)**
   ```
   GET /blog
   → 402 Payment Required
   → Returns payment requirements
   ```

2. **Payment Authorization Created**
   ```
   x402-fetch creates a signed authorization:
   - from: Purchaser account
   - to: Seller account  
   - value: Required amount (e.g., 1000 USDC units = $0.001)
   ```

3. **Second Request (With Payment)**
   ```
   GET /blog
   Headers: { X-PAYMENT: "..." }
   → Middleware verifies payment
   → If valid: Returns content
   → If invalid: 500 Forbidden
   ```

## Verification Failure Reasons

The middleware (`src/middleware.ts`) uses the `@coinbase/x402` facilitator to verify payments. It fails with "Forbidden" when:

### 1. Insufficient USDC Balance
```
Required: $0.001 (1000 USDC units)
Your Balance: 0 USDC
→ Result: Forbidden
```

**Fix**: Fund your account with USDC

### 2. No Allowance
The purchaser needs to have approved the payment authorization.

**Fix**: The x402-fetch library handles this automatically, but requires sufficient balance

### 3. Expired Authorization
Authorizations are valid for 15 minutes (900 seconds).

**Fix**: Retry the request to generate a new authorization

## Advanced Solution: Create a New CDP Account

If all faucets are exhausted and you can't get testnet funds, you can create a new CDP account:

### Step 1: Create New CDP Credentials

1. Go to [Coinbase CDP Portal](https://portal.cdp.coinbase.com/)
2. Create a new API Key:
   - Navigate to **API Keys** section
   - Click **Create API Key**
   - Save the credentials securely

### Step 2: Update Environment Variables

Update your `.env.local` with the new credentials:

```bash
# New CDP credentials
CDP_API_KEY_ID=your-new-api-key-id
CDP_API_KEY_SECRET=your-new-api-key-secret
CDP_WALLET_SECRET=your-new-wallet-secret
```

### Step 3: Clear Account Cache

Delete the `.next` folder to ensure the app uses the new credentials:

```bash
rm -rf .next
pnpm dev
```

The app will create new purchaser and seller accounts and automatically request faucet funds.

### Alternative: Use Different Account Names

You can also modify `src/lib/accounts.ts` to create accounts with different names:

```typescript
// Change "purchaser-account" to "purchaser-account-2"
purchaserAccountCache = await cdp.evm.getOrCreateAccount({
  name: "purchaser-account-2", // New name = new account
});
```

This creates a fresh account that can request faucet funds independently.

## Testing Without Payment

If you want to test without dealing with payments:

### Option 1: Disable Payment in Playground
Uncheck the "Enable Payment" checkbox in the Job Playground

### Option 2: Access Non-Paywalled Routes
The `/api/add` endpoint is paywalled, but you can create a test endpoint:

```typescript
// src/app/api/test-add/route.ts
export async function POST(request: Request) {
  const { a, b } = await request.json();
  return Response.json({ result: a + b });
}
```

Update the math job to use `/api/test-add` when payment is disabled.

## Checking Account Balances

To check if your accounts have funds:

### Using BaseScan
```
Purchaser: https://sepolia.basescan.org/address/0x0D25ebF6C6f87a515d34c04f13692f06C3026B7D
Seller: https://sepolia.basescan.org/address/[SELLER_ADDRESS]
```

### Using CDP SDK (Add to your code)
```typescript
import { createPublicClient, http } from 'viem';
import { baseSepolia } from 'viem/chains';

const client = createPublicClient({
  chain: baseSepolia,
  transport: http(),
});

// Check ETH balance
const ethBalance = await client.getBalance({
  address: purchaserAccountCache.address,
});
console.log('ETH Balance:', ethBalance);

// Check USDC balance
const usdcBalance = await client.readContract({
  address: '0x036CbD53842c5426634e7929541eC2318f3dCF7e', // USDC on Base Sepolia
  abi: [{ name: 'balanceOf', type: 'function', stateMutability: 'view', inputs: [{ type: 'address' }], outputs: [{ type: 'uint256' }] }],
  functionName: 'balanceOf',
  args: [purchaserAccountCache.address],
});
console.log('USDC Balance:', usdcBalance);
```

## Production Considerations

When moving to production (`base` network):

1. **Use Real USDC**: Bridge real USDC to Base mainnet
2. **Fund Purchaser Account**: Ensure it has sufficient USDC for expected usage
3. **Monitor Balances**: Set up alerts for low balances
4. **Adjust Prices**: Review pricing in `src/middleware.ts`
5. **Error Handling**: Implement user-facing error messages for payment failures

## Related Files

- **Middleware**: `src/middleware.ts` - Payment configuration
- **Accounts**: `src/lib/accounts.ts` - Account management
- **Bot Route**: `src/app/api/bot/route.ts` - Job execution with payments
- **Environment**: `src/lib/env.ts` - Network configuration

## Getting Help

If you're still having issues:

1. Check the terminal logs for detailed error messages
2. Verify your purchaser address has funds on BaseScan
3. Ensure you're on the correct network (`base-sepolia`)
4. Try running the job without payment enabled first
5. Check the x402 documentation: https://docs.x402.org

## Debugging from Logs

When payment verification fails, you'll see a specific sequence in your terminal logs:

### Successful Payment Flow (What You Want to See)
```
✅ Purchaser account address: 0x...
✅ Requested testnet ETH for purchaser account
✅ Requested testnet USDC for purchaser account
✅ Wallet client initialized successfully
✅ Request: GET /blog
✅ Response: GET /blog 200 OK
```

### Failed Payment Flow (Forbidden Error)
```
⚠️  Purchaser account address: 0x...
⚠️  ETH faucet limit reached - account may already have funds
⚠️  USDC faucet limit reached - account may already have funds
⚠️  IMPORTANT: Faucet limits reached!
✅ Wallet client initialized successfully
❌ Request: GET /blog
❌ Response: GET /blog 402 Payment Required
❌ Response Body: { x402Version: 1, error: 'X-PAYMENT header is required', ... }
❌ Request: GET /blog (with X-PAYMENT header)
❌ [Error: Failed to verify payment: Forbidden]
❌ Response: GET /blog 500 Internal Server Error
```

### What Each Error Means

**Line: `faucet_limit_exceeded`**
- **Meaning**: You've hit the CDP faucet daily limit
- **Impact**: Cannot auto-fund account from CDP faucet
- **Action**: Use external faucets or create new CDP account

**Line: `X-PAYMENT header is required`**
- **Meaning**: First request to paywalled endpoint (expected)
- **Impact**: Triggers payment flow
- **Action**: None needed, this is normal

**Line: `Failed to verify payment: Forbidden`**
- **Meaning**: Payment authorization exists but cannot be verified
- **Impact**: Transaction fails, no content returned
- **Action**: Fund your purchaser account immediately

**Line: `500 Internal Server Error`**
- **Meaning**: Middleware couldn't process the payment
- **Impact**: Request fails after payment attempt
- **Action**: Check account balance and retry

## Summary of Common Scenarios

### Scenario 1: Brand New Setup
**Logs show:**
```
✅ Requested testnet ETH for purchaser account
✅ Requested testnet USDC for purchaser account
```
**Status**: ✅ You're good! Funds should arrive in 1-2 minutes.

### Scenario 2: Faucet Limits Reached
**Logs show:**
```
⚠️  USDC faucet limit reached - account may already have funds
⚠️  IMPORTANT: Faucet limits reached!
```
**Status**: ⚠️ Check your balance on BaseScan. If zero, use external faucets.

### Scenario 3: Account Has Funds But Still Failing
**Logs show:**
```
✅ Wallet client initialized successfully
❌ Failed to verify payment: Forbidden
```
**Possible causes:**
- Insufficient ETH for gas (need at least 0.001 ETH)
- USDC balance too low (check on BaseScan)
- Network congestion (rare, retry after a minute)

### Scenario 4: Network/Timing Issues
**Logs show:**
```
❌ Error: An error occurred: Internal Server Error
```
**Action**: Wait 30 seconds and retry. If persists, restart dev server.

## Quick Decision Tree

```
Got "Failed to verify payment: Forbidden"?
│
├─ See "faucet_limit_exceeded" in logs?
│  ├─ YES → Use external faucet (Circle recommended)
│  └─ NO → Check if funds are pending
│
├─ Funds visible on BaseScan?
│  ├─ YES → Check ETH balance (need 0.001+ ETH)
│  └─ NO → Wait 2 minutes, then use faucet
│
└─ Still not working?
   └─ Create new CDP account or change account name
```

