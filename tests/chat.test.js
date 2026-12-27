const test = require('node:test');
const assert = require('node:assert/strict');
const fs = require('node:fs');
const path = require('node:path');

const ArenaChat = require('../js/chat.js');

const ROOT_DIR = path.resolve(__dirname, '..');
const FAQ_PATH = path.join(ROOT_DIR, 'data', 'faq.json');

test('normaliza acentos/caixa e encontra respostas por palavras-chave', () => {
    const faq = JSON.parse(fs.readFileSync(FAQ_PATH, 'utf8'));

    assert.equal(ArenaChat.normalizeText('Horário de Funcionamento?!'), 'horario de funcionamento');

    const matchHorarios = ArenaChat.findFaqMatch('Qual o horário que vocês abrem?', faq.items);
    assert.equal(matchHorarios && matchHorarios.id, 'horarios');

    const matchCardapio = ArenaChat.findFaqMatch('Quero ver o cardápio de porções e chopp', faq.items);
    assert.equal(matchCardapio && matchCardapio.id, 'cardapio');

    const matchAreia = ArenaChat.findFaqMatch('Quanto custa quadra de beach tennis?', faq.items);
    assert.equal(matchAreia && matchAreia.id, 'valores-quadras');

    const noMatch = ArenaChat.findFaqMatch('xyz123 termo inexistente', faq.items);
    assert.equal(noMatch, null);
});

test('escapa HTML para prevenir XSS e valida protocolos seguros', () => {
    assert.equal(
        ArenaChat.escapeHtml('<img src=x onerror="alert(1)">'),
        '&lt;img src=x onerror=&quot;alert(1)&quot;&gt;'
    );
    assert.equal(ArenaChat.sanitizeUrl('pages/agendamentos.html'), 'pages/agendamentos.html');
    assert.equal(ArenaChat.sanitizeUrl('https://cardapio.arenajuvenal.com.br'), 'https://cardapio.arenajuvenal.com.br/');
    assert.equal(ArenaChat.sanitizeUrl('javascript:alert(1)'), null);
    assert.equal(ArenaChat.sanitizeUrl('data:text/html,<script>'), null);
});

test('gera URL de fallback WhatsApp levando o contexto da dúvida via encodeURIComponent', () => {
    const url = ArenaChat.buildWhatsAppFallbackUrl('5500900000000', 'Quero reservar aniversário no sábado');
    assert.ok(url.startsWith('https://wa.me/5500900000000?text='));
    const decoded = decodeURIComponent(url);
    assert.ok(decoded.includes('Quero reservar aniversário no sábado'));
    assert.ok(decoded.includes('Arena Juvenal'));
});

test('trata HTTP 503 (CHAT_MODULE_ENABLED=false) e erro de rede sem quebrar o atendimento local', async () => {
    const faq = JSON.parse(fs.readFileSync(FAQ_PATH, 'utf8'));

    const mockFetch503 = async () => ({
        ok: false,
        status: 503,
        json: async () => ({ error: 'Chat module disabled' })
    });

    const remote503 = await ArenaChat.queryBotArenaChat('horarios', {
        apiBaseUrl: 'https://sistema.arenajuvenal.com.br/api',
        fetchImpl: mockFetch503
    });
    assert.equal(remote503.available, false);
    assert.equal(remote503.status, 503);

    const resolved503 = await ArenaChat.resolveReply('Qual o horário?', faq, {
        config: { chatApiEnabled: true, apiBaseUrl: 'https://sistema.arenajuvenal.com.br/api' },
        fetchImpl: mockFetch503
    });
    assert.equal(resolved503.source, 'faq');
    assert.equal(resolved503.itemId, 'horarios');

    const mockFetchError = async () => {
        throw new Error('Network unreachable');
    };
    const resolvedErr = await ArenaChat.resolveReply('dúvida desconhecida xyz', faq, {
        config: { chatApiEnabled: true, apiBaseUrl: 'https://sistema.arenajuvenal.com.br/api' },
        fetchImpl: mockFetchError
    });
    assert.equal(resolvedErr.source, 'fallback');
    assert.equal(resolvedErr.matched, false);
});

test('valida integridade de data/faq.json e alinhamento ao posicionamento Gastronomia & Esportes', () => {
    const raw = fs.readFileSync(FAQ_PATH, 'utf8');
    const faq = JSON.parse(raw);

    assert.ok(faq.welcomeMessage && faq.fallbackMessage, 'Mensagens de boas-vindas e fallback obrigatórias');
    assert.ok(Array.isArray(faq.items) && faq.items.length >= 6, 'Esperado pelo menos 6 tópicos no FAQ');

    const requiredIds = ['horarios', 'valores-quadras', 'endereco', 'reservas', 'aniversarios-eventos', 'cardapio'];
    const actualIds = faq.items.map((item) => item.id);
    requiredIds.forEach((id) => {
        assert.ok(actualIds.includes(id), `Tópico obrigatório ausente: ${id}`);
    });

    // Garante posicionamento real (Restaurante + Quadras de Areia, sem futebol/society/futsal)
    assert.doesNotMatch(raw, /\b(futebol|society|futsal)\b/i, 'FAQ não deve mencionar futebol/society/futsal');
    assert.match(raw, /areia/i, 'FAQ deve mencionar quadras de areia');
    assert.match(raw, /restaurante/i, 'FAQ deve mencionar restaurante');
});
