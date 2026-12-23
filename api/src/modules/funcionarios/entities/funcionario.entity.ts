import {
  Entity,
  PrimaryGeneratedColumn,
  Column,
  ManyToOne,
  JoinColumn,
  CreateDateColumn,
  // UpdateDateColumn,
} from 'typeorm';
import { Exclude } from 'class-transformer';
import { Empresa } from '../../empresas/entities/empresa.entity';

@Entity('funcionarios')
export class Funcionario {
  @PrimaryGeneratedColumn('uuid')
  id!: string;

  @Column({ name: 'nome_completo', type: 'varchar' })
  nomeCompleto!: string;

  @Column({ type: 'varchar', length: 11, unique: true })
  cpf!: string;

  @Column({ type: 'varchar', unique: true })
  email!: string;

  @Exclude()
  @Column({ type: 'varchar' })
  senha!: string;

  @Column({ type: 'decimal', precision: 10, scale: 2 })
  salario!: number;

  @Column({ name: 'empresa_id' })
  empresaId!: string;

  @Exclude()
  @Column({
    name: 'autorizacao_consulta_fim',
    type: 'timestamp',
    nullable: true,
  })
  autorizacaoConsultaFim!: Date | null;

  // vários funcionários podem pertencer a uma empresa
  @ManyToOne(() => Empresa)
  @JoinColumn({ name: 'empresa_id' })
  empresa!: Empresa;

  @CreateDateColumn({ name: 'created_at' })
  createdAt!: Date;

  // @UpdateDateColumn({ name: 'atualizado_em' })
  // updatedAt!: Date;
}
