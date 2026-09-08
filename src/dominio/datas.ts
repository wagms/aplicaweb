import { addDays, differenceInCalendarDays, format } from 'date-fns'
import { fromZonedTime, toZonedTime } from 'date-fns-tz'

export const FUSO = 'America/Sao_Paulo'

/** Dias-calendário entre dois instantes, contados no horário de Brasília. */
export function diasEntre(inicio: Date, fim: Date): number {
  return differenceInCalendarDays(toZonedTime(fim, FUSO), toZonedTime(inicio, FUSO))
}

export function somarDias(data: Date, dias: number): Date {
  return addDays(data, dias)
}

/** Texto de um campo datetime-local, lido como horário de Brasília. */
export function deTextoLocal(texto: string): Date {
  return fromZonedTime(texto, FUSO)
}

/** Instante convertido no texto que um campo datetime-local espera. */
export function paraTextoLocal(data: Date): string {
  return format(toZonedTime(data, FUSO), "yyyy-MM-dd'T'HH:mm")
}
