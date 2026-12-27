/**
 * Layout compartilhado do Portal Arena Juvenal.
 * Injeta Navbar (desktop + mobile acessível), Footer com Área Restrita
 * e botão flutuante do WhatsApp em todas as páginas.
 */
(function initSharedLayout() {
    'use strict';

    const config = window.SITE_CONFIG || {
        brandName: 'Arena Juvenal',
        cardapioUrl: 'https://cardapio.arenajuvenal.com.br',
        sistemaUrl: 'https://sistema.arenajuvenal.com.br',
        whatsappNumber: '5500900000000',
        whatsappDisplay: '(00) 9 0000-0000',
        address: 'Av. dos Campeões, 1000 — Centro',
        openingHours: 'Segunda a Domingo, das 08h às 23h',
        social: {
            instagram: 'https://instagram.com/seuinstagram',
            facebook: 'https://facebook.com/suaarena',
            tiktok: 'https://tiktok.com/@seuinstagram'
        }
    };

    function getBasePath() {
        const attr = document.body ? document.body.getAttribute('data-base-path') : null;
        if (attr) {
            return attr.endsWith('/') ? attr : attr + '/';
        }
        return window.location.pathname.includes('/pages/') ? '../' : './';
    }

    function getCurrentPageKey() {
        const attr = document.body ? document.body.getAttribute('data-page') : null;
        if (attr) return attr;
        const path = window.location.pathname.toLowerCase();
        if (path.includes('agendamentos')) return 'agendamentos';
        if (path.includes('cardapio')) return 'cardapio';
        if (path.includes('eventos')) return 'eventos';
        if (path.includes('parceiros')) return 'parceiros';
        return 'home';
    }

    const basePath = getBasePath();
    const activePage = getCurrentPageKey();

    const navItems = [
        { key: 'home', label: 'Início', href: basePath + 'index.html' },
        { key: 'agendamentos', label: 'Agendamentos', href: basePath + 'pages/agendamentos.html' },
        { key: 'cardapio', label: 'Cardápio', href: basePath + 'pages/cardapio.html' },
        { key: 'eventos', label: 'Eventos', href: basePath + 'pages/eventos.html' },
        { key: 'parceiros', label: 'Parceiros', href: basePath + 'pages/parceiros.html' }
    ];

    function renderHeader() {
        const headerContainer = document.getElementById('site-header');
        if (!headerContainer) return;

        const linksHtml = navItems
            .map((item) => {
                const isActive = item.key === activePage;
                const activeClass = isActive ? ' active' : '';
                const ariaCurrent = isActive ? ' aria-current="page"' : '';
                return `<a href="${item.href}" class="nav-link${activeClass}"${ariaCurrent}>${item.label}</a>`;
            })
            .join('');

        headerContainer.innerHTML = `
            <nav class="navbar" id="navbar" aria-label="Navegação principal">
                <div class="nav-container">
                    <a href="${basePath}index.html" class="logo" aria-label="Arena Juvenal — Página inicial">
                        <img src="${basePath}assets/logo-arena.png" alt="Logo Arena Juvenal" class="brand-logo" width="40" height="40">
                        <span>ARENA <strong class="accent">JUVENAL</strong></span>
                    </a>

                    <button
                        type="button"
                        class="nav-toggle"
                        id="navToggle"
                        aria-label="Abrir menu de navegação"
                        aria-expanded="false"
                        aria-controls="navMenu"
                    >
                        <i class="fa-solid fa-bars" aria-hidden="true"></i>
                    </button>

                    <div class="nav-menu" id="navMenu">
                        <div class="nav-links">
                            ${linksHtml}
                        </div>
                        <a href="${basePath}pages/agendamentos.html" class="btn btn-primary btn-nav">
                            Agendar Agora
                        </a>
                    </div>
                </div>
            </nav>
        `;

        setupMobileMenu();
    }

    function setupMobileMenu() {
        const toggleBtn = document.getElementById('navToggle');
        const navMenu = document.getElementById('navMenu');
        if (!toggleBtn || !navMenu) return;

        const setOpen = (isOpen) => {
            navMenu.classList.toggle('is-open', isOpen);
            toggleBtn.setAttribute('aria-expanded', String(isOpen));
            toggleBtn.setAttribute(
                'aria-label',
                isOpen ? 'Fechar menu de navegação' : 'Abrir menu de navegação'
            );
            const icon = toggleBtn.querySelector('i');
            if (icon) {
                icon.className = isOpen ? 'fa-solid fa-xmark' : 'fa-solid fa-bars';
            }
        };

        toggleBtn.addEventListener('click', (event) => {
            event.stopPropagation();
            const isOpen = navMenu.classList.contains('is-open');
            setOpen(!isOpen);
        });

        navMenu.querySelectorAll('a').forEach((link) => {
            link.addEventListener('click', () => setOpen(false));
        });

        document.addEventListener('click', (event) => {
            if (!navMenu.classList.contains('is-open')) return;
            const target = event.target;
            if (target instanceof Node && !navMenu.contains(target) && !toggleBtn.contains(target)) {
                setOpen(false);
            }
        });

        document.addEventListener('keydown', (event) => {
            if (event.key === 'Escape' && navMenu.classList.contains('is-open')) {
                setOpen(false);
                toggleBtn.focus();
            }
        });
    }

    function renderFooter() {
        const footerContainer = document.getElementById('site-footer');
        if (!footerContainer) return;

        const year = new Date().getFullYear();
        const footerNavHtml = navItems
            .map((item) => `<li><a href="${item.href}">${item.label}</a></li>`)
            .join('');

        footerContainer.innerHTML = `
            <section id="site-sponsors-strip" class="sponsors-strip" aria-label="Patrocinadores oficiais" hidden></section>
            <footer class="site-footer">
                <div class="container footer-content">
                    <div class="footer-brand">
                        <h2>
                            <img src="${basePath}assets/logo-arena.png" alt="Logo Arena Juvenal" class="brand-logo brand-logo-sm" width="34" height="34">
                            ARENA <span class="accent">JUVENAL</span>
                        </h2>
                        <p>Gastronomia &amp; Esportes — Restaurante completo e quadras de areia.</p>
                        <ul class="footer-links" aria-label="Links rápidos">
                            ${footerNavHtml}
                        </ul>
                    </div>

                    <div class="footer-contact">
                        <h3>Contato &amp; Horários</h3>
                        <p><i class="fa-solid fa-location-dot" aria-hidden="true"></i> ${config.address}</p>
                        <p><i class="fa-brands fa-whatsapp" aria-hidden="true"></i> ${config.whatsappDisplay}</p>
                        <p><i class="fa-regular fa-clock" aria-hidden="true"></i> ${config.openingHours}</p>
                    </div>

                    <div class="footer-actions">
                        <h3>Ecossistema</h3>
                        <div class="footer-social">
                            <a href="${config.social.instagram}" target="_blank" rel="noopener noreferrer" aria-label="Instagram da Arena Juvenal">
                                <i class="fa-brands fa-instagram" aria-hidden="true"></i>
                            </a>
                            <a href="${config.social.facebook}" target="_blank" rel="noopener noreferrer" aria-label="Facebook da Arena Juvenal">
                                <i class="fa-brands fa-facebook-f" aria-hidden="true"></i>
                            </a>
                            <a href="${config.social.tiktok}" target="_blank" rel="noopener noreferrer" aria-label="TikTok da Arena Juvenal">
                                <i class="fa-brands fa-tiktok" aria-hidden="true"></i>
                            </a>
                        </div>
                        <a
                            href="${basePath}assets/cardapio-arena-juvenal.pdf"
                            download="Cardapio-Arena-Juvenal.pdf"
                            class="btn btn-secondary btn-sm footer-cta"
                        >
                            <i class="fa-solid fa-file-arrow-down" aria-hidden="true"></i>
                            Baixar Cardápio (PDF)
                        </a>
                    </div>
                </div>

                <div class="container footer-bottom">
                    <p>&copy; ${year} ${config.brandName}. Todos os direitos reservados.</p>
                    <a
                        href="${config.sistemaUrl}"
                        class="restricted-link"
                        target="_blank"
                        rel="noopener noreferrer"
                    >
                        <i class="fa-solid fa-lock" aria-hidden="true"></i>
                        Área Restrita
                    </a>
                </div>
            </footer>
        `;
    }

    function renderWhatsAppFloat() {
        if (document.querySelector('.whatsapp-float')) return;

        const waLink = document.createElement('a');
        waLink.href = `https://wa.me/${config.whatsappNumber}`;
        waLink.className = 'whatsapp-float';
        waLink.target = '_blank';
        waLink.rel = 'noopener noreferrer';
        waLink.title = 'Fale conosco no WhatsApp';
        waLink.setAttribute('aria-label', 'Fale conosco no WhatsApp');
        waLink.innerHTML = '<i class="fa-brands fa-whatsapp" aria-hidden="true"></i>';
        document.body.appendChild(waLink);
    }

    renderHeader();
    renderFooter();
    renderWhatsAppFloat();
})();
