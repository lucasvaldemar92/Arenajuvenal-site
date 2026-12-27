/**
 * Motor do Banner Rotativo (Carrossel de Destaques) — Portal Arena Juvenal.
 * - Carrega slides de data/banners.json
 * - Filtra por vigência (validFrom <= hoje <= validUntil) e ordena por priority + title
 * - Sanitiza HTML e URLs (relativas seguras + http/https)
 * - Autoplay com pausa no hover/foco/aba oculta e respeito a prefers-reduced-motion
 * - Controles prev/next, indicadores clicáveis, teclado (ArrowLeft/ArrowRight/Home/End) e swipe mobile
 */
(function initArenaBanner(root) {
    'use strict';

    const ISO_DATE_RE = /^\d{4}-\d{2}-\d{2}$/;
    const DEFAULT_AUTOPLAY_MS = 5500;
    const MIN_AUTOPLAY_MS = 2000;
    const SWIPE_THRESHOLD_PX = 40;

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

    function sanitizeLinkUrl(rawUrl) {
        if (typeof rawUrl !== 'string') return null;
        const trimmed = rawUrl.trim();
        if (!trimmed) return null;

        if (
            trimmed.startsWith('./') ||
            trimmed.startsWith('../') ||
            trimmed.startsWith('/') ||
            trimmed.startsWith('#')
        ) {
            return trimmed;
        }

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

    function normalizeBannerConfig(rawConfig) {
        if (!rawConfig || typeof rawConfig !== 'object') {
            return { autoplayMs: DEFAULT_AUTOPLAY_MS, slides: [] };
        }
        const parsedMs = Number(rawConfig.autoplayMs);
        const autoplayMs =
            Number.isFinite(parsedMs) && parsedMs >= MIN_AUTOPLAY_MS
                ? parsedMs
                : DEFAULT_AUTOPLAY_MS;
        const slides = Array.isArray(rawConfig.slides) ? rawConfig.slides : [];
        return { autoplayMs, slides };
    }

    function getActiveBanners(slides, options) {
        if (!Array.isArray(slides)) return [];
        const opts = options || {};
        const refDate = opts.referenceDate || getTodayISO();

        return slides
            .filter((slide) => {
                if (!slide || typeof slide !== 'object') return false;
                if (!slide.title || typeof slide.title !== 'string') return false;
                if (typeof slide.validUntil !== 'string' || !ISO_DATE_RE.test(slide.validUntil)) {
                    return false;
                }
                if (slide.validUntil < refDate) return false;
                if (slide.validFrom) {
                    if (typeof slide.validFrom !== 'string' || !ISO_DATE_RE.test(slide.validFrom)) {
                        return false;
                    }
                    if (slide.validFrom > refDate) return false;
                }
                if (!sanitizeLinkUrl(slide.ctaLink)) return false;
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

    function getNextSlideIndex(currentIndex, totalSlides, delta) {
        if (!Number.isInteger(totalSlides) || totalSlides <= 0) return 0;
        const step = Number.isInteger(delta) ? delta : 1;
        return ((currentIndex + step) % totalSlides + totalSlides) % totalSlides;
    }

    const ArenaBannerAPI = {
        getTodayISO,
        escapeHtml,
        sanitizeLinkUrl,
        resolveAssetPath,
        normalizeBannerConfig,
        getActiveBanners,
        getNextSlideIndex
    };

    if (typeof module !== 'undefined' && module.exports) {
        module.exports = ArenaBannerAPI;
    }

    if (typeof window === 'undefined' || typeof document === 'undefined') {
        return;
    }

    root.ArenaBanner = ArenaBannerAPI;

    function detectBasePath() {
        const attr = document.body ? document.body.getAttribute('data-base-path') : null;
        if (attr) return normalizeBasePath(attr);
        return window.location.pathname.includes('/pages/') ? '../' : './';
    }

    function renderCarousel(section, slides, autoplayMs, basePath) {
        if (slides.length === 0) {
            section.hidden = true;
            return;
        }

        const slidesHtml = slides
            .map((slide, index) => {
                const isFirst = index === 0;
                const safeHref = sanitizeLinkUrl(slide.ctaLink);
                const isExternal = /^https?:\/\//i.test(safeHref);
                const externalAttrs = isExternal ? ' target="_blank" rel="noopener noreferrer"' : '';
                const downloadAttr = slide.download
                    ? ` download="${escapeHtml(slide.download)}"`
                    : '';
                const desktopSrc = resolveAssetPath(basePath, slide.imageDesktop);
                const mobileSrc = resolveAssetPath(
                    basePath,
                    slide.imageMobile || slide.imageDesktop
                );
                const altText = escapeHtml(slide.imageAlt || slide.title);
                const loadingAttr = isFirst ? 'eager' : 'lazy';
                const badgeHtml = slide.badge
                    ? `<span class="eyebrow banner-badge">${escapeHtml(slide.badge)}</span>`
                    : '';

                return `
                    <article
                        class="banner-slide${isFirst ? ' is-active' : ''}"
                        role="group"
                        aria-roledescription="slide"
                        aria-label="Slide ${index + 1} de ${slides.length}"
                        aria-hidden="${String(!isFirst)}"
                        data-slide-index="${index}"
                    >
                        <picture class="banner-media">
                            <source media="(max-width: 767px)" srcset="${escapeHtml(mobileSrc)}">
                            <img
                                src="${escapeHtml(desktopSrc)}"
                                alt="${altText}"
                                width="1200"
                                height="480"
                                loading="${loadingAttr}"
                            >
                        </picture>
                        <div class="banner-overlay"></div>
                        <div class="banner-content">
                            ${badgeHtml}
                            <h2 class="banner-title">${escapeHtml(slide.title)}</h2>
                            <p class="banner-subtitle">${escapeHtml(slide.subtitle || '')}</p>
                            <a href="${escapeHtml(safeHref)}" class="btn btn-primary btn-large"${externalAttrs}${downloadAttr}>
                                ${escapeHtml(slide.ctaText || 'Saiba Mais')}
                                <i class="fa-solid fa-arrow-right" aria-hidden="true"></i>
                            </a>
                        </div>
                    </article>
                `;
            })
            .join('');

        const indicatorsHtml = slides
            .map(
                (slide, index) => `
                    <button
                        type="button"
                        class="banner-indicator${index === 0 ? ' is-active' : ''}"
                        role="tab"
                        aria-selected="${String(index === 0)}"
                        aria-label="Ir para o destaque ${index + 1}: ${escapeHtml(slide.title)}"
                        data-banner-dot="${index}"
                    ></button>
                `
            )
            .join('');

        section.hidden = false;
        section.innerHTML = `
            <div class="container">
                <div class="banner-viewport" id="bannerViewport" tabindex="0">
                    <div class="banner-track">${slidesHtml}</div>
                    ${
                        slides.length > 1
                            ? `
                                <div class="banner-controls">
                                    <button
                                        type="button"
                                        class="banner-btn banner-btn-prev"
                                        id="bannerPrev"
                                        aria-label="Destaque anterior"
                                    >
                                        <i class="fa-solid fa-chevron-left" aria-hidden="true"></i>
                                    </button>
                                    <button
                                        type="button"
                                        class="banner-btn banner-btn-next"
                                        id="bannerNext"
                                        aria-label="Próximo destaque"
                                    >
                                        <i class="fa-solid fa-chevron-right" aria-hidden="true"></i>
                                    </button>
                                </div>
                                <div class="banner-indicators" role="tablist" aria-label="Selecionar destaque">
                                    ${indicatorsHtml}
                                </div>
                            `
                            : ''
                    }
                </div>
            </div>
        `;

        if (slides.length <= 1) return;

        let currentIndex = 0;
        let timerId = null;

        const viewport = document.getElementById('bannerViewport');
        const slideEls = section.querySelectorAll('.banner-slide');
        const dotEls = section.querySelectorAll('.banner-indicator');
        const prevBtn = document.getElementById('bannerPrev');
        const nextBtn = document.getElementById('bannerNext');

        function goToSlide(targetIdx) {
            currentIndex = ((targetIdx % slideEls.length) + slideEls.length) % slideEls.length;
            slideEls.forEach((el, idx) => {
                const active = idx === currentIndex;
                el.classList.toggle('is-active', active);
                el.setAttribute('aria-hidden', String(!active));
            });
            dotEls.forEach((dot, idx) => {
                const active = idx === currentIndex;
                dot.classList.toggle('is-active', active);
                dot.setAttribute('aria-selected', String(active));
            });
        }

        const prefersReduced =
            window.matchMedia && window.matchMedia('(prefers-reduced-motion: reduce)').matches;

        function startAutoplay() {
            if (prefersReduced || timerId !== null || document.hidden) return;
            timerId = window.setInterval(() => {
                goToSlide(getNextSlideIndex(currentIndex, slideEls.length, 1));
            }, autoplayMs);
        }

        function stopAutoplay() {
            if (timerId !== null) {
                window.clearInterval(timerId);
                timerId = null;
            }
        }

        function restartAutoplay() {
            stopAutoplay();
            startAutoplay();
        }

        if (prevBtn) {
            prevBtn.addEventListener('click', () => {
                goToSlide(getNextSlideIndex(currentIndex, slideEls.length, -1));
                restartAutoplay();
            });
        }

        if (nextBtn) {
            nextBtn.addEventListener('click', () => {
                goToSlide(getNextSlideIndex(currentIndex, slideEls.length, 1));
                restartAutoplay();
            });
        }

        dotEls.forEach((dot) => {
            dot.addEventListener('click', () => {
                const idx = Number(dot.getAttribute('data-banner-dot'));
                if (Number.isInteger(idx)) {
                    goToSlide(idx);
                    restartAutoplay();
                }
            });
        });

        section.addEventListener('mouseenter', stopAutoplay);
        section.addEventListener('mouseleave', startAutoplay);
        section.addEventListener('focusin', stopAutoplay);
        section.addEventListener('focusout', startAutoplay);

        document.addEventListener('visibilitychange', () => {
            if (document.hidden) {
                stopAutoplay();
            } else {
                startAutoplay();
            }
        });

        if (viewport) {
            viewport.addEventListener('keydown', (event) => {
                if (event.key === 'ArrowRight') {
                    event.preventDefault();
                    goToSlide(getNextSlideIndex(currentIndex, slideEls.length, 1));
                    restartAutoplay();
                } else if (event.key === 'ArrowLeft') {
                    event.preventDefault();
                    goToSlide(getNextSlideIndex(currentIndex, slideEls.length, -1));
                    restartAutoplay();
                } else if (event.key === 'Home') {
                    event.preventDefault();
                    goToSlide(0);
                    restartAutoplay();
                } else if (event.key === 'End') {
                    event.preventDefault();
                    goToSlide(slideEls.length - 1);
                    restartAutoplay();
                }
            });

            // Swipe horizontal mobile sem interferir no scroll vertical
            let touchStartX = 0;
            let touchStartY = 0;
            let trackingTouch = false;

            viewport.addEventListener(
                'touchstart',
                (event) => {
                    if (!event.touches || event.touches.length !== 1) return;
                    touchStartX = event.touches[0].clientX;
                    touchStartY = event.touches[0].clientY;
                    trackingTouch = true;
                    stopAutoplay();
                },
                { passive: true }
            );

            viewport.addEventListener(
                'touchend',
                (event) => {
                    if (!trackingTouch || !event.changedTouches || event.changedTouches.length === 0) {
                        return;
                    }
                    trackingTouch = false;
                    const deltaX = event.changedTouches[0].clientX - touchStartX;
                    const deltaY = event.changedTouches[0].clientY - touchStartY;

                    if (
                        Math.abs(deltaX) >= SWIPE_THRESHOLD_PX &&
                        Math.abs(deltaX) > Math.abs(deltaY)
                    ) {
                        const dir = deltaX < 0 ? 1 : -1;
                        goToSlide(getNextSlideIndex(currentIndex, slideEls.length, dir));
                    }
                    startAutoplay();
                },
                { passive: true }
            );
        }

        startAutoplay();
    }

    async function bootstrapBanner() {
        const section = document.getElementById('home-banner');
        if (!section) return;

        const basePath = detectBasePath();
        try {
            const response = await fetch(resolveAssetPath(basePath, 'data/banners.json'));
            if (!response.ok) throw new Error(`HTTP ${response.status}`);
            const raw = await response.json();
            const config = normalizeBannerConfig(raw);
            const activeSlides = getActiveBanners(config.slides);
            renderCarousel(section, activeSlides, config.autoplayMs, basePath);
        } catch (_err) {
            section.hidden = true;
        }
    }

    if (document.readyState === 'loading') {
        document.addEventListener('DOMContentLoaded', bootstrapBanner);
    } else {
        bootstrapBanner();
    }
})(typeof window !== 'undefined' ? window : globalThis);
