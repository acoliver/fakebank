import { Account } from '@models/Account';
import { PublicRecord } from '@models/PublicRecord';
import { Inquiry } from '@models/Inquiry';
import { AccountType, AccountStatus, PaymentRecord, InquiryType, PublicRecordStatus } from '@types';

export class CreditScoreCalculator {
  public calculateCreditScore(
    accounts: Account[],
    publicRecords: PublicRecord[],
    inquiries: Inquiry[]
  ): number {
    if (accounts.length === 0) {
      return 650; // Base score for thin credit file
    }

    // Base score
    let baseScore = 300;
    
    // FICO Score components (scale each to contribute properly to 300-850 range)
    const paymentHistory = this.calculatePaymentHistoryScore(accounts);
    const utilization = this.calculateUtilizationScore(accounts);
    const historyLength = this.calculateHistoryLengthScore(accounts);
    const creditMix = this.calculateCreditMixScore(accounts);
    const newCredit = this.calculateNewCreditScore(inquiries);
    
    // Calculate weighted score (total possible: 550 points above base 300)
    const weightedScore = 
      (paymentHistory - 300) * 0.35 +  // 35% of available points
      (utilization - 300) * 0.30 +     // 30% of available points
      (historyLength - 300) * 0.15 +   // 15% of available points
      (creditMix - 300) * 0.10 +       // 10% of available points
      (newCredit - 300) * 0.10;        // 10% of available points
    
    // Apply public records penalty
    const publicRecordsPenalty = this.calculatePublicRecordsPenalty(publicRecords);
    
    const finalScore = baseScore + weightedScore - publicRecordsPenalty;
    
    // Ensure score is within FICO range (300-850)
    return Math.round(Math.max(300, Math.min(850, finalScore)));
  }

  private calculatePaymentHistoryScore(accounts: Account[]): number {
    if (accounts.length === 0) return 700;
    
    let totalScore = 0;
    let accountCount = 0;
    
    for (const account of accounts) {
      const paymentHistory = this.parsePaymentHistory(account.paymentHistory);
      const monthsSinceLate = this.getMonthsSinceLastLatePayment(paymentHistory);
      
      let accountScore = 850;
      
      if (monthsSinceLate !== null) {
        if (monthsSinceLate < 6) accountScore = 600;
        else if (monthsSinceLate < 12) accountScore = 650;
        else if (monthsSinceLate < 24) accountScore = 700;
        else accountScore = 750;
      }
      
      if (account.status === AccountStatus.CHARGE_OFF) {
        accountScore = Math.min(accountScore, 500);
      }
      
      totalScore += accountScore;
      accountCount++;
    }
    
    return accountCount > 0 ? totalScore / accountCount : 700;
  }

  private calculateUtilizationScore(accounts: Account[]): number {
    const creditCards = accounts.filter(a => 
      a.type === AccountType.CREDIT_CARD && 
      a.status === AccountStatus.OPEN
    );
    
    if (creditCards.length === 0) return 700;
    
    let totalBalance = 0;
    let totalLimit = 0;
    
    for (const card of creditCards) {
      totalBalance += Number(card.balance);
      totalLimit += Number(card.creditLimit || 0);
    }
    
    if (totalLimit === 0) return 700;
    
    const utilization = (totalBalance / totalLimit) * 100;
    
    if (utilization < 10) return 850;
    if (utilization < 30) return 800;
    if (utilization < 50) return 700;
    if (utilization < 70) return 650;
    if (utilization < 90) return 600;
    return 550;
  }

