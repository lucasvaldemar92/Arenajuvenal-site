# Portal Institucional — Arena Juvenal

Site institucional da **Arena Juvenal**, desenvolvido em **HTML5, CSS3 e JavaScript puro**, multipáginas, leve, responsivo (*mobile-first*) e independente de banco de dados próprio.

## Ecossistema e Domínios
Todos os sistemas da Arena Juvenal rodam de forma isolada na mesma VPS (Ubuntu 24.04 + Docker + Caddy com HTTPS automático):

| Projeto | Domínio | Pasta na VPS | Papel |
| :--- | :--- | :--- | :--- |
| **Site Institucional** *(este repo)* | `https://arenajuvenal.com.br` / `https://www.arenajuvenal.com.br` | `/opt/apps/site` | Portal público (Home, Agendamentos, Cardápio, Eventos, Parceiros/Anúncios e Chat) |
| **Cardápio Fácil** | `https://cardapio.arenajuvenal.com.br` | `/opt/apps/cardapiofacil` | Cardápio público e pedidos |
| **BotArena** | `https://sistema.arenajuvenal.com.br` | `/opt/apps/botarena` | Backend, gestão de cardápio e automação WhatsApp |

Consulte [docs/arquitetura.md](docs/arquitetura.md) para detalhes do contrato de integração com o BotArena e o roadmap do portal.

---

## Estrutura de Pastas
```text
├── index.html                 # Home do portal
├── pages/
│   ├── agendamentos.html      # Quadras, regras e formulário WhatsApp
│   ├── cardapio.html          # Vitrine inicial e CTA para o Cardápio Fácil
│   ├── eventos.html           # Base para galeria de eventos e Instagram
│   └── parceiros.html         # Base para espaços publicitários e Anuncie Aqui
├── css/styles.css             # Estilos unificados (mobile-first)
├── js/
│   ├── config.js              # Configurações públicas (URLs e contato)
│   ├── layout.js              # Navbar (desktop/mobile), Footer, Área Restrita e WhatsApp
│   ├── main.js                # Scroll da navbar, âncoras suaves e animações
│   └── agendamentos.js        # Validação do formulário e payload WhatsApp
├── assets/hero_bg.png         # Imagem de fundo do Hero
├── data/                      # Reservado para JSONs estáticos (anúncios, eventos, FAQ)
└── deploy/                    # Configurações Nginx e Caddyfile para a VPS
```

---

## Fluxo de Branches (Git)
Este repositório adota o fluxo simplificado **`dev` → `qa` → `main`** (sem branch `homolog`):

1. **`main`**: código de produção (deploy na VPS).
2. **`<tipo>/<idShort>-<slug>`**: branch isolada criada a partir da `main` para cada card do Trello.
3. **`dev`**: integração de desenvolvimento local (`git merge --no-ff`).
4. **`qa`**: ambiente de validação do QA (`git merge --no-ff`).
5. **`main`**: promoção final após aprovação em QA.

Padrão de commits: Conventional Commits referenciando o card — ex.: `feat(2): estruturar portal multipaginas e layout compartilhado`.

---

## Execução Local

### Opção 1 — Servidor estático rápido (sem Docker)
```bash
python -m http.server 8080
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
No `/etc/caddy/Caddyfile`, utilize o bloco da **Opção B** (`file_server` com `root * /opt/apps/site` e bloqueio de arquivos internos) e recarregue o Caddy (`sudo systemctl reload caddy`).

---

## Variáveis de Ambiente
Veja todas as variáveis configuráveis em [.env.example](.env.example). **Nunca** versione o arquivo `.env` nem `.trello-board`.
