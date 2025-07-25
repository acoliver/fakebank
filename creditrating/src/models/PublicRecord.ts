import { Entity, PrimaryGeneratedColumn, Column, ManyToOne, JoinColumn, CreateDateColumn, UpdateDateColumn } from 'typeorm';
import { PublicRecordType, PublicRecordStatus } from '@types';

@Entity('public_records')
export class PublicRecord {
  @PrimaryGeneratedColumn()
  public id!: number;

  @Column({ type: 'varchar' })
  public type!: PublicRecordType;

  @Column({ type: 'date' })
  public filingDate!: Date;

  @Column({ type: 'date', nullable: true })
  public resolvedDate?: Date;

  @Column({ type: 'decimal', precision: 10, scale: 2, nullable: true })
  public amount?: number;

  @Column({ type: 'varchar', nullable: true })
  public courtName?: string;

  @Column({ type: 'varchar', nullable: true })
  public caseNumber?: string;

  @Column({ type: 'varchar' })
  public status!: PublicRecordStatus;

  @Column({ type: 'varchar' })
  public consumerSsn!: string;

  @ManyToOne('Consumer', 'publicRecords')
  @JoinColumn({ name: 'consumerSsn' })
  public consumer!: any;

  @CreateDateColumn()
  public createdAt!: Date;

  @UpdateDateColumn()
  public updatedAt!: Date;
}