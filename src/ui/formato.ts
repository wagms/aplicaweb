import { FUSO } from '@/dominio/datas'

const DATA = new Intl.DateTimeFormat('pt-BR', {
  timeZone: FUSO,
  day: 'numeric',
  month: 'long',
})

export function formatarData(data: Date): string {
  return DATA.format(data)
}

export function formatarNumero(valor: number, casas = 1): string {
  return new Intl.NumberFormat('pt-BR', { maximumFractionDigits: casas }).format(valor)
}

export function formatarDose(doseMg: number): string {
  return `${formatarNumero(doseMg)} mg`
}

// Duas casas: é o que a balança dá (86,95) e é a precisão em que `resumoPeso` arredonda.
// Com uma casa só, 86,95 aparecia como "87 kg" e o registro parecia ter sido perdido.
export function formatarKg(valor: number): string {
  return `${formatarNumero(valor, 2)} kg`
}

export function formatarContagem(diasRestantes: number): string {
  if (diasRestantes === 0) return 'é hoje'

  if (diasRestantes < 0) {
    const atraso = Math.abs(diasRestantes)
    return `atrasada em ${atraso} ${atraso === 1 ? 'dia' : 'dias'}`
  }

  return diasRestantes === 1 ? 'falta 1 dia' : `faltam ${diasRestantes} dias`
}
