import { randomInt } from 'crypto';

export function generateRiskAssessmentId(): string {
  const part1 = randomInt(100, 999);
  const part2 = randomInt(100, 999);
  const part3 = randomInt(100, 999);
  
  return `R-${part1}-${part2}-${part3}`;
}