# Arquitetura do Portal Institucional — Arena Juvenal

## 1. Visão Geral
O **Portal Institucional Arena Juvenal** (`arenajuvenal.com.br`) é o ponto de entrada público da marca na web. Ele foi desenhado para ser **100% estático** (HTML5, CSS3 e JavaScript puro), sem backend nem banco de dados próprio, garantindo carregamento rápido, manutenção simples e consumo mínimo de recursos na VPS.

```text
┌──────────────────────────────────────────────────────────┐
│            PORTAL ARENA JUVENAL (Site Estático)          │
│  https://arenajuvenal.com.br                             │
│  • Home (banner rotativo, atalhos, promoções)            │
│  • Agendamentos (quadras, regras e CTA WhatsApp)         │
│  • Cardápio (vitrine pública + CTA Cardápio Fácil)       │
│  • Eventos & Fotos (álbuns, filtros, lightbox)           │
│  • Instagram (conexão e destaques)                       │
│  • Espaço Publicitário (lateral desktop + mobile)        │
│  • Widget de Chat (FAQ local + futura API BotArena)      │
└───────────────────┬───────────────────────┬──────────────┘
                    │ Redirecionamento      │ HTTP JSON (público)
                    ▼                       ▼
┌──────────────────────────────┐  ┌────────────────────────────────┐
│       CARDÁPIO FÁCIL         │  │           BOTARENA             │
│ cardapio.arenajuvenal.com.br │  │  sistema.arenajuvenal.com.br   │
│ • Cardápio público completo  │  │  • Node 20 + Express 5         │
│ • Fluxo de pedidos           │  │  • Catálogo & Configurações    │
└──────────────────────────────┘  │  • Painel Admin + Bot WhatsApp │
                                  └────────────────────────────────┘
```

---

## 2. Mapa de Domínios e Topologia na VPS
- **Servidor:** Ubuntu 24.04 + Docker + Caddy (HTTPS automático via Let's Encrypt).
- **Site Institucional (este projeto):**
  - Domínios: `https://arenajuvenal.com.br` e `https://www.arenajuvenal.com.br`
  - Diretório na VPS: `/opt/apps/site`
  - Entrega: container Nginx leve em `127.0.0.1:3002` (`reverse_proxy`) ou `file_server` direto pelo Caddy.
- **Cardápio Público (projeto separado):**
  - Domínio: `https://cardapio.arenajuvenal.com.br`
  - Diretório na VPS: `/opt/apps/cardapiofacil` (`127.0.0.1:3001`)
- **BotArena (projeto separado em produção):**
  - Domínio: `https://sistema.arenajuvenal.com.br`
  - Diretório na VPS: `/opt/apps/botarena` (`3000`)
  - CORS já liberado para `https://arenajuvenal.com.br`.

---

## 3. Contrato de Integração Pública com o BotArena
Toda comunicação HTTP do site com o BotArena deve ser isolada em `js/services/botarenaApi.js` (previsto no card #4), lendo a URL base configurável `API_BASE_URL` (produção: `https://sistema.arenajuvenal.com.br/api`).

### Endpoints Públicos Disponíveis (somente leitura, sem JWT)
| Método | Endpoint | Uso previsto no Portal |
| :--- | :--- | :--- |
| `GET` | `/api/status` | Verificação de saúde/disponibilidade da API |
| `GET` | `/api/catalog` | Vitrine de itens/destaques do cardápio na Home e em `cardapio.html` |
| `GET` | `/api/catalog/categories` | Filtros e agrupamento por categoria na vitrine |
| `GET` | `/api/catalog/adicionais` | Exibição de adicionais disponíveis quando aplicável |

### Regras de Resiliência e Evolução
- **Endpoints protegidos do BotArena** (`/api/config`, `/api/orders`, `/api/clients`, `/api/users`, Socket.IO) exigem JWT e **não** devem ser consumidos pelo site público.
- **Fallback obrigatório:** caso a API esteja indisponível ou demore a responder, a vitrine exibe estado alternativo limpo e mantém o CTA principal **"Ver Cardápio"** apontando para `https://cardapio.arenajuvenal.com.br`.
- **Módulo de Chat (`CHAT_MODULE_ENABLED=false`):** atualmente retorna HTTP `503` em `/api/chats`. O widget do site deve operar inicialmente com base local de respostas prontas (`data/faq.json`) + redirecionamento para WhatsApp, já preparado para consumir um endpoint público futuro do BotArena.
- **Extensão futura:** a camada `botarenaApi.js` deixará gancho pronto para `GET /api/public/company` (horários/endereço dinâmicos) quando disponibilizado no BotArena.

---

## 4. Estrutura Atual vs. Estrutura Alvo (Roadmap)
- **Estado atual (Card #1):** a landing page legada em `ArenaJuvenal-front/` é preservada intacta enquanto a fundação de Git, regras locais, documentação e deploy VPS é validada.
- **Evolução planejada nos próximos cards:**
  - **Card #2:** migração para portal multipáginas (`index.html`, `pages/`, `css/`, `js/`, `data/`, `assets/`) com layout compartilhado e link discreto para **Área Restrita** (`https://sistema.arenajuvenal.com.br`).
  - **Card #3:** espaços publicitários responsivos (lateral desktop + carrossel mobile) e página *Anuncie Aqui*.
  - **Card #4:** camada `botarenaApi.js` + vitrine dinâmica do cardápio.
  - **Card #5:** galeria de eventos com *lightbox* + bloco do Instagram.
  - **Card #6:** widget de chat de dúvidas conectado à arquitetura do BotArena.
  - **Card #7:** direção visual inspirada em referência selecionada + banner rotativo na Home.

---

## 5. Segurança
- Nenhum segredo, token, `.env`, `.trello-board` ou endereço IP da VPS é versionado no repositório.
- O container Docker faz bind estritamente em `127.0.0.1` (acesso externo somente via Caddy com TLS).
- O servidor Nginx aplica cabeçalhos básicos de segurança (`X-Content-Type-Options`, `X-Frame-Options`, `Referrer-Policy`) e compressão `gzip`.
