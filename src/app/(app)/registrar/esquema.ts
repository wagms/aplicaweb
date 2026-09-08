import { z } from 'zod'

export const esquemaAplicacao = z.object({
  aplicadaEm: z.string().min(1, 'Informe a data e a hora.'),
  doseMg: z.coerce.number().positive('Informe uma dose maior que zero.'),
  localId: z.string().min(1, 'Escolha um local de aplicação.'),
  observacao: z.string().trim().max(280, 'A observação ficou longa demais.'),
  pesoKg: z
    .union([z.literal(''), z.coerce.number().positive('O peso precisa ser maior que zero.')])
    .transform((valor) => (valor === '' ? null : valor)),
})
