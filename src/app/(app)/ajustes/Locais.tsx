import type { LocalComEstado } from '@/dados/locais'
import type { Zona } from '@/dominio/tipos'
import { adicionarLocal, salvarLocal } from './acoes'
import { ApagarLocal } from './ApagarLocal'

const ROTULO_ZONA: Record<Zona, string> = {
  BRACO_ESQ: 'Braço esquerdo',
  BRACO_DIR: 'Braço direito',
  ABDOMEN_ESQ: 'Abdômen esquerdo',
  ABDOMEN_DIR: 'Abdômen direito',
  COXA_ESQ: 'Coxa esquerda',
  COXA_DIR: 'Coxa direita',
}

function CampoZona({ valor }: { valor?: Zona }) {
  return (
    <select name="zona" defaultValue={valor} aria-label="Região no corpo" required>
      {Object.entries(ROTULO_ZONA).map(([zona, rotulo]) => (
        <option key={zona} value={zona}>
          {rotulo}
        </option>
      ))}
    </select>
  )
}

export function Locais({ locais }: { locais: LocalComEstado[] }) {
  return (
    <section>
      <h2 className="secao">Locais de aplicação</h2>
      <p className="ajuda">
        A região escolhida diz onde o local acende no mapa do corpo. O nome pode ser mais
        específico que ela.
      </p>

      <ul className="locais-ajustes">
        {locais.map((local) => (
          <li key={local.id}>
            <form action={salvarLocal}>
              <input type="hidden" name="id" value={local.id} />
              <input
                name="nome"
                defaultValue={local.nome}
                aria-label={`Nome de ${local.nome}`}
                minLength={2}
                required
              />
              <CampoZona valor={local.zona} />
              <div className="locais-ajustes__acoes">
                <label className="ativo">
                  <input type="checkbox" name="ativo" defaultChecked={local.ativo} />
                  Em uso
                </label>
                <button type="submit" className="botao-discreto">
                  Salvar
                </button>
              </div>
            </form>

            {/* Fora do form acima: HTML não permite formulário dentro de formulário. */}
            <ApagarLocal id={local.id} nome={local.nome} />
          </li>
        ))}
      </ul>

      <form action={adicionarLocal} className="locais-ajustes__novo">
        <input
          name="nome"
          placeholder="Nome do novo local"
          aria-label="Nome do novo local"
          minLength={2}
          required
        />
        <CampoZona />
        <button type="submit">Adicionar local</button>
      </form>
    </section>
  )
}
