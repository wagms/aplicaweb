'use client'

import { useActionState, useState } from 'react'
import type { EstadoLocal } from '@/dominio/rodizio'
import { MapaCorpo } from './MapaCorpo'
import { formatarNumero } from './formato'

export const DOSES_PADRAO = [2.5, 5, 7.5, 10, 12.5, 15]

export type EstadoFormulario = { erro?: string }

export type ValoresIniciais = {
  aplicadaEm: string
  doseMg: number | null
  localId: string | null
  observacao: string
  pesoKg: number | null
}

type Props = {
  estados: EstadoLocal[]
  descansoMinimoDias: number
  iniciais: ValoresIniciais
  acao: (estado: EstadoFormulario, dados: FormData) => Promise<EstadoFormulario>
  rotuloEnvio: string
  camposOcultos?: Record<string, string>
}

export function FormularioAplicacao({
  estados,
  descansoMinimoDias,
  iniciais,
  acao,
  rotuloEnvio,
  camposOcultos = {},
}: Props) {
  const [estado, enviar, enviando] = useActionState(acao, {} as EstadoFormulario)
  const [localId, setLocalId] = useState(iniciais.localId ?? '')
  const [doseMg, setDoseMg] = useState<number | string>(iniciais.doseMg ?? '')

  const escolhido = estados.find((e) => e.local.id === localId)
  const emAlerta = escolhido !== undefined && !escolhido.elegivel

  return (
    <form action={enviar} className="formulario formulario--aplicacao">
      {Object.entries(camposOcultos).map(([nome, valor]) => (
        <input key={nome} type="hidden" name={nome} value={valor} />
      ))}

      <label htmlFor="aplicadaEm">Data e hora</label>
      <input
        id="aplicadaEm"
        name="aplicadaEm"
        type="datetime-local"
        defaultValue={iniciais.aplicadaEm}
        required
      />

      <fieldset className="doses">
        <legend>Dose</legend>
        {DOSES_PADRAO.map((dose) => (
          <label key={dose}>
            <input
              type="radio"
              name="doseAtalho"
              value={dose}
              checked={Number(doseMg) === dose}
              onChange={() => setDoseMg(dose)}
            />
            <span>{formatarNumero(dose)} mg</span>
          </label>
        ))}
      </fieldset>

      <label htmlFor="doseMg">Dose em mg</label>
      <input
        id="doseMg"
        name="doseMg"
        type="number"
        step="0.5"
        min="0.5"
        value={doseMg}
        onChange={(evento) => setDoseMg(evento.target.value)}
        required
      />

      <fieldset className="locais">
        <legend>Local</legend>
        <MapaCorpo
          estados={estados}
          descansoMinimoDias={descansoMinimoDias}
          selecionadoId={localId}
          onSelecionar={setLocalId}
        />
        <input type="hidden" name="localId" value={localId} />

        <ul className="locais__lista">
          {estados.map((item) => (
            <li key={item.local.id}>
              <label>
                <input
                  type="radio"
                  name="localEscolha"
                  value={item.local.id}
                  checked={localId === item.local.id}
                  onChange={() => setLocalId(item.local.id)}
                />
                {item.local.nome}
                <span className="locais__descanso" data-elegivel={item.elegivel}>
                  {item.diasDescanso === null
                    ? 'nunca usado'
                    : `${item.diasDescanso} dias de descanso`}
                </span>
              </label>
            </li>
          ))}
        </ul>
      </fieldset>

      {emAlerta && escolhido && (
        <p className="aviso" role="status">
          {escolhido.local.nome} ainda não completou {descansoMinimoDias} dias de descanso.
          Você pode registrar mesmo assim.
        </p>
      )}

      <label htmlFor="pesoKg">Peso de hoje em kg (opcional)</label>
      <input
        id="pesoKg"
        name="pesoKg"
        type="number"
        step="0.1"
        min="20"
        defaultValue={iniciais.pesoKg ?? ''}
      />

      <label htmlFor="observacao">Observação (opcional)</label>
      <textarea id="observacao" name="observacao" rows={2} defaultValue={iniciais.observacao} />

      {estado.erro && (
        <p role="alert" className="erro">
          {estado.erro}
        </p>
      )}

      <button type="submit" disabled={enviando || localId === ''}>
        {enviando ? 'Salvando…' : rotuloEnvio}
      </button>
    </form>
  )
}
