import { Entity, PrimaryGeneratedColumn, Column, ManyToOne, JoinColumn, CreateDateColumn, UpdateDateColumn } from 'typeorm';
import { AccountType, AccountStatus } from '@types';

@Entity('accounts')
export class Account {
  @PrimaryGeneratedColumn()
  public id!: number;

  @Column({ type: 'varchar' })
  public accountNumber!: string;

  @Column({ type: 'varchar' })
  public type!: AccountType;

  @Column({ type: 'varchar' })
  public creditor!: string;

  @Column({ type: 'varchar' })
  public status!: AccountStatus;

  @Column({ type: 'decimal', precision: 10, scale: 2 })
  public balance!: number;

  @Column({ type: 'decimal', precision: 10, scale: 2, nullable: true })
  public creditLimit?: number;

  @Column({ type: 'decimal', precision: 10, scale: 2, nullable: true })
  public monthlyPayment?: number;

  @Column({ type: 'date' })
  public openDate!: Date;

  @Column({ type: 'date', nullable: true })
  public closeDate?: Date;

  @Column({ type: 'json', nullable: true })
  public paymentHistory?: string;

  @Column({ type: 'varchar' })
  public consumerSsn!: string;

  @ManyToOne('Consumer', 'accounts')
  @JoinColumn({ name: 'consumerSsn' })
  public consumer!: any;

  @CreateDateColumn()
  public createdAt!: Date;

  @UpdateDateColumn()
  public updatedAt!: Date;
}