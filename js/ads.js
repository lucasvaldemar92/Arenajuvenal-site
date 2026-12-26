/**
 * Motor de Espaços Publicitários e Patrocinadores — Portal Arena Juvenal.
 * - Filtra anúncios vencidos (validUntil < data local atual)
 * - Ordena por priority ascendente + desempate alfabético por title
 * - Desktop (>= 1024px): barra lateral rotativa discreta + faixa no rodapé
 * - Mobile (< 1024px): carrossel horizontal responsivo entre seções
 * - Página Parceiros: vitrine dinâmica + CTA comercial WhatsApp
 */
(function initArenaAds(root) {
    'use strict';

    const ISO_DATE_RE = /^\d{4}-\d{2}-\d{2}$/;

    function getTodayISO(dateObj) {
        const now = dateObj instanceof Date ? dateObj : new Date();
        const year = now.getFullYear();
        const month = String(now.getMonth() + 1).padStart(2, '0');
        const day = String(now.getDate()).padStart(2, '0');
        return `${year}-${month}-${day}`;
    }

    function escapeHtml(value) {
        return String(value == null ? '' : value)
            .replace(/&/g, '&amp;')
            .replace(/</g, '&lt;')
            .replace(/>/g, '&gt;')
            .replace(/"/g, '&quot;')
            .replace(/'/g, '&#39;');
    }

    function sanitizeUrl(rawUrl) {
        if (typeof rawUrl !== 'string') return null;
        const trimmed = rawUrl.trim();
        if (!trimmed) return null;
        try {
            const parsed = new URL(trimmed);
            if (parsed.protocol === 'https:' || parsed.protocol === 'http:') {
                return parsed.href;
            }
            return null;
        } catch (_err) {
            return null;
        }
    }

    function normalizeBasePath(basePath) {
        if (!basePath || typeof basePath !== 'string') return './';
        return basePath.endsWith('/') ? basePath : `${basePath}/`;
    }

    function resolveAssetPath(basePath, relativePath) {
        const cleanBase = normalizeBasePath(basePath);
        const cleanRel = String(relativePath || '').replace(/^\.?\//, '');
        return `${cleanBase}${cleanRel}`;
    }

    function getActiveAds(adsList, options) {
        if (!Array.isArray(adsList)) return [];
        const opts = options || {};
        const refDate = opts.referenceDate || getTodayISO();
        const slot = opts.slot || null;

        return adsList
            .filter((ad) => {
                if (!ad || typeof ad !== 'object') return false;
                if (typeof ad.validUntil !== 'string' || !ISO_DATE_RE.test(ad.validUntil)) return false;
                if (ad.validUntil < refDate) return false;
                if (!sanitizeUrl(ad.link)) return false;
                if (slot && Array.isArray(ad.slots) && !ad.slots.includes(slot)) return false;
                return true;
            })
            .slice()
            .sort((a, b) => {
                const prioA = Number.isFinite(Number(a.priority)) ? Number(a.priority) : 999;
                const prioB = Number.isFinite(Number(b.priority)) ? Number(b.priority) : 999;
                if (prioA !== prioB) return prioA - prioB;
                return String(a.title || '').localeCompare(String(b.title || ''), 'pt-BR');
            });
    }

    function buildCommercialWhatsAppUrl(whatsappNumber, formato) {
        const cleanNumber = String(whatsappNumber || '5500900000000').replace(/\D/g, '') || '5500900000000';
        const formatoTexto = formato ? ` no formato "${formato}"` : '';
        const message = [
            `Olá, Arena Juvenal! Tenho interesse em anunciar minha marca no portal${formatoTexto}.`,
            'Poderia me enviar as opções e valores disponíveis?'
        ].join(' ');
        return `https://wa.me/${cleanNumber}?text=${encodeURIComponent(message)}`;
    }

    const ArenaAdsAPI = {
        getTodayISO,
        escapeHtml,
        sanitizeUrl,
        resolveAssetPath,
        getActiveAds,
        buildCommercialWhatsAppUrl
    };

    if (typeof module !== 'undefined' && module.exports) {
        module.exports = ArenaAdsAPI;
    }

    if (typeof window === 'undefined' || typeof document === 'undefined') {
        return;
    }

    root.ArenaAds = ArenaAdsAPI;

    function detectBasePath() {
        const attr = document.body ? document.body.getAttribute('data-base-path') : null;
        if (attr) return normalizeBasePath(attr);
        return window.location.pathname.includes('/pages/') ? '../' : './';
    }

    function renderDesktopSidebar(ads, basePath) {
        if (ads.length === 0 || document.getElementById('adSidebar')) return;

        const sidebar = document.createElement('aside');
        sidebar.id = 'adSidebar';
        sidebar.className = 'ad-sidebar';
        sidebar.setAttribute('aria-label', 'Patrocinadores em destaque');

        const advertiseHref = `${basePath}pages/parceiros.html#anuncie-na-arena`;

        const slidesHtml = ads
            .map((ad, index) => {
                const safeUrl = sanitizeUrl(ad.link);
                const imgSrc = resolveAssetPath(basePath, ad.image);
                const activeClass = index === 0 ? ' is-active' : '';
                return `
                    <article class="ad-slide${activeClass}" data-ad-index="${index}">
                        <a href="${safeUrl}" target="_blank" rel="noopener noreferrer sponsored" class="ad-slide-link">
                            <img src="${escapeHtml(imgSrc)}" alt="${escapeHtml(ad.title)}" width="320" height="140" loading="lazy">
                            <span class="ad-badge">${escapeHtml(ad.category)}</span>
                            <h4 class="ad-title">${escapeHtml(ad.title)}</h4>
                            <p class="ad-desc">${escapeHtml(ad.description)}</p>
                            <span class="ad-cta">Saiba mais <i class="fa-solid fa-arrow-up-right-from-square" aria-hidden="true"></i></span>
                        </a>
                    </article>
                `;
            })
            .join('');

        const dotsHtml = ads
            .map(
                (ad, index) => `
                    <button
                        type="button"
                        class="ad-dot${index === 0 ? ' is-active' : ''}"
                        data-ad-dot="${index}"
                        aria-label="Ver anúncio ${index + 1}: ${escapeHtml(ad.title)}"
                    ></button>
                `
            )
            .join('');

        sidebar.innerHTML = `
            <div class="ad-sidebar-header">
                <span class="ad-sidebar-label"><i class="fa-solid fa-star" aria-hidden="true"></i> Parceiros</span>
                <button
                    type="button"
                    id="adSidebarToggle"
                    class="ad-sidebar-toggle"
                    aria-label="Recolher espaço de parceiros"
                    aria-expanded="true"
                    title="Recolher"
                >
                    <i class="fa-solid fa-chevron-right" aria-hidden="true"></i>
                </button>
            </div>
            <div class="ad-sidebar-body">
                <div class="ad-slides">${slidesHtml}</div>
                <div class="ad-dots" role="tablist" aria-label="Navegação de anúncios">${dotsHtml}</div>
                <a href="${advertiseHref}" class="ad-advertise-link">
                    <i class="fa-solid fa-bullhorn" aria-hidden="true"></i> Anuncie sua marca aqui
                </a>
            </div>
        `;

        document.body.appendChild(sidebar);

        let currentIndex = 0;
        let timerId = null;
        const slides = sidebar.querySelectorAll('.ad-slide');
        const dots = sidebar.querySelectorAll('.ad-dot');
        const toggleBtn = document.getElementById('adSidebarToggle');

        function showSlide(nextIdx) {
            currentIndex = (nextIdx + slides.length) % slides.length;
            slides.forEach((el, idx) => el.classList.toggle('is-active', idx === currentIndex));
            dots.forEach((el, idx) => el.classList.toggle('is-active', idx === currentIndex));
        }

        const prefersReduced =
            window.matchMedia && window.matchMedia('(prefers-reduced-motion: reduce)').matches;

        function startRotation() {
            if (prefersReduced || slides.length <= 1 || timerId !== null) return;
            timerId = window.setInterval(() => showSlide(currentIndex + 1), 6000);
        }

        function stopRotation() {
            if (timerId !== null) {
                window.clearInterval(timerId);
                timerId = null;
            }
        }

        dots.forEach((dot) => {
            dot.addEventListener('click', () => {
                const idx = Number(dot.getAttribute('data-ad-dot'));
                if (Number.isInteger(idx)) showSlide(idx);
            });
        });

        sidebar.addEventListener('mouseenter', stopRotation);
        sidebar.addEventListener('mouseleave', startRotation);
        sidebar.addEventListener('focusin', stopRotation);
        sidebar.addEventListener('focusout', startRotation);

        if (toggleBtn) {
            toggleBtn.addEventListener('click', () => {
                const collapsed = sidebar.classList.toggle('is-collapsed');
                toggleBtn.setAttribute('aria-expanded', String(!collapsed));
                toggleBtn.setAttribute(
                    'aria-label',
                    collapsed ? 'Expandir espaço de parceiros' : 'Recolher espaço de parceiros'
                );
                const icon = toggleBtn.querySelector('i');
                if (icon) {
                    icon.className = collapsed ? 'fa-solid fa-chevron-left' : 'fa-solid fa-chevron-right';
                }
            });
        }

        startRotation();
    }

    function renderMobileCarousel(ads, basePath) {
        if (ads.length === 0) return;
        const mainEl = document.querySelector('main');
        if (!mainEl || document.getElementById('adMobileCarousel')) return;

        const advertiseHref = `${basePath}pages/parceiros.html#anuncie-na-arena`;
        const cardsHtml = ads
            .map((ad) => {
                const safeUrl = sanitizeUrl(ad.link);
                const imgSrc = resolveAssetPath(basePath, ad.image);
                return `
                    <article class="ad-mobile-card">
                        <a href="${safeUrl}" target="_blank" rel="noopener noreferrer sponsored">
                            <img src="${escapeHtml(imgSrc)}" alt="${escapeHtml(ad.title)}" width="320" height="140" loading="lazy">
                            <div class="ad-mobile-card-body">
                                <span class="ad-badge">${escapeHtml(ad.category)}</span>
                                <h4>${escapeHtml(ad.title)}</h4>
                                <p>${escapeHtml(ad.description)}</p>
                            </div>
                        </a>
                    </article>
                `;
            })
            .join('');

        const section = document.createElement('section');
        section.id = 'adMobileCarousel';
        section.className = 'ad-mobile-section';
        section.setAttribute('aria-label', 'Patrocinadores da Arena Juvenal');
        section.innerHTML = `
            <div class="container">
                <div class="ad-mobile-header">
                    <span><i class="fa-solid fa-star" aria-hidden="true"></i> Patrocinadores</span>
                    <a href="${advertiseHref}">Anuncie aqui</a>
                </div>
                <div class="ad-mobile-track">${cardsHtml}</div>
            </div>
        `;

        const sections = mainEl.querySelectorAll('section');
        if (sections.length >= 2) {
            sections[0].insertAdjacentElement('afterend', section);
        } else {
            mainEl.appendChild(section);
        }
    }

    function renderFooterSponsors(ads, basePath) {
        const strip = document.getElementById('site-sponsors-strip');
        if (!strip) return;
        if (ads.length === 0) {
            strip.hidden = true;
            return;
        }

        const advertiseHref = `${basePath}pages/parceiros.html#anuncie-na-arena`;
        const itemsHtml = ads
            .map((ad) => {
                const safeUrl = sanitizeUrl(ad.link);
                return `
                    <a
                        href="${safeUrl}"
                        class="sponsor-pill"
                        target="_blank"
                        rel="noopener noreferrer sponsored"
                    >
                        <span class="sponsor-pill-cat">${escapeHtml(ad.category)}</span>
                        <strong>${escapeHtml(ad.title)}</strong>
                    </a>
                `;
            })
            .join('');

        strip.hidden = false;
        strip.innerHTML = `
            <div class="container sponsors-strip-inner">
                <span class="sponsors-strip-label">
                    <i class="fa-solid fa-handshake" aria-hidden="true"></i>
                    Patrocinadores Oficiais
                </span>
                <div class="sponsors-strip-list">${itemsHtml}</div>
                <a href="${advertiseHref}" class="sponsors-strip-cta">Anuncie Aqui &rarr;</a>
            </div>
        `;
    }

    function renderPartnersShowcase(ads, basePath) {
        const container = document.getElementById('partners-showcase');
        if (!container) return;

        if (ads.length === 0) {
            container.innerHTML = `
                <div class="card promo-card">
                    <div class="card-icon"><i class="fa-solid fa-handshake" aria-hidden="true"></i></div>
                    <h3>Espaço aberto para sua marca</h3>
                    <p>Seja um dos primeiros patrocinadores oficiais do Portal Arena Juvenal.</p>
                </div>
            `;
            return;
        }

        container.innerHTML = ads
            .map((ad) => {
                const safeUrl = sanitizeUrl(ad.link);
                const imgSrc = resolveAssetPath(basePath, ad.image);
                return `
                    <article class="card partner-card">
                        <img
                            src="${escapeHtml(imgSrc)}"
                            alt="${escapeHtml(ad.title)}"
                            class="partner-card-img"
                            width="320"
                            height="140"
                            loading="lazy"
                        >
                        <span class="ad-badge">${escapeHtml(ad.category)}</span>
                        <h3>${escapeHtml(ad.title)}</h3>
                        <p>${escapeHtml(ad.description)}</p>
                        <a
                            href="${safeUrl}"
                            class="btn btn-secondary btn-sm"
                            target="_blank"
                            rel="noopener noreferrer sponsored"
                        >
                            Visitar Parceiro
                            <i class="fa-solid fa-arrow-up-right-from-square" aria-hidden="true"></i>
                        </a>
                    </article>
                `;
            })
            .join('');
    }

    function hydrateCommercialCtas() {
        const config = window.SITE_CONFIG || { whatsappNumber: '5500900000000' };
        const mainBtn = document.getElementById('commercialCtaBtn');
        if (mainBtn) {
            mainBtn.href = buildCommercialWhatsAppUrl(config.whatsappNumber);
        }

        document.querySelectorAll('[data-commercial-format]').forEach((el) => {
            const formato = el.getAttribute('data-commercial-format') || '';
            el.setAttribute('href', buildCommercialWhatsAppUrl(config.whatsappNumber, formato));
        });
    }

    async function bootstrapAds() {
        const basePath = detectBasePath();
        hydrateCommercialCtas();

        try {
            const response = await fetch(resolveAssetPath(basePath, 'data/anuncios.json'));
            if (!response.ok) throw new Error(`HTTP ${response.status}`);
            const data = await response.json();

            const sidebarAds = getActiveAds(data, { slot: 'sidebar' });
            const footerAds = getActiveAds(data, { slot: 'footer' });
            const partnerAds = getActiveAds(data, { slot: 'partners' });

            renderDesktopSidebar(sidebarAds, basePath);
            renderMobileCarousel(sidebarAds, basePath);
            renderFooterSponsors(footerAds, basePath);
            renderPartnersShowcase(partnerAds, basePath);
        } catch (_err) {
            const showcase = document.getElementById('partners-showcase');
            if (showcase) {
                showcase.innerHTML =
                    '<p class="section-desc">Não foi possível carregar a vitrine de parceiros no momento. Entre em contato pelo WhatsApp para anunciar.</p>';
            }
        }
    }

    if (document.readyState === 'loading') {
        document.addEventListener('DOMContentLoaded', bootstrapAds);
    } else {
        bootstrapAds();
    }
})(typeof window !== 'undefined' ? window : globalThis);
