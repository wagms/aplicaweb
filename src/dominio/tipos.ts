export type AplicacaoRegistro = {
  id: string
  localId: string
  aplicadaEm: Date
  doseMg: number
}

export type LocalRegistro = {
  id: string
  nome: string
  ordem: number
}


export type PesagemRegistro = {
  medidaEm: Date
  pesoKg: number
}
