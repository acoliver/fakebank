/**
 * Barrel export for all service clients
 */

export { SecurityClient } from './SecurityClient';
export { AccountsClient } from './AccountsClient';
export { ConsumerClient } from './ConsumerClient';
export { CreditRatingClient } from './CreditRatingClient';
export { RiskAssessmentClient } from './RiskAssessmentClient';

// Singleton instances
import { RiskAssessmentClient } from './RiskAssessmentClient';
export const getRiskAssessmentClient = () => new RiskAssessmentClient();