  private calculateHistoryLengthScore(accounts: Account[]): number {
    if (accounts.length === 0) return 650;
    
    let oldestAccountMonths = 0;
    let totalAgeMonths = 0;
    
    for (const account of accounts) {
      const ageMonths = this.getAccountAgeInMonths(account.openDate);
      oldestAccountMonths = Math.max(oldestAccountMonths, ageMonths);
      totalAgeMonths += ageMonths;
    }
    
    const averageAgeMonths = totalAgeMonths / accounts.length;
    
    // Score based on oldest account
    let score = 650;
    if (oldestAccountMonths >= 120) score = 850; // 10+ years
    else if (oldestAccountMonths >= 84) score = 800; // 7+ years
    else if (oldestAccountMonths >= 48) score = 750; // 4+ years
    else if (oldestAccountMonths >= 24) score = 700; // 2+ years
    else if (oldestAccountMonths >= 12) score = 650; // 1+ year
    else score = 600;
    
    // Adjust slightly for average age
    if (averageAgeMonths >= 60) score = Math.min(850, score + 25);
    
    return score;
  }

  private calculateCreditMixScore(accounts: Account[]): number {
    const openAccounts = accounts.filter(a => a.status === AccountStatus.OPEN);
    if (openAccounts.length === 0) return 650;
    
    const types = new Set(openAccounts.map(a => a.type));
    const typeCount = types.size;
    
    if (typeCount >= 4) return 850;
    if (typeCount === 3) return 800;
    if (typeCount === 2) return 750;
    if (typeCount === 1) return 700;
    return 650;
  }

  private calculateNewCreditScore(inquiries: Inquiry[]): number {
    const sixMonthsAgo = new Date();
    sixMonthsAgo.setMonth(sixMonthsAgo.getMonth() - 6);
    
    const recentHardInquiries = inquiries.filter(i => 
      i.type === InquiryType.HARD && 
      new Date(i.date) > sixMonthsAgo
    );
    
    if (recentHardInquiries.length === 0) return 850;
    if (recentHardInquiries.length === 1) return 800;
    if (recentHardInquiries.length === 2) return 750;
    if (recentHardInquiries.length === 3) return 700;
    if (recentHardInquiries.length === 4) return 650;
    return 600;
  }

  private calculatePublicRecordsPenalty(publicRecords: PublicRecord[]): number {
    if (publicRecords.length === 0) return 0;
    
    let penalty = 0;
    
    for (const record of publicRecords) {
      if (record.status === PublicRecordStatus.ACTIVE) {
        switch (record.type) {
          case 'BANKRUPTCY_CHAPTER_7':
          case 'BANKRUPTCY_CHAPTER_13':
            penalty += 200;
            break;
          case 'TAX_LIEN':
            penalty += 100;
            break;
          case 'CIVIL_JUDGMENT':
            penalty += 80;
            break;
          case 'COLLECTION':
            penalty += 50;
            break;
        }
      } else if (record.status === PublicRecordStatus.SATISFIED) {
        penalty += 25; // Small penalty for resolved items
      }
    }
    
    return Math.min(penalty, 300); // Cap penalty
  }

  private parsePaymentHistory(paymentHistoryJson: string | undefined): PaymentRecord[] {
    if (!paymentHistoryJson) return [];
    
    try {
      const parsed = JSON.parse(paymentHistoryJson);
      return Array.isArray(parsed) ? parsed : [];
    } catch {
      return [];
    }
  }

  private getAccountAgeInMonths(openDate: Date): number {
    const now = new Date();
    const open = new Date(openDate);
    const months = (now.getFullYear() - open.getFullYear()) * 12 + 
                   (now.getMonth() - open.getMonth());
    return Math.max(0, months);
  }

  private getMonthsSinceLastLatePayment(paymentHistory: PaymentRecord[]): number | null {
    if (!paymentHistory || paymentHistory.length === 0) return null;
    
    const lateStatuses = ['LATE_30', 'LATE_60', 'LATE_90', 'CHARGE_OFF'];
    let lastLateDate: Date | null = null;
    
    for (const payment of paymentHistory) {
      if (lateStatuses.includes(payment.status)) {
        const paymentDate = new Date(payment.date);
        if (!lastLateDate || paymentDate > lastLateDate) {
          lastLateDate = paymentDate;
        }
      }
    }
    
    if (!lastLateDate) return null;
    
    const now = new Date();
    const months = (now.getFullYear() - lastLateDate.getFullYear()) * 12 + 
                   (now.getMonth() - lastLateDate.getMonth());
    return Math.max(0, months);
  }
}