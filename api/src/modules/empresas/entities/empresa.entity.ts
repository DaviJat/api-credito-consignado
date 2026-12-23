import {
  Entity,
  PrimaryGeneratedColumn,
  Column,
  CreateDateColumn,
  // UpdateDateColumn,
} from 'typeorm';
import { Exclude } from 'class-transformer';

@Entity('empresas')
export class Empresa {
  @PrimaryGeneratedColumn('uuid')
  id!: string;

  @Column({ type: 'varchar', length: 14, unique: true })
  cnpj!: string;

  @Column({ name: 'razao_social', type: 'varchar' })
  razaoSocial!: string;

  @Column({ name: 'nome_representante', type: 'varchar' })
  nomeRepresentante!: string;

  @Column({
    name: 'cpf_representante',
    type: 'varchar',
    length: 11,
    unique: true,
  })
  cpfRepresentante!: string;

  @Column({ type: 'varchar', unique: true })
  email!: string;

  @Exclude()
  @Column({ type: 'varchar' })
  senha!: string;

  @CreateDateColumn({ name: 'created_at' })
  createdAt!: Date;

  // @UpdateDateColumn({ name: 'atualizado_em' })
  // updatedAt!: Date;
}
