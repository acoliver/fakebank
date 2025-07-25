import { Repository } from 'typeorm';
import { Consumer } from '@models/Consumer';
import { Account } from '@models/Account';
import { PublicRecord } from '@models/PublicRecord';
import { Inquiry } from '@models/Inquiry';
import { Employment } from '@models/Employment';
import { AccountType, AccountStatus, PublicRecordType, PublicRecordStatus, InquiryType, PaymentStatus } from '@types';
import { CreditScoreCalculator } from '@services/CreditScoreCalculator';
export class DataGeneratorService {
  private consumerRepository: Repository<Consumer>;
  private accountRepository: Repository<Account>;
  private publicRecordRepository: Repository<PublicRecord>;
  private inquiryRepository: Repository<Inquiry>;
  private employmentRepository: Repository<Employment>;

  constructor(
    consumerRepo: Repository<Consumer>,
    accountRepo: Repository<Account>,
    publicRecordRepo: Repository<PublicRecord>,
    inquiryRepo: Repository<Inquiry>,
    employmentRepo: Repository<Employment>
  ) {
    this.consumerRepository = consumerRepo;
    this.accountRepository = accountRepo;
    this.publicRecordRepository = publicRecordRepo;
    this.inquiryRepository = inquiryRepo;
    this.employmentRepository = employmentRepo;
  }

  public async generateTestData(count: number = 500): Promise<void> {
    const calculator = new CreditScoreCalculator();
    
    for (let i = 0; i < count; i++) {
      const consumer = this.generateConsumer(i);
      const savedConsumer = await this.consumerRepository.save(consumer);
      
      const accounts = this.generateAccountsForConsumer(savedConsumer.ssn, savedConsumer.creditScore);
      const savedAccounts = await this.accountRepository.save(accounts);
      
      const publicRecords = this.generatePublicRecordsForConsumer(savedConsumer.ssn, savedConsumer.creditScore);
      if (publicRecords.length > 0) {
        await this.publicRecordRepository.save(publicRecords);
      }
      
      const inquiries = this.generateInquiriesForConsumer(savedConsumer.ssn);
      const savedInquiries = await this.inquiryRepository.save(inquiries);
      
      const employment = this.generateEmploymentHistoryForConsumer(savedConsumer.ssn);
      await this.employmentRepository.save(employment);
      
      // Calculate actual credit score based on generated data
      const publicRecs = await this.publicRecordRepository.find({ where: { consumerSsn: savedConsumer.ssn } });
      const score = calculator.calculateCreditScore(savedAccounts, publicRecs, savedInquiries);
      savedConsumer.creditScore = score;
      await this.consumerRepository.save(savedConsumer);
    }
  }

  private generateConsumer(index: number): Partial<Consumer> {
    const firstNames = ['John', 'Jane', 'Michael', 'Sarah', 'Robert', 'Emily', 'David', 'Lisa', 'James', 'Mary'];
    const lastNames = ['Smith', 'Johnson', 'Williams', 'Brown', 'Jones', 'Garcia', 'Miller', 'Davis', 'Rodriguez', 'Martinez'];
    const states = ['CA', 'TX', 'FL', 'NY', 'PA', 'IL', 'OH', 'GA', 'NC', 'MI'];
    
    const birthYear = 1950 + Math.floor(Math.random() * 55);
    const moveInYear = 2015 + Math.floor(Math.random() * 8);
    
    return {
      ssn: this.generateSSN(index),
      firstName: this.randomChoice(firstNames),
      lastName: this.randomChoice(lastNames),
      dateOfBirth: new Date(birthYear, Math.floor(Math.random() * 12), 1 + Math.floor(Math.random() * 28)),
      currentAddressStreet: `${100 + index} ${this.randomChoice(['Main', 'Oak', 'Elm', 'Pine', 'Maple'])} St`,
      currentAddressCity: this.randomChoice(['Springfield', 'Riverside', 'Franklin', 'Madison', 'Georgetown']),
      currentAddressState: this.randomChoice(states),
      currentAddressZipCode: `${10000 + Math.floor(Math.random() * 89999)}`,
      currentAddressMoveInDate: new Date(moveInYear, Math.floor(Math.random() * 12), 1),
      phoneNumber: `555-${String(Math.floor(Math.random() * 900) + 100)}-${String(Math.floor(Math.random() * 9000) + 1000)}`,
      email: `user${index}@example.com`,
      creditScore: this.generateCreditScore()
    };
  }

