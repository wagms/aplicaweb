import { diasEntre, somarDias } from './datas'

/**
 * Os sete dias que a régua da tela inicial mostra.
 *
 * A janela termina na próxima dose, para que o destino esteja sempre visível
 * na ponta direita. Quando a dose está atrasada — ou quando ainda não existe
 * uma — a janela termina em hoje, senão o dia de hoje cairia fora dela e a
 * régua deixaria de dizer onde a pessoa está.
 */
export function janelaSemana(hoje: Date, proximaEm: Date | null): Date[] {
  const fim = proximaEm !== null && diasEntre(hoje, proximaEm) > 0 ? proximaEm : hoje

  return Array.from({ length: 7 }, (_, i) => somarDias(fim, i - 6))
}
