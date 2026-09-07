export type AplicacaoRegistro = {
  id: string
  localId: string
  aplicadaEm: Date
  doseMg: number
}

export type LocalRegistro = {
  id: string
  nome: string
  zona: Zona
  ordem: number
}

export type Zona =
  | 'BRACO_ESQ'
  | 'BRACO_DIR'
  | 'ABDOMEN_ESQ'
  | 'ABDOMEN_DIR'
  | 'COXA_ESQ'
  | 'COXA_DIR'

export type PesagemRegistro = {
  medidaEm: Date
  pesoKg: number
}