  private generateAccountsForConsumer(ssn: string, creditScore: number): Partial<Account>[] {
    const accountCount = 3 + Math.floor(Math.random() * 13); // 3-15 accounts
    const accounts: Partial<Account>[] = [];
    const creditors = ['Bank of America', 'Chase', 'Wells Fargo', 'Capital One', 'Citi', 'Discover', 'American Express'];
    
    for (let i = 0; i < accountCount; i++) {
      const accountAge = 1 + Math.floor(Math.random() * 120); // 1-120 months
      const openDate = new Date();
      openDate.setMonth(openDate.getMonth() - accountAge);
      
      const type = this.randomChoice(Object.values(AccountType));
      const isOpen = Math.random() < 0.7; // 70% open
      const status = isOpen ? AccountStatus.OPEN : this.randomChoice([AccountStatus.CLOSED, AccountStatus.PAID_CLOSED]);
      
      let creditLimit = 0;
      let balance = 0;
      
      if (type === AccountType.CREDIT_CARD) {
        creditLimit = Math.floor(Math.random() * 20000) + 1000;
        balance = creditScore > 700 ? Math.floor(creditLimit * 0.1 * Math.random()) : Math.floor(creditLimit * 0.5 * Math.random());
      } else if (type === AccountType.AUTO_LOAN) {
        creditLimit = Math.floor(Math.random() * 40000) + 10000;
        balance = isOpen ? Math.floor(creditLimit * 0.6 * Math.random()) : 0;
      } else if (type === AccountType.MORTGAGE) {
        creditLimit = Math.floor(Math.random() * 400000) + 100000;
        balance = isOpen ? Math.floor(creditLimit * 0.8 * Math.random()) : 0;
      }
      
      accounts.push({
        accountNumber: `${type.substring(0, 3).toUpperCase()}${Math.floor(Math.random() * 1000000000)}`,
        type,
        creditor: this.randomChoice(creditors),
        status,
        balance,
        creditLimit,
        monthlyPayment: balance > 0 ? Math.floor(balance * 0.05) : undefined,
        openDate,
        closeDate: !isOpen ? new Date() : undefined,
        paymentHistory: this.generatePaymentHistory(accountAge, creditScore),
        consumerSsn: ssn
      });
    }
    
    return accounts;
  }

  private generatePublicRecordsForConsumer(ssn: string, creditScore: number): Partial<PublicRecord>[] {
    const records: Partial<PublicRecord>[] = [];
    
    // 70% have none, 20% have 1, 10% have 2+
    const recordProbability = Math.random();
    let recordCount = 0;
    
    if (recordProbability > 0.9) {
      recordCount = 2 + Math.floor(Math.random() * 2);
    } else if (recordProbability > 0.7) {
      recordCount = 1;
    }
    
    // Poor credit scores more likely to have records
    if (creditScore < 600 && recordCount === 0 && Math.random() < 0.5) {
      recordCount = 1;
    }
    
    for (let i = 0; i < recordCount; i++) {
      const type = this.randomChoice(Object.values(PublicRecordType));
      const filingDate = this.randomDate(new Date(2015, 0, 1), new Date());
      const isResolved = Math.random() < 0.4;
      
      records.push({
        type,
        filingDate,
        resolvedDate: isResolved ? this.randomDate(filingDate, new Date()) : undefined,
        amount: Math.floor(Math.random() * 50000) + 1000,
        courtName: `${this.randomChoice(['District', 'County', 'Municipal'])} Court`,
        caseNumber: `${new Date().getFullYear()}-CV-${Math.floor(Math.random() * 100000)}`,
        status: isResolved ? PublicRecordStatus.SATISFIED : PublicRecordStatus.ACTIVE,
        consumerSsn: ssn
      });
    }
    
    return records;
  }

