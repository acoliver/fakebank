import {
  Entity,
  PrimaryGeneratedColumn,
  Column,
  CreateDateColumn,
  UpdateDateColumn,
  Index,
  OneToMany,
} from 'typeorm';
import { AccountType, AccountStatus, AccountMetadata } from '@app-types/account.types';
import { AccountSnapshot } from './AccountSnapshot';

@Entity('accounts')
@Index(['consumerId'])
@Index(['accountNumber'], { unique: true })
@Index(['accountType'])
@Index(['status'])
export class Account {
  @PrimaryGeneratedColumn('uuid')
  id!: string;

  @Column({ type: 'varchar', length: 50 })
  consumerId!: string;

  @Column({ type: 'varchar', length: 30, unique: true })
  accountNumber!: string;

  @Column({ type: 'varchar', length: 20 })
  accountType!: AccountType;

  @Column({ type: 'varchar', length: 20, default: 'active' })
  status!: AccountStatus;

  @Column({ type: 'datetime' })
  openedDate!: Date;

  @Column({ type: 'datetime', nullable: true })
  closedDate?: Date;

  @Column({ type: 'json' })
  metadata!: AccountMetadata;

  @CreateDateColumn()
  createdAt!: Date;

  @UpdateDateColumn()
  updatedAt!: Date;

  @OneToMany(() => AccountSnapshot, (snapshot) => snapshot.account)
  snapshots!: AccountSnapshot[];
}