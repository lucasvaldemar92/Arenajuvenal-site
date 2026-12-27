const test = require('node:test');
const assert = require('node:assert/strict');
const fs = require('node:fs');
const path = require('node:path');

const ArenaBanner = require('../js/banner.js');

const ROOT_DIR = path.resolve(__dirname, '..');
const BANNERS_PATH = path.join(ROOT_DIR, 'data', 'banners.json');

test('filtra slides por vigência (validFrom e validUntil) e ordena por priority + title', () => {
    const slides = [
        { id: 'exp', title: 'Expirado', ctaLink: './pages/eventos.html', validFrom: '2025-01-01', validUntil: '2025-12-31', priority: 1 },
        { id: 'future', title: 'Futuro', ctaLink: './pages/eventos.html', validFrom: '2027-01-01', validUntil: '2028-12-31', priority: 1 },
        { id: 'b', title: 'Beta', ctaLink: './pages/cardapio.html', validFrom: '2026-01-01', validUntil: '2026-12-31', priority: 1 },
        { id: 'a', title: 'Alfa', ctaLink: './pages/agendamentos.html', validUntil: '2026-12-31', priority: 1 },
        { id: 'c', title: 'Gama', ctaLink: 'https://arenajuvenal.com.br', validFrom: '2026-06-15', validUntil: '2026-06-15', priority: 2 },
        { id: 'xss', title: 'Inseguro', ctaLink: 'javascript:alert(1)', validUntil: '2028-01-01', priority: 1 }
    ];

    const active = ArenaBanner.getActiveBanners(slides, { referenceDate: '2026-06-15' });
    assert.deepEqual(
        active.map((s) => s.id),
        ['a', 'b', 'c']
    );
});

test('sanitiza HTML e valida links relativos seguros e http/https', () => {
    assert.equal(ArenaBanner.escapeHtml('<b>"Arena" & \'QA\'</b>'), '&lt;b&gt;&quot;Arena&quot; &amp; &#39;QA&#39;&lt;/b&gt;');
    assert.equal(ArenaBanner.sanitizeLinkUrl('./pages/agendamentos.html'), './pages/agendamentos.html');
    assert.equal(ArenaBanner.sanitizeLinkUrl('../index.html'), '../index.html');
    assert.equal(ArenaBanner.sanitizeLinkUrl('/assets/cardapio-arena-juvenal.pdf'), '/assets/cardapio-arena-juvenal.pdf');
    assert.equal(ArenaBanner.sanitizeLinkUrl('#promocoes'), '#promocoes');
    assert.equal(ArenaBanner.sanitizeLinkUrl('https://cardapio.arenajuvenal.com.br'), 'https://cardapio.arenajuvenal.com.br/');
    assert.equal(ArenaBanner.sanitizeLinkUrl('javascript:alert(1)'), null);
    assert.equal(ArenaBanner.sanitizeLinkUrl('data:text/html,<script>'), null);
});

test('calcula índices circulares para navegação next/prev', () => {
    assert.equal(ArenaBanner.getNextSlideIndex(0, 3, 1), 1);
    assert.equal(ArenaBanner.getNextSlideIndex(2, 3, 1), 0);
    assert.equal(ArenaBanner.getNextSlideIndex(0, 3, -1), 2);
    assert.equal(ArenaBanner.getNextSlideIndex(0, 0, 1), 0);
});

test('normaliza configuração de banners (autoplayMs e slides)', () => {
    const normalized = ArenaBanner.normalizeBannerConfig({ autoplayMs: 4000, slides: [{ id: '1' }] });
    assert.equal(normalized.autoplayMs, 4000);
    assert.equal(normalized.slides.length, 1);

    const fallback = ArenaBanner.normalizeBannerConfig({ autoplayMs: 100, slides: 'invalid' });
    assert.equal(fallback.autoplayMs, 5500);
    assert.deepEqual(fallback.slides, []);
});

test('valida integridade de data/banners.json e existência física dos assets desktop e mobile', () => {
    const raw = fs.readFileSync(BANNERS_PATH, 'utf8');
    const parsed = JSON.parse(raw);
    const config = ArenaBanner.normalizeBannerConfig(parsed);

    const todayIso = ArenaBanner.getTodayISO();
    const active = ArenaBanner.getActiveBanners(config.slides, { referenceDate: todayIso });
    const inactive = config.slides.filter((s) => s.validUntil < todayIso || (s.validFrom && s.validFrom > todayIso));

    assert.ok(active.length >= 3, `Esperado >= 3 slides ativos, encontrado ${active.length}`);
    assert.ok(inactive.length >= 1, 'Esperado pelo menos 1 slide fora de vigência para controle');

    config.slides.forEach((slide) => {
        assert.ok(slide.id && slide.title && slide.subtitle && slide.ctaText, `Campos obrigatórios ausentes em ${slide.id}`);
        assert.ok(ArenaBanner.sanitizeLinkUrl(slide.ctaLink), `ctaLink inválido em ${slide.id}`);
        assert.match(slide.validUntil, /^\d{4}-\d{2}-\d{2}$/, `validUntil inválido em ${slide.id}`);
        assert.ok(fs.existsSync(path.join(ROOT_DIR, slide.imageDesktop)), `Asset desktop ausente: ${slide.imageDesktop}`);
        assert.ok(fs.existsSync(path.join(ROOT_DIR, slide.imageMobile)), `Asset mobile ausente: ${slide.imageMobile}`);
    });
});
