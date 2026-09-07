import { FUSO } from '@/dominio/datas'

const DATA = new Intl.DateTimeFormat('pt-BR', {
  timeZone: FUSO,
  day: 'numeric',
  month: 'long',
})

const DATA_COMPLETA = new Intl.DateTimeFormat('pt-BR', {
  timeZone: FUSO,
  weekday: 'long',
  day: 'numeric',
  month: 'long',
  year: 'numeric',
})

export function formatarData(data: Date): string {
  return DATA.format(data)
}

export function formatarDataCompleta(data: Date): string {
  return DATA_COMPLETA.format(data)
}

export function formatarNumero(valor: number, casas = 1): string {
  return new Intl.NumberFormat('pt-BR', { maximumFractionDigits: casas }).format(valor)
}

export function formatarDose(doseMg: number): string {
  return `${formatarNumero(doseMg)} mg`
}

export function formatarKg(valor: number): string {
  return `${formatarNumero(valor)} kg`
}

export function formatarContagem(diasRestantes: number): string {
  if (diasRestantes === 0) return 'é hoje'

  if (diasRestantes < 0) {
    const atraso = Math.abs(diasRestantes)
    return `atrasada em ${atraso} ${atraso === 1 ? 'dia' : 'dias'}`
  }

  return diasRestantes === 1 ? 'falta 1 dia' : `faltam ${diasRestantes} dias`
}
