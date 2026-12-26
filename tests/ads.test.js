const test = require('node:test');
const assert = require('node:assert/strict');
const fs = require('node:fs');
const path = require('node:path');

const ArenaAds = require('../js/ads.js');

const ROOT_DIR = path.resolve(__dirname, '..');
const ANUNCIOS_PATH = path.join(ROOT_DIR, 'data', 'anuncios.json');

test('filtra anúncios vencidos e mantém vigentes na data limite', () => {
    const sample = [
        { id: 'exp', title: 'Vencido', validUntil: '2025-12-31', priority: 1, link: 'https://example.com/a', slots: ['sidebar'] },
        { id: 'today', title: 'Hoje', validUntil: '2026-06-15', priority: 2, link: 'https://example.com/b', slots: ['sidebar'] },
        { id: 'future', title: 'Futuro', validUntil: '2027-01-01', priority: 1, link: 'https://example.com/c', slots: ['sidebar'] },
        { id: 'invalid', title: 'Sem Data', validUntil: '15/06/2026', priority: 1, link: 'https://example.com/d', slots: ['sidebar'] }
    ];

    const result = ArenaAds.getActiveAds(sample, { referenceDate: '2026-06-15' });
    assert.deepEqual(
        result.map((ad) => ad.id),
        ['future', 'today']
    );
});

test('ordena por priority ascendente com desempate alfabético por title', () => {
    const sample = [
        { id: 'z', title: 'Zeta', validUntil: '2029-01-01', priority: 2, link: 'https://example.com/z', slots: ['footer'] },
        { id: 'b', title: 'Beta', validUntil: '2029-01-01', priority: 1, link: 'https://example.com/b', slots: ['footer'] },
        { id: 'a', title: 'Alfa', validUntil: '2029-01-01', priority: 1, link: 'https://example.com/a', slots: ['footer'] }
    ];

    const result = ArenaAds.getActiveAds(sample, { referenceDate: '2026-06-15', slot: 'footer' });
    assert.deepEqual(
        result.map((ad) => ad.id),
        ['a', 'b', 'z']
    );
});

test('escapa HTML e valida protocolo http/https nas URLs', () => {
    assert.equal(ArenaAds.escapeHtml('<script>alert("x")</script>'), '&lt;script&gt;alert(&quot;x&quot;)&lt;/script&gt;');
    assert.equal(ArenaAds.sanitizeUrl('https://example.com/promo'), 'https://example.com/promo');
    assert.equal(ArenaAds.sanitizeUrl('http://example.com/promo'), 'http://example.com/promo');
    assert.equal(ArenaAds.sanitizeUrl('javascript:alert(1)'), null);
    assert.equal(ArenaAds.sanitizeUrl('data:text/html,boom'), null);
});

test('resolve caminhos relativos corretamente para raiz (./) e pages (../)', () => {
    assert.equal(ArenaAds.resolveAssetPath('./', 'assets/anuncios/chuteira-pro.svg'), './assets/anuncios/chuteira-pro.svg');
    assert.equal(ArenaAds.resolveAssetPath('../', 'assets/anuncios/chuteira-pro.svg'), '../assets/anuncios/chuteira-pro.svg');
    assert.equal(ArenaAds.resolveAssetPath('..', 'data/anuncios.json'), '../data/anuncios.json');
});

test('gera CTA comercial de WhatsApp com encodeURIComponent', () => {
    const url = ArenaAds.buildCommercialWhatsAppUrl('5500900000000', 'Banner Lateral');
    assert.ok(url.startsWith('https://wa.me/5500900000000?text='));
    assert.ok(decodeURIComponent(url).includes('Banner Lateral'));
    assert.ok(decodeURIComponent(url).includes('Arena Juvenal'));
});

test('valida integridade de data/anuncios.json e existência dos assets locais', () => {
    const raw = fs.readFileSync(ANUNCIOS_PATH, 'utf8');
    const ads = JSON.parse(raw);
    assert.ok(Array.isArray(ads), 'anuncios.json deve ser um array');

    const todayIso = ArenaAds.getTodayISO();
    const active = ArenaAds.getActiveAds(ads, { referenceDate: todayIso });
    const expired = ads.filter((ad) => ad.validUntil < todayIso);

    assert.ok(active.length >= 4, `Esperado >= 4 anúncios ativos, encontrado ${active.length}`);
    assert.ok(expired.length >= 1, 'Esperado pelo menos 1 anúncio vencido para validação do filtro');

    ads.forEach((ad) => {
        assert.ok(ad.id && ad.title && ad.description && ad.category, `Campos obrigatórios ausentes em ${ad.id}`);
        assert.match(ad.validUntil, /^\d{4}-\d{2}-\d{2}$/, `Formato de data inválido em ${ad.id}`);
        assert.ok(ArenaAds.sanitizeUrl(ad.link), `Link inválido em ${ad.id}`);
        const assetFullPath = path.join(ROOT_DIR, ad.image);
        assert.ok(fs.existsSync(assetFullPath), `Asset inexistente: ${ad.image}`);
    });
});
