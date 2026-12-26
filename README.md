# Portal Institucional — Arena Juvenal

Site institucional da **Arena Juvenal**, desenvolvido em **HTML5, CSS3 e JavaScript puro**, leve, responsivo (*mobile-first*) e independente de banco de dados próprio.

## Ecossistema e Domínios
Todos os sistemas da Arena Juvenal rodam de forma isolada na mesma VPS (Ubuntu 24.04 + Docker + Caddy com HTTPS automático):

| Projeto | Domínio | Pasta na VPS | Papel |
| :--- | :--- | :--- | :--- |
| **Site Institucional** *(este repo)* | `https://arenajuvenal.com.br` / `https://www.arenajuvenal.com.br` | `/opt/apps/site` | Portal público (Home, Agendamentos, Eventos, Cardápio, Parceiros/Anúncios e Chat) |
| **Cardápio Fácil** | `https://cardapio.arenajuvenal.com.br` | `/opt/apps/cardapiofacil` | Cardápio público e pedidos |
| **BotArena** | `https://sistema.arenajuvenal.com.br` | `/opt/apps/botarena` | Backend, gestão de cardápio e automação WhatsApp |

Consulte [docs/arquitetura.md](docs/arquitetura.md) para detalhes do contrato de integração com o BotArena e o roadmap do portal.

---

## Fluxo de Branches (Git)
Este repositório adota o fluxo simplificado **`dev` → `qa` → `main`** (sem branch `homolog`):

1. **`main`**: código de produção (deploy na VPS).
2. **`<tipo>/<idShort>-<slug>`**: branch isolada criada a partir da `main` para cada card do Trello.
3. **`dev`**: integração de desenvolvimento local (`git merge --no-ff`).
4. **`qa`**: ambiente de validação do QA (`git merge --no-ff`).
5. **`main`**: promoção final após aprovação em QA.

Padrão de commits: Conventional Commits referenciando o card — ex.: `chore(1): configurar deploy docker e caddy`.

---

## Execução Local

### Opção 1 — Servidor estático rápido (sem Docker)
```bash
python -m http.server 8080 --directory ArenaJuvenal-front
```
Acesse `http://localhost:8080`.

### Opção 2 — Docker Compose (espelhando a VPS)
1. Copie o template de ambiente (opcional — valores padrão já funcionam):
   ```bash
   cp .env.example .env
   ```
2. Suba o container:
   ```bash
   docker compose up -d --build
   ```
3. Valide em `http://127.0.0.1:3002` (ou `http://127.0.0.1:3002/health`).

---

## Deploy na VPS (`/opt/apps/site`)

A VPS utiliza **Ubuntu 24.04 + Docker + Caddy** com HTTPS automático via Let's Encrypt. Há duas formas suportadas em [deploy/Caddyfile.example](deploy/Caddyfile.example):

### Opção A — Via Docker (`reverse_proxy 127.0.0.1:3002`)
```bash
cd /opt/apps/site
git pull origin main
docker compose up -d --build
```
No `/etc/caddy/Caddyfile`, utilize o bloco da **Opção A** (`reverse_proxy 127.0.0.1:3002`) e recarregue o Caddy (`sudo systemctl reload caddy`).

### Opção B — Estático direto pelo Caddy (`file_server`, consumo mínimo de RAM)
```bash
cd /opt/apps/site
git pull origin main
```
No `/etc/caddy/Caddyfile`, utilize o bloco da **Opção B** (`file_server`) apontando para o diretório público do projeto e recarregue o Caddy (`sudo systemctl reload caddy`).

---

## Variáveis de Ambiente
Veja todas as variáveis configuráveis em [.env.example](.env.example). **Nunca** versione o arquivo `.env` nem `.trello-board`.
