# Regras Locais do Projeto — Portal Institucional Arena Juvenal

Estas regras complementam o workflow global (`dev-workflow-trello`) e prevalecem sobre o fluxo padrão de branches para este repositório.

## 1. Fluxo Simplificado de Branches (`dev → qa → main`)
- Este repositório **não utiliza branch `homolog`**.
- Branches fixas do projeto:
  - `dev` — integração de desenvolvimento local.
  - `qa` — validação funcional, exploratória e de deploy pelo `@Qa`.
  - `main` — produção (deploy na VPS em `/opt/apps/site`).
- Regras operacionais para os agentes (`@tech-lead`, `@dev`, `@Qa`):
  1. Toda demanda nasce em uma branch isolada `<tipo>/<idShort>-<slug>` a partir da `main` atualizada.
  2. Commits seguem Conventional Commits referenciando o card: `<tipo>(<idShort>): <descrição>`.
  3. Ao concluir o desenvolvimento (`@dev`), integrar a branch oficial com `git merge --no-ff` em `dev` e em `qa` antes de mover o card para `Aguardando QA`.
  4. O `@Qa` valida o card na branch `qa`; quando aprovado, registra evidências e veredito no Trello (sem promover para `homolog`, pois esta branch não existe). A promoção final `qa` → `main` (produção) permanece sob decisão humana.

## 2. Mapa Oficial de Domínios do Ecossistema
- **Site Institucional (este projeto):** `https://arenajuvenal.com.br` e `https://www.arenajuvenal.com.br`
- **Cardápio Público (Cardápio Fácil — projeto separado):** `https://cardapio.arenajuvenal.com.br`
- **BotArena (Backend + Painel Admin — projeto separado):** `https://sistema.arenajuvenal.com.br`

## 3. Independência e Integração
- O site institucional é **100% estático** (HTML5, CSS3, JavaScript puro), mobile-first e sem banco de dados próprio.
- Qualquer consumo da API pública do BotArena deve ficar isolado na camada de serviço (`js/services/botarenaApi.js`, a ser criada no card #4) usando `API_BASE_URL` configurável por ambiente.
- CTAs obrigatórios do ecossistema:
  - **Ver Cardápio / Fazer Pedido** → `https://cardapio.arenajuvenal.com.br`
  - **Área Restrita / Acesso Interno** (discreto no menu/rodapé) → `https://sistema.arenajuvenal.com.br`

## 4. Segurança e Auditoria Pré-Commit
- **Nunca versionar:** `.trello-board`, `.env`, `.env.*` (exceto `.env.example`), chaves/tokens, backups, dumps ou **endereços IP reais da VPS**.
- Sempre usar variáveis de ambiente (`.env.example`) e os domínios públicos oficiais na documentação e no código versionado.
- Conferir `git status` e `git diff` antes de cada commit para garantir zero exposição de dados sensíveis.
