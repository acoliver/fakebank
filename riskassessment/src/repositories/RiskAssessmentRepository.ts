import { Repository } from 'typeorm';
import { AppDataSource } from '../database/index.js';
import { RiskAssessment } from '../models/RiskAssessment.js';
import type { ProductType } from '../domain-types/index.js';

export class RiskAssessmentRepository {
  private repository: Repository<RiskAssessment>;

  constructor() {
    this.repository = AppDataSource.getRepository(RiskAssessment);
  }

  public async create(assessment: Partial<RiskAssessment>): Promise<RiskAssessment> {
    const entity = this.repository.create(assessment);
    return this.repository.save(entity);
  }

  public async findById(id: string): Promise<RiskAssessment | null> {
    return this.repository.findOne({ where: { id } });
  }

  public async findByConsumerId(consumerId: string): Promise<RiskAssessment[]> {
    return this.repository.find({
      where: { consumerId },
      order: { assessmentDate: 'DESC' }
    });
  }

  public async findLatestByConsumerAndProduct(
    consumerId: string,
    productType: ProductType
  ): Promise<RiskAssessment | null> {
    return this.repository.findOne({
      where: { consumerId, productType },
      order: { assessmentDate: 'DESC' }
    });
  }

  public async deleteExpired(): Promise<number> {
    const result = await this.repository
      .createQueryBuilder()
      .delete()
      .where('expiry_date < :now', { now: new Date() })
      .execute();
    
    return result.affected ?? 0;
  }

  public async findByConsumerIdPaginated(
    consumerId: string,
    page: number,
    limit: number
  ): Promise<{ assessments: RiskAssessment[]; total: number }> {
    const [assessments, total] = await this.repository.findAndCount({
      where: { consumerId },
      order: { assessmentDate: 'DESC' },
      skip: (page - 1) * limit,
      take: limit
    });

    return { assessments, total };
  }
}