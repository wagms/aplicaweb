import { addDays, differenceInCalendarDays } from 'date-fns'
import { toZonedTime } from 'date-fns-tz'

export const FUSO = 'America/Sao_Paulo'

/** Dias-calendário entre dois instantes, contados no horário de Brasília. */
export function diasEntre(inicio: Date, fim: Date): number {
  return differenceInCalendarDays(toZonedTime(fim, FUSO), toZonedTime(inicio, FUSO))
}

export function somarDias(data: Date, dias: number): Date {
  return addDays(data, dias)
}
