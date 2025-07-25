import { Entity, PrimaryColumn, Column, OneToMany, CreateDateColumn, UpdateDateColumn } from 'typeorm';

@Entity('consumers')
export class Consumer {
  @PrimaryColumn({ type: 'varchar' })
  public ssn!: string;

  @Column({ type: 'varchar' })
  public firstName!: string;

  @Column({ type: 'varchar' })
  public lastName!: string;

  @Column({ type: 'varchar', nullable: true })
  public middleName?: string;

  @Column({ type: 'date' })
  public dateOfBirth!: Date;

  @Column({ type: 'varchar' })
  public currentAddressStreet!: string;

  @Column({ type: 'varchar' })
  public currentAddressCity!: string;

  @Column({ type: 'varchar' })
  public currentAddressState!: string;

  @Column({ type: 'varchar' })
  public currentAddressZipCode!: string;

  @Column({ type: 'date', nullable: true })
  public currentAddressMoveInDate?: Date;

  @Column({ type: 'varchar', nullable: true })
  public phoneNumber?: string;

  @Column({ type: 'varchar', nullable: true })
  public email?: string;

  @Column({ type: 'int', default: 650 })
  public creditScore!: number;

  @OneToMany('Account', 'consumer')
  public accounts!: any[];

  @OneToMany('PublicRecord', 'consumer')
  public publicRecords!: any[];

  @OneToMany('Inquiry', 'consumer')
  public inquiries!: any[];

  @OneToMany('Employment', 'consumer')
  public employmentHistory!: any[];

  @CreateDateColumn()
  public createdAt!: Date;

  @UpdateDateColumn()
  public updatedAt!: Date;
}