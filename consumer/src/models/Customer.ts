import { Entity, PrimaryColumn, Column, CreateDateColumn, UpdateDateColumn, DeleteDateColumn } from 'typeorm';
import type { Customer as ICustomer } from '../types';

@Entity('customers')
export class Customer implements ICustomer {
  @PrimaryColumn({ type: 'varchar', length: 13 })
  public id!: string;

  @Column({ type: 'varchar', length: 100 })
  public firstName!: string;

  @Column({ type: 'varchar', length: 100 })
  public lastName!: string;

  @Column({ type: 'varchar', length: 255, unique: true })
  public email!: string;

  @Column({ type: 'varchar', length: 20 })
  public phone!: string;

  @Column({ type: 'varchar', length: 255 })
  public address!: string;

  @Column({ type: 'varchar', length: 100 })
  public city!: string;

  @Column({ type: 'varchar', length: 2 })
  public state!: string;

  @Column({ type: 'varchar', length: 10 })
  public zip!: string;

  @Column({ type: 'varchar', length: 255 })
  public ssn!: string;

  @Column({ type: 'varchar', length: 64, nullable: true })
  public ssnHash!: string | null;

  @CreateDateColumn()
  public createdAt!: Date;

  @UpdateDateColumn()
  public updatedAt!: Date;

  @DeleteDateColumn()
  public deletedAt!: Date | null;
}