  private generateInquiriesForConsumer(ssn: string): Partial<Inquiry>[] {
    const inquiries: Partial<Inquiry>[] = [];
    const creditors = ['Bank of America', 'Chase', 'Wells Fargo', 'Capital One', 'Citi', 'Discover', 'Car Dealer'];
    
    // Generate 0-5 inquiries
    const inquiryCount = Math.floor(Math.random() * 6);
    
    for (let i = 0; i < inquiryCount; i++) {
      const date = this.randomDate(new Date(Date.now() - 365 * 24 * 60 * 60 * 1000), new Date());
      const type = Math.random() < 0.8 ? InquiryType.HARD : InquiryType.SOFT;
      
      inquiries.push({
        creditor: this.randomChoice(creditors),
        type,
        date,
        purpose: type === InquiryType.HARD ? 'credit application' : 'account review',
        consumerSsn: ssn
      });
    }
    
    return inquiries;
  }

  private generateEmploymentHistoryForConsumer(ssn: string): Partial<Employment>[] {
    const employment: Partial<Employment>[] = [];
    const companies = ['Tech Corp', 'Finance Inc', 'Healthcare LLC', 'Retail Co', 'Manufacturing Ltd'];
    const positions = ['Manager', 'Senior Analyst', 'Developer', 'Specialist', 'Coordinator'];
    
    // 1-3 employers
    const employerCount = 1 + Math.floor(Math.random() * 3);
    let currentDate = new Date();
    
    for (let i = 0; i < employerCount; i++) {
      const startDate = new Date(currentDate);
      startDate.setFullYear(startDate.getFullYear() - Math.floor(Math.random() * 5) - 1);
      
      const isCurrentJob = i === 0;
      const endDate = isCurrentJob ? undefined : new Date(currentDate);
      
      employment.push({
        employer: this.randomChoice(companies),
        position: this.randomChoice(positions),
        startDate,
        endDate,
        annualIncome: 30000 + Math.floor(Math.random() * 120000),
        consumerSsn: ssn
      });
      
      if (!isCurrentJob) {
        currentDate = new Date(startDate);
        currentDate.setMonth(currentDate.getMonth() - 3); // 3 month gap
      }
    }
    
    return employment;
  }

  private generateSSN(index: number): string {
    const area = String(100 + Math.floor(index / 10000)).padStart(3, '0');
    const group = String(10 + Math.floor((index % 10000) / 100)).padStart(2, '0');
    const serial = String(1000 + (index % 100)).padStart(4, '0');
    return `${area}-${group}-${serial}`;
  }

  private generateCreditScore(): number {
    // Normal distribution:
    // 10% poor (300-579), 20% fair (580-669), 40% good (670-739)
    // 20% very good (740-799), 10% excellent (800-850)
    const rand = Math.random();
    
    if (rand < 0.1) return 300 + Math.floor(Math.random() * 280);
    if (rand < 0.3) return 580 + Math.floor(Math.random() * 90);
    if (rand < 0.7) return 670 + Math.floor(Math.random() * 70);
    if (rand < 0.9) return 740 + Math.floor(Math.random() * 60);
    return 800 + Math.floor(Math.random() * 51);
  }

  private generatePaymentHistory(accountAge: number, creditScore: number): string {
    const history = [];
    const monthsToGenerate = Math.min(accountAge, 24); // Last 24 months max
    
    for (let i = 0; i < monthsToGenerate; i++) {
      const date = new Date();
      date.setMonth(date.getMonth() - i);
      
      let status: PaymentStatus = PaymentStatus.CURRENT;
      
      // Higher credit scores = better payment history
      const lateProbability = creditScore > 750 ? 0.02 : creditScore > 650 ? 0.1 : 0.3;
      
      if (Math.random() < lateProbability) {
        const severity = Math.random();
        if (severity < 0.6) status = PaymentStatus.LATE_30;
        else if (severity < 0.9) status = PaymentStatus.LATE_60;
        else status = PaymentStatus.LATE_90;
      }
      
      history.push({
        date: date.toISOString().split('T')[0],
        status,
        amountPaid: status === PaymentStatus.CURRENT ? 100 + Math.floor(Math.random() * 400) : 0
      });
    }
    
    return JSON.stringify(history);
  }

  private randomChoice<T>(choices: T[]): T {
    if (choices.length === 0) {
      throw new Error('Cannot choose from empty array');
    }
    return choices[Math.floor(Math.random() * choices.length)]!;
  }

  private randomDate(start: Date, end: Date): Date {
    const startTime = start.getTime();
    const endTime = end.getTime();
    const randomTime = startTime + Math.random() * (endTime - startTime);
    return new Date(randomTime);
  }
}