import type { LocalComEstado } from '@/dados/locais'
import { adicionarLocal, salvarLocal } from './acoes'
import { ApagarLocal } from './ApagarLocal'

export function Locais({ locais }: { locais: LocalComEstado[] }) {
  return (
    <section>
      <h2 className="secao">Locais de aplicação</h2>
      <p className="ajuda">
        Dê o nome que você usa de verdade — &ldquo;coxa direita, mais acima&rdquo; vale mais que
        uma categoria. Desmarcar &ldquo;Em uso&rdquo; tira o local do rodízio sem apagar o
        histórico.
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
        <button type="submit">Adicionar local</button>
      </form>
    </section>
  )
}
