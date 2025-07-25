import {
  Entity,
  PrimaryGeneratedColumn,
  Column,
  CreateDateColumn,
  ManyToOne,
  JoinColumn,
  Index,
} from 'typeorm';
import { AccountStatus } from '@app-types/account.types';
import { Account } from './Account';

@Entity('account_snapshots')
@Index(['accountId', 'statementDate'])
@Index(['statementDate'])
export class AccountSnapshot {
  @PrimaryGeneratedColumn('uuid')
  id!: string;

  @Column({ type: 'varchar', length: 36 })
  accountId!: string;

  @Column({ type: 'date' })
  statementDate!: Date;

  @Column({ type: 'decimal', precision: 15, scale: 2 })
  statementBalance!: number;

  @Column({ type: 'decimal', precision: 15, scale: 2, nullable: true })
  paymentAmount?: number;

  @Column({ type: 'decimal', precision: 15, scale: 2, nullable: true })
  interestCharged?: number;

  @Column({ type: 'decimal', precision: 15, scale: 2, nullable: true })
  feesCharged?: number;

  @Column({ type: 'varchar', length: 20 })
  accountStatus!: AccountStatus;

  @CreateDateColumn()
  createdAt!: Date;

  @ManyToOne(() => Account, (account) => account.snapshots)
  @JoinColumn({ name: 'accountId' })
  account!: Account;
}