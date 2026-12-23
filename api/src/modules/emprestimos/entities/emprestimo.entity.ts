import {
  Entity,
  PrimaryGeneratedColumn,
  Column,
  CreateDateColumn,
  ManyToOne,
  JoinColumn,
  OneToMany,
} from 'typeorm';
import { Funcionario } from '../../funcionarios/entities/funcionario.entity';
import { Parcela } from './parcela.entity';

export enum StatusEmprestimo {
  APROVADO = 'aprovado',
  REJEITADO = 'rejeitado',
  ERRO_PROCESSAMENTO = 'erro_processamento',
}

@Entity('emprestimos')
export class Emprestimo {
  @PrimaryGeneratedColumn('uuid')
  id!: string;

  @Column({ name: 'funcionario_id' })
  funcionarioId!: string;

  // um funcionário pode ter vários empréstimos
  @ManyToOne(() => Funcionario)
  @JoinColumn({ name: 'funcionario_id' })
  funcionario!: Funcionario;

  @Column({
    name: 'valor_solicitado',
    type: 'decimal',
    precision: 10,
    scale: 2,
  })
  valorSolicitado!: number;

  @Column({ name: 'numero_parcelas', type: 'int' })
  numeroParcelas!: number;

  @Column({ name: 'valor_parcela', type: 'decimal', precision: 10, scale: 2 })
  valorParcela!: number;

  @Column({ type: 'enum', enum: StatusEmprestimo })
  status!: StatusEmprestimo;

  @Column({ name: 'motivo_rejeicao', type: 'varchar', nullable: true })
  motivoRejeicao!: string | null;

  // um empréstimo pode ter várias parcelas
  // ao criar um empréstimo, as parcelas relacionadas também serão criadas automaticamente
  @OneToMany(() => Parcela, (parcela) => parcela.emprestimo, { cascade: true })
  parcelas!: Parcela[];

  @CreateDateColumn({ name: 'criado_em' })
  createdAt!: Date;
}
