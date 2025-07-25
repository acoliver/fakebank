import { Entity, PrimaryGeneratedColumn, Column, ManyToOne, JoinColumn, CreateDateColumn, UpdateDateColumn } from 'typeorm';
import { InquiryType } from '@types';

@Entity('inquiries')
export class Inquiry {
  @PrimaryGeneratedColumn()
  public id!: number;

  @Column({ type: 'varchar' })
  public creditor!: string;

  @Column({ type: 'varchar' })
  public type!: InquiryType;

  @Column({ type: 'date' })
  public date!: Date;

  @Column({ type: 'varchar', nullable: true })
  public purpose?: string;

  @Column({ type: 'varchar' })
  public consumerSsn!: string;

  @ManyToOne('Consumer', 'inquiries')
  @JoinColumn({ name: 'consumerSsn' })
  public consumer!: any;

  @CreateDateColumn()
  public createdAt!: Date;

  @UpdateDateColumn()
  public updatedAt!: Date;
}