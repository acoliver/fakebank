import { Entity, PrimaryGeneratedColumn, Column, ManyToOne, JoinColumn, CreateDateColumn, UpdateDateColumn } from 'typeorm';

@Entity('employment_history')
export class Employment {
  @PrimaryGeneratedColumn()
  public id!: number;

  @Column({ type: 'varchar' })
  public employer!: string;

  @Column({ type: 'varchar' })
  public position!: string;

  @Column({ type: 'date' })
  public startDate!: Date;

  @Column({ type: 'date', nullable: true })
  public endDate?: Date;

  @Column({ type: 'decimal', precision: 10, scale: 2, nullable: true })
  public annualIncome?: number;

  @Column({ type: 'varchar' })
  public consumerSsn!: string;

  @ManyToOne('Consumer', 'employmentHistory')
  @JoinColumn({ name: 'consumerSsn' })
  public consumer!: any;

  @CreateDateColumn()
  public createdAt!: Date;

  @UpdateDateColumn()
  public updatedAt!: Date;
}