import { Repository } from 'typeorm';
import { Consumer } from '@models/Consumer';
import { Account } from '@models/Account';
import { PublicRecord } from '@models/PublicRecord';
import { Inquiry } from '@models/Inquiry';
import { Employment } from '@models/Employment';
import { CreditReport, InquiryType, AccountStatus } from '@types';
import { NotFoundError } from '@utils/errors';
import { CreditScoreCalculator } from '@services/CreditScoreCalculator';
export class CreditReportService {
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

  public async getSoftCreditReport(ssn: string): Promise<CreditReport> {
    const consumer = await this.getConsumerData(ssn);
    if (!consumer) {
      throw new NotFoundError(`Consumer not found with SSN: ${ssn}`);
    }
    
    const currentAccounts = await this.getCurrentAccounts(ssn);
    const publicRecords = await this.getPublicRecords(ssn);
    
    return {
      consumer: {
        ssn: consumer.ssn,
        firstName: consumer.firstName,
        lastName: consumer.lastName,
        dateOfBirth: consumer.dateOfBirth,
        currentAddress: {
          street: consumer.currentAddressStreet,
          city: consumer.currentAddressCity,
          state: consumer.currentAddressState,
          zipCode: consumer.currentAddressZipCode
        }
      },
      creditScore: consumer.creditScore,
      currentAccounts: currentAccounts.map(a => ({
        accountNumber: a.accountNumber,
        type: a.type,
        creditor: a.creditor,
        status: a.status,
        balance: Number(a.balance),
        creditLimit: a.creditLimit ? Number(a.creditLimit) : undefined,
        monthlyPayment: a.monthlyPayment ? Number(a.monthlyPayment) : undefined,
        openDate: a.openDate
      })),
      publicRecords: publicRecords.map(r => ({
        type: r.type,
        filingDate: r.filingDate,
        amount: r.amount ? Number(r.amount) : undefined,
        status: r.status
      }))
    };
  }

  public async getHardCreditReport(ssn: string): Promise<CreditReport> {
    const consumer = await this.getConsumerData(ssn);
    if (!consumer) {
      throw new NotFoundError(`Consumer not found with SSN: ${ssn}`);
    }
    
    const currentAccounts = await this.getCurrentAccounts(ssn);
    const closedAccounts = await this.getClosedAccounts(ssn);
    const publicRecords = await this.getPublicRecords(ssn);
    const inquiries = await this.getInquiries(ssn);
    const employment = await this.getEmploymentHistory(ssn);
    
    // Recalculate credit score
    const calculator = new CreditScoreCalculator();
    const allAccounts = [...currentAccounts, ...closedAccounts];
    const updatedScore = calculator.calculateCreditScore(allAccounts, publicRecords, inquiries);
    
    // Update consumer's credit score
    consumer.creditScore = updatedScore;
    await this.consumerRepository.save(consumer);
    
    return {
      consumer: {
        ssn: consumer.ssn,
        firstName: consumer.firstName,
        lastName: consumer.lastName,
        dateOfBirth: consumer.dateOfBirth,
        currentAddress: {
          street: consumer.currentAddressStreet,
          city: consumer.currentAddressCity,
          state: consumer.currentAddressState,
          zipCode: consumer.currentAddressZipCode
        }
      },
      creditScore: updatedScore,
      currentAccounts: currentAccounts.map(a => ({
        accountNumber: a.accountNumber,
        type: a.type,
        creditor: a.creditor,
        status: a.status,
        balance: Number(a.balance),
        creditLimit: a.creditLimit ? Number(a.creditLimit) : undefined,
        monthlyPayment: a.monthlyPayment ? Number(a.monthlyPayment) : undefined,
        openDate: a.openDate,
        paymentHistory: a.paymentHistory ? JSON.parse(a.paymentHistory) : undefined
      })),
      closedAccounts: closedAccounts.map(a => ({
        accountNumber: a.accountNumber,
        type: a.type,
        creditor: a.creditor,
        status: a.status,
        balance: Number(a.balance),
        creditLimit: a.creditLimit ? Number(a.creditLimit) : undefined,
        openDate: a.openDate,
        closeDate: a.closeDate
      })),
      publicRecords: publicRecords.map(r => ({
        type: r.type,
        filingDate: r.filingDate,
        amount: r.amount ? Number(r.amount) : undefined,
        status: r.status
      })),
      inquiries: inquiries.map(i => ({
        creditor: i.creditor,
        type: i.type,
        date: i.date,
        purpose: i.purpose
      })),
      employment: employment.map(e => ({
        employer: e.employer,
        position: e.position,
        startDate: e.startDate,
        endDate: e.endDate,
        annualIncome: e.annualIncome ? Number(e.annualIncome) : undefined
      }))
    };
  }

  public async recordInquiry(ssn: string, creditor: string, type: InquiryType, purpose?: string): Promise<void> {
    const inquiry = this.inquiryRepository.create({
      consumerSsn: ssn,
      creditor,
      type,
      date: new Date(),
      purpose
    });
    
    await this.inquiryRepository.save(inquiry);
  }

  private async getConsumerData(ssn: string): Promise<Consumer | null> {
    return await this.consumerRepository.findOne({ where: { ssn } });
  }

  private async getCurrentAccounts(ssn: string): Promise<Account[]> {
    return await this.accountRepository.find({
      where: {
        consumerSsn: ssn,
        status: AccountStatus.OPEN
      },
      order: { openDate: 'DESC' }
    });
  }

  private async getClosedAccounts(ssn: string): Promise<Account[]> {
    return await this.accountRepository.find({
      where: [
        { consumerSsn: ssn, status: AccountStatus.CLOSED },
        { consumerSsn: ssn, status: AccountStatus.PAID_CLOSED },
        { consumerSsn: ssn, status: AccountStatus.CHARGE_OFF }
      ],
      order: { closeDate: 'DESC' }
    });
  }

  private async getPublicRecords(ssn: string): Promise<PublicRecord[]> {
    return await this.publicRecordRepository.find({
      where: { consumerSsn: ssn },
      order: { filingDate: 'DESC' }
    });
  }

  private async getInquiries(ssn: string): Promise<Inquiry[]> {
    return await this.inquiryRepository.find({
      where: { consumerSsn: ssn },
      order: { date: 'DESC' }
    });
  }

  private async getEmploymentHistory(ssn: string): Promise<Employment[]> {
    return await this.employmentRepository.find({
      where: { consumerSsn: ssn },
      order: { startDate: 'DESC' },
      take: 3 // Last 3 employers as per requirement
    });
  }
}