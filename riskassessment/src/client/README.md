# @fakebank/risk-assessment-client

TypeScript client library for the FakeBank Risk Assessment Service.

## Installation

```bash
npm install @fakebank/risk-assessment-client
```

## Usage

```typescript
import { RiskAssessmentClient } from '@fakebank/risk-assessment-client';

// Initialize the client
const client = new RiskAssessmentClient({
  baseUrl: 'http://localhost:3009',
  getToken: async () => {
    // Your token retrieval logic here
    return 'your-jwt-token';
  },
  timeout: 30000, // Optional: request timeout in ms (default: 30000)
  retryAttempts: 3, // Optional: number of retry attempts (default: 3)
  retryDelay: 1000 // Optional: delay between retries in ms (default: 1000)
});

// Create a new risk assessment
const assessment = await client.createAssessment('consumer-id', 'LOAN');

// Get a specific assessment
const assessment = await client.getAssessment('assessment-id');

// Get the latest assessment for a consumer
const latestAssessment = await client.getLatestAssessment('consumer-id');

// Get assessment history
const history = await client.getAssessmentHistory('consumer-id', 90); // Last 90 days

// Check service health
const health = await client.checkHealth();
```

## API Methods

### `createAssessment(consumerId: string, productType: ProductType): Promise<RiskAssessment>`
Creates a new risk assessment for a consumer and product type.

### `getAssessment(id: string): Promise<RiskAssessment>`
Retrieves a specific risk assessment by ID.

### `getLatestAssessment(consumerId: string): Promise<RiskAssessment | null>`
Gets the most recent assessment for a consumer.

### `getAssessmentHistory(consumerId: string, days?: number): Promise<RiskAssessment[]>`
Retrieves assessment history for a consumer, optionally limited to a number of days.

### `checkHealth(): Promise<HealthCheckResponse>`
Checks the health status of the Risk Assessment Service.

## Types

### ProductType
- `LOAN`
- `CREDIT_CARD`
- `MORTGAGE`
- `OVERDRAFT`

### RiskLevel
- `LOW`
- `MEDIUM`
- `HIGH`
- `VERY_HIGH`

### RiskAssessment
```typescript
interface RiskAssessment {
  id: string;
  consumerId: string;
  productType: ProductType;
  riskScore: number;
  riskLevel: RiskLevel;
  factors: RiskFactors;
  assessmentDate: string;
  expiryDate: string;
  createdBy: string;
  createdAt: string;
  updatedAt: string;
}
```

## Error Handling

The client includes automatic retry logic with exponential backoff for failed requests. Errors are thrown with descriptive messages including HTTP status codes and server error responses when available.