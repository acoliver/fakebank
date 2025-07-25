export type ProductType = 'LOAN' | 'CREDIT_CARD' | 'MORTGAGE' | 'OVERDRAFT';
export type RiskLevel = 'LOW' | 'MEDIUM' | 'HIGH' | 'VERY_HIGH';

export interface RiskFactors {
  creditScore: number;
  creditScoreWeight: number;
  bankRelationshipScore: number;
  bankRelationshipWeight: number;
  overrides: string[];
}

export interface RiskAssessment {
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

export interface RiskAssessmentClientConfig {
  baseUrl: string;
  getToken: () => Promise<string>;
  timeout?: number;
  retryAttempts?: number;
  retryDelay?: number;
}

export interface HealthCheckResponse {
  status: string;
  service: string;
  timestamp: string;
  database: string;
}

export interface ErrorResponse {
  error: string;
  message: string;
  statusCode: number;
}