import { Entity, PrimaryColumn, Column, CreateDateColumn, UpdateDateColumn, Index } from 'typeorm';
import type { ProductType, RiskLevel } from '../domain-types/index.js';

interface RiskFactors {
  creditScore: number;
  creditScoreWeight: number;
  bankRelationshipScore: number;
  bankRelationshipWeight: number;
  overrides: string[];
}

@Entity('risk_assessment')
@Index(['consumerId', 'assessmentDate'])
@Index(['consumerId', 'productType'])
@Index(['expiryDate'])
export class RiskAssessment {
  @PrimaryColumn({ type: 'varchar', length: 20 })
  public id!: string;

  @Column({ type: 'varchar', length: 36 })
  @Index()
  public consumerId!: string;

  @Column({ type: 'varchar', length: 20 })
  public productType!: ProductType;

  @Column({ type: 'int' })
  public riskScore!: number;

  @Column({ type: 'varchar', length: 20 })
  public riskLevel!: RiskLevel;

  @Column({ type: 'simple-json' })
  public factors!: RiskFactors;

  @Column({ type: 'datetime' })
  public assessmentDate!: Date;

  @Column({ type: 'datetime' })
  public expiryDate!: Date;

  @Column({ type: 'varchar', length: 100 })
  public createdBy!: string;

  @CreateDateColumn()
  public createdAt!: Date;

  @UpdateDateColumn()
  public updatedAt!: Date;
}