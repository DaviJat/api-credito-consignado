import {
  Entity,
  PrimaryGeneratedColumn,
  Column,
  ManyToOne,
  JoinColumn,
} from 'typeorm';
import { Emprestimo } from './emprestimo.entity';
import { Exclude } from 'class-transformer';

@Entity('parcelas')
export class Parcela {
  @Exclude() // para não expor o ID da parcela na resposta da simulação
  @PrimaryGeneratedColumn('uuid')
  id!: string;

  @Exclude()
  @Column({ name: 'emprestimo_id' })
  emprestimoId!: string;

  // uma parcela pertence a um empréstimo
  @ManyToOne(() => Emprestimo, (emprestimo) => emprestimo.parcelas, {
    onDelete: 'CASCADE', // ao excluir um empréstimo, as parcelas relacionadas também serão excluídas automaticamente
  })
  @JoinColumn({ name: 'emprestimo_id' })
  emprestimo!: Emprestimo;

  @Column({ type: 'int' })
  numero!: number;

  @Column({ type: 'decimal', precision: 10, scale: 2 })
  valor!: number;

  @Column({ name: 'data_vencimento', type: 'date' })
  dataVencimento!: string;
}
