import { Entity, PrimaryColumn, Column, CreateDateColumn, UpdateDateColumn } from 'typeorm';
import type { UserRole } from '../types/index.js';

@Entity('users')
export class User {
  @PrimaryColumn({ type: 'varchar', length: 20 })
  public id!: string;

  @Column({ type: 'varchar', length: 100, unique: true })
  public username!: string;

  @Column({ type: 'varchar', length: 255 })
  public passwordHash!: string;

  @Column({ type: 'varchar', length: 50 })
  public role!: UserRole;

  @Column({ type: 'boolean', default: true })
  public isActive!: boolean;

  @CreateDateColumn()
  public createdAt!: Date;

  @UpdateDateColumn()
  public updatedAt!: Date;

  @Column({ type: 'datetime', nullable: true })
  public lastLoginAt?: Date;
}