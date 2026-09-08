# AplicaWeb — Design

Data: 2026-09-06

## 1. O que é

Aplicativo web pessoal para acompanhar a aplicação de Mounjaro: registrar cada dose, controlar o rodízio dos locais de aplicação, calcular a próxima dose e o próximo local, e acompanhar a perda de peso rumo a uma meta.

Acessado por URL no computador e instalável na tela inicial do celular (PWA). Dados sincronizados entre aparelhos.

Contas são criadas por um administrador. Não existe cadastro público.

### Fora do escopo desta versão

Notificação push ou por e-mail, exportação de relatório, registro de efeitos colaterais, foto do local, importação por arquivo ou texto colado, suporte a outros medicamentos.

## 2. Decisões

| Decisão | Escolha | Motivo |
|---|---|---|
| Hospedagem | Web na nuvem (Vercel + Neon) | Único formato que sincroniza celular e PC e permite contas de terceiros |
| Peso | Registrado junto com a aplicação, gravado como série própria | Um fluxo só no dia a dia, sem perder histórico para pesagens avulsas |
| Rodízio | Sugere e alerta, nunca bloqueia | A vida real produz exceções; o histórico precisa continuar verdadeiro |
| Medicamento | Mounjaro, doses padrão em botões, valor livre disponível | Evita uma camada de cadastro que ninguém usaria |
| Fuso | Horário de Brasília (`America/Sao_Paulo`), gravado em UTC | "Faltam 3 dias" nunca muda de valor por fuso |
| Privacidade | Admin gerencia contas, não lê dados alheios | Peso é dado sensível; as contas são para as pessoas usarem, não para serem acompanhadas |
| Tema | Claro / Escuro / Sistema, salvo por aparelho | Celular à noite e PC de dia é o uso normal |
| Histórico anterior | Lançamento retroativo manual em sequência | Volume pequeno (~15 registros); evita parser e importação errada |

## 3. Modelo de dados

Postgres via Prisma.

**Usuario** — `id`, `nome`, `email` (único), `senhaHash`, `papel` (`ADMIN` | `USUARIO`), `ativo`, `precisaTrocarSenha`, `criadoEm`

`precisaTrocarSenha` nasce verdadeiro em toda conta criada por administrador, inclusive na do seed. Enquanto for verdadeiro, o usuário entra mas é levado direto para a troca de senha e nenhuma outra tela responde — a senha temporária nunca vira permanente por esquecimento.

**Sessao** — `token`, `usuarioId`, `expiraEm`

**Configuracao** (1:1 com Usuario) — `frequenciaDias` (7 / 14 / 21 / 28 / livre), `descansoMinimoDias` (padrão 28), `pesoInicialKg`, `pesoMetaKg`

**Local** — `id`, `usuarioId`, `nome`, `zona`, `ativo`, `ordem`

`zona` é uma das seis regiões desenhadas no mapa do corpo: `BRACO_ESQ`, `BRACO_DIR`, `ABDOMEN_ESQ`, `ABDOMEN_DIR`, `COXA_ESQ`, `COXA_DIR`. É o que liga o local cadastrado à sua posição no desenho. O `nome` continua livre ("coxa direita, mais acima"), a `zona` só diz onde acende no mapa. Duas zonas iguais são permitidas — o mapa mostra a de menor descanso.

**Aplicacao** — `id`, `usuarioId`, `localId`, `aplicadaEm` (timestamp), `doseMg`, `observacao`

**Pesagem** — `id`, `usuarioId`, `medidaEm`, `pesoKg`, `aplicacaoId` (opcional)

`Pesagem` é separada de `Aplicacao` de propósito: o formulário de aplicação grava as duas de uma vez, mas o histórico de peso é uma série independente, então uma pesagem avulsa entra no gráfico sem criar uma aplicação falsa.

Toda tabela de dados do usuário carrega `usuarioId` e é sempre consultada com esse filtro.

## 4. Regras de negócio

Funções puras, sem banco e sem React, em `src/dominio/`.

### 4.1 Próxima dose (`ciclo.ts`)

```
proximaDose = aplicadaEm(última aplicação) + frequenciaDias
```

Parte da última aplicação **real**, não de um calendário fixo. Adiantar uma dose por causa de viagem desloca todo o ciclo para frente automaticamente. Sem aplicações registradas, não há próxima dose — a tela inicial convida a registrar a primeira.

### 4.2 Próximo local (`rodizio.ts`)

O cálculo recebe uma **data de referência**: a data prevista da próxima dose ao sugerir o próximo local, ou a data que está sendo registrada no formulário de aplicação. Nunca "hoje" implicitamente — um local que hoje tem 25 dias de descanso estará liberado na data da próxima dose daqui a 3 dias, e precisa aparecer como liberado.

Para cada local ativo:

```
diasDescanso = dataReferencia - aplicadaEm(última aplicação naquele local)
elegivel = diasDescanso >= descansoMinimoDias   // padrão 28
```

Escolha: entre os elegíveis, o de maior `diasDescanso`. Local nunca usado tem prioridade máxima. Empate resolve por `ordem`.

Se nenhum local estiver elegível, sugere o de maior `diasDescanso` mesmo assim e marca o resultado como **em alerta**. O app nunca impede o registro; escolher um local não elegível mostra o aviso em âmbar e salva normalmente.

Com 5 locais e dose semanal, cada local volta a cada 35 dias — folga de 7 dias sobre o mínimo.

### 4.3 Peso (`peso.ts`)

```
perdaTotal    = pesoInicial - pesoAtual
perdaSemana   = peso da pesagem mais próxima de 7 dias atrás - pesoAtual
progressoMeta = (pesoInicial - pesoAtual) / (pesoInicial - pesoMeta), limitado a 0–100%
```

Nos três casos, valor positivo significa peso perdido e negativo significa peso ganho — o mesmo sinal em toda a interface.

`pesoAtual` é a pesagem mais recente. Com menos de duas pesagens, `perdaSemana` não é exibida em vez de mostrar zero. Meta ultrapassada mostra 100% e a diferença excedente em texto.

## 5. Telas

### Início
Trilho do ciclo (última dose → hoje → próxima dose) com os dias restantes. Mapa do corpo com os cinco locais preenchidos conforme o descanso. Próximo local sugerido com o tempo parado. Botão **Registrar aplicação**. Última dose em uma linha, com atalho para editar.

### Registrar aplicação
Data e hora preenchidas com o momento atual, editáveis. Dose em botões (2,5 / 5 / 7,5 / 10 / 12,5 / 15 mg) mais campo livre, pré-marcada na dose anterior. Local com o sugerido pré-selecionado e o descanso de cada opção visível; local não elegível mostra aviso em âmbar e permite salvar. Peso do dia e observação, opcionais.

### Histórico
Aplicações em ordem inversa, editáveis e removíveis. Alterações recalculam próxima dose e rodízio.

Botão **Lançar histórico** para preencher aplicações passadas em sequência: o formulário permanece aberto após salvar e já propõe a data anterior (a última lançada menos a frequência), com dose e local mantidos da entrada anterior. Cada lançamento vira confirmar ou corrigir três campos. Um contador mostra quantas foram lançadas na sessão, e o mapa de rodízio ao lado se atualiza conforme o passado é preenchido.

Aplicações retroativas são aplicações comuns — alimentam o rodízio, o trilho do ciclo e o gráfico de peso sem tratamento especial. Lançar uma dose mais antiga que a última registrada não altera a próxima dose, que continua saindo da aplicação mais recente.

### Progresso
Gráfico de peso ao longo do tempo com a linha da meta. Perda na semana, perda total, percentual da meta. Mapa de rodízio com o descanso de cada local.

### Ajustes
Frequência, peso inicial, meta, cadastro e edição de locais, tema, troca de senha.

### Trocar senha obrigatória
Tela única exibida logo após o login enquanto `precisaTrocarSenha` for verdadeiro. Pede a nova senha duas vezes, mínimo de 8 caracteres, e recusa repetir a senha temporária. Enquanto não for concluída, qualquer outra rota redireciona para cá.

### Admin (apenas papel `ADMIN`)
Lista de usuários. Criar conta (nome, e-mail, senha temporária, papel). Promover, rebaixar, desativar, resetar senha. Toda conta criada e toda senha resetada marcam `precisaTrocarSenha`. Não dá acesso a aplicações ou pesagens de outros usuários.

### Navegação
Celular: barra fixa inferior (Início / Registrar / Histórico / Progresso / Ajustes). Computador: barra lateral com a mesma estrutura; Início e Progresso lado a lado. Um layout adaptado, não dois apps.

Histórico entrou na barra depois: sem ele a tela não tem como ser alcançada, porque nenhuma outra linka para ela.

## 6. Identidade visual

**Cor.** Base algodão frio `#EEF0EC`, tinta petróleo `#14262B`, acento verde-petróleo `#0E6B62`. Dois tons carregam significado: `#E4CFC2` (tom de pele, mapa corporal) e âmbar `#A2571A`, usado exclusivamente para "local ainda não descansou o mínimo". O âmbar era `#B5651D`; sobre o fundo claro isso dava 3,78:1, abaixo dos 4,5:1 que o WCAG AA exige, e o tom é usado como texto. `#A2571A` dá 4,68:1 e mantém a cor.

No escuro: fundo `#101E22`, texto algodão, acento `#4FB3A3`, âmbar `#E39A4E`, tom de pele dessaturado. As cores mudam de valor para manter contraste, nunca de significado.

**Tipografia.** Bricolage Grotesque em números e títulos; Archivo em texto e formulários. Sem rótulos em caixa alta espaçada.

**Layout.** O herói é o trilho do ciclo — uma linha da última à próxima dose com o marcador de hoje na posição real. O elemento assinatura é o mapa do corpo com os locais preenchidos por tempo de descanso. Conteúdo alinhado à esquerda; trilho e mapa centrados por serem figuras.

**Movimento.** Um único momento no app inteiro: ao salvar uma aplicação, o local escolhido esvazia no mapa e o trilho reinicia. Sem animação de entrada em cartões nem transição em cada hover.

**Piso de qualidade.** Responsivo até o celular, foco de teclado visível, `prefers-reduced-motion` respeitado, contraste acessível nos dois temas.

## 7. Arquitetura

Next.js (App Router, TypeScript) · Prisma · Postgres (Neon) · Vercel. CSS próprio com variáveis, sem framework de UI.

```
src/
  dominio/     ciclo.ts, rodizio.ts, peso.ts   — funções puras, sem banco
  dados/       consultas Prisma
  auth/        senha (Argon2), sessão em cookie httpOnly, verificação de papel
  app/         rotas e telas
  ui/          trilho, mapa corporal, gráfico, componentes de formulário
```

### Segurança
Toda consulta filtra pelo usuário da sessão. Nenhuma rota aceita id de usuário vindo do cliente. Rotas de admin verificam o papel no servidor, não apenas escondem o botão. Não existe rota pública de cadastro.

O primeiro admin nasce de um script de seed que lê `ADMIN_EMAIL` e `ADMIN_SENHA` de `.env.local`, arquivo listado no `.gitignore`. Nenhuma credencial aparece em arquivo versionado. A senha inicial é temporária: o seed marca `precisaTrocarSenha`, então o primeiro login já exige a definitiva. No banco fica apenas o hash Argon2.

### Erros
Validação com Zod na borda. Mensagens em português dizendo o que fazer, não o que falhou. Tela vazia convida à ação.

## 8. Testes

Vitest, escritos antes do código.

**Ciclo:** dose adiantada desloca a próxima; frequências de 7, 14 e valor livre; sem aplicações não há próxima dose; lançar uma aplicação retroativa não muda a próxima dose.

**Rodízio:** com 5 locais e dose semanal cada local volta a cada 35 dias; local no 27º dia é marcado em alerta e ainda assim pode ser salvo; nenhum local elegível ainda produz sugestão; local nunca usado tem prioridade; a elegibilidade é calculada na data de referência, não em "hoje".

**Peso:** perda na semana com pesagens irregulares; menos de duas pesagens omite o valor; meta atingida e ultrapassada não estouram 100%.

**Permissão:** usuário comum recebe 403 em rota de admin; um usuário não enxerga aplicação nem pesagem de outro; rota de cadastro público não existe.
