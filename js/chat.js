/**
 * Widget Flutuante de Atendimento e Dúvidas — Portal Arena Juvenal.
 * - Opções rápidas e busca por palavras-chave em data/faq.json (normalização de acentos + tolerância simples)
 * - Escape HTML obrigatório (prevenção XSS) e validação de URLs
 * - Fallback direto para WhatsApp levando o contexto da dúvida
 * - Camada desacoplada pronta para BotArena API tratando HTTP 503 (CHAT_MODULE_ENABLED=false) graciosamente
 */
(function initArenaChat(root) {
    'use strict';

    const DEFAULT_TIMEOUT_MS = 4000;

    function escapeHtml(value) {
        return String(value == null ? '' : value)
            .replace(/&/g, '&amp;')
            .replace(/</g, '&lt;')
            .replace(/>/g, '&gt;')
            .replace(/"/g, '&quot;')
            .replace(/'/g, '&#39;');
    }

    function normalizeText(text) {
        return String(text == null ? '' : text)
            .normalize('NFD')
            .replace(/[\u0300-\u036f]/g, '')
            .toLowerCase()
            .replace(/[^a-z0-9\s]/g, ' ')
            .replace(/\s+/g, ' ')
            .trim();
    }

    function sanitizeUrl(rawUrl) {
        if (typeof rawUrl !== 'string') return null;
        const trimmed = rawUrl.trim();
        if (!trimmed) return null;

        if (
            trimmed.startsWith('./') ||
            trimmed.startsWith('../') ||
            trimmed.startsWith('/') ||
            trimmed.startsWith('#') ||
            /^[a-z0-9_-]+\//i.test(trimmed)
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

    function findFaqMatch(query, items) {
        if (!Array.isArray(items) || items.length === 0) return null;
        const normalizedQuery = normalizeText(query);
        if (!normalizedQuery) return null;

        const queryTokens = normalizedQuery.split(' ').filter((token) => token.length >= 2);
        if (queryTokens.length === 0) return null;

        let bestItem = null;
        let bestScore = 0;

        items.forEach((item) => {
            if (!item || typeof item !== 'object') return;
            const keywords = Array.isArray(item.keywords) ? item.keywords : [];
            const labelTokens = normalizeText(item.label).split(' ').filter(Boolean);
            const allTerms = [...keywords.map(normalizeText), ...labelTokens].filter(Boolean);

            let score = 0;
            queryTokens.forEach((qToken) => {
                for (let i = 0; i < allTerms.length; i += 1) {
                    const term = allTerms[i];
                    if (term === qToken) {
                        score += 3;
                        break;
                    }
                    if (
                        qToken.length >= 4 &&
                        term.length >= 4 &&
                        (term.startsWith(qToken) || qToken.startsWith(term) || term.includes(qToken))
                    ) {
                        score += 2;
                        break;
                    }
                }
            });

            if (score > bestScore) {
                bestScore = score;
                bestItem = item;
            }
        });

        return bestScore >= 2 ? bestItem : null;
    }

    function buildWhatsAppFallbackUrl(whatsappNumber, userQuestion) {
        const cleanNumber =
            String(whatsappNumber || '5500900000000').replace(/\D/g, '') || '5500900000000';
        const context = String(userQuestion || '').trim();
        const text = context
            ? `Olá, Arena Juvenal! Vim pelo chat do site com a seguinte dúvida: ${context}`
            : 'Olá, Arena Juvenal! Vim pelo chat do site e gostaria de tirar uma dúvida.';
        return `https://wa.me/${cleanNumber}?text=${encodeURIComponent(text)}`;
    }

    async function queryBotArenaChat(message, options) {
        const opts = options || {};
        const apiBaseUrl = opts.apiBaseUrl;
        const chatEndpoint = opts.chatEndpoint || '/chats/public';
        const page = opts.page || 'home';
        const timeoutMs = opts.timeoutMs || DEFAULT_TIMEOUT_MS;
        const fetchImpl = opts.fetchImpl || (typeof fetch === 'function' ? fetch : null);

        if (opts.botArenaClient && typeof opts.botArenaClient.sendChatMessage === 'function') {
            try {
                const res = await opts.botArenaClient.sendChatMessage({ message, page });
                if (res && typeof res.reply === 'string' && res.reply.trim()) {
                    return { available: true, status: 200, reply: res.reply.trim(), source: 'botarena' };
                }
                return { available: false, status: (res && res.status) || 503 };
            } catch (_err) {
                return { available: false, status: 0 };
            }
        }

        if (!apiBaseUrl || !fetchImpl) {
            return { available: false, status: 0 };
        }

        const url = `${String(apiBaseUrl).replace(/\/$/, '')}/${String(chatEndpoint).replace(/^\//, '')}`;
        const controller = typeof AbortController !== 'undefined' ? new AbortController() : null;
        const timer =
            controller && typeof setTimeout === 'function'
                ? setTimeout(() => controller.abort(), timeoutMs)
                : null;

        try {
            const response = await fetchImpl(url, {
                method: 'POST',
                headers: { 'Content-Type': 'application/json' },
                body: JSON.stringify({ message, page }),
                signal: controller ? controller.signal : undefined
            });

            if (timer) clearTimeout(timer);

            if (response.status === 503 || !response.ok) {
                return { available: false, status: response.status };
            }

            const data = await response.json();
            if (data && typeof data.reply === 'string' && data.reply.trim()) {
                return { available: true, status: response.status, reply: data.reply.trim(), source: 'botarena' };
            }

            return { available: false, status: response.status };
        } catch (_err) {
            if (timer) clearTimeout(timer);
            return { available: false, status: 0 };
        }
    }

    async function resolveReply(message, faqData, options) {
        const opts = options || {};
        const config = opts.config || {};
        const faq = faqData && typeof faqData === 'object' ? faqData : { items: [] };

        if (config.chatApiEnabled === true) {
            const remote = await queryBotArenaChat(message, {
                apiBaseUrl: config.apiBaseUrl,
                chatEndpoint: config.chatEndpoint,
                page: opts.page,
                fetchImpl: opts.fetchImpl,
                botArenaClient: opts.botArenaClient
            });
            if (remote.available && remote.reply) {
                return {
                    source: 'botarena',
                    text: remote.reply,
                    cta: null,
                    matched: true
                };
            }
        }

        const matched = findFaqMatch(message, faq.items || []);
        if (matched) {
            return {
                source: 'faq',
                text: matched.answer,
                cta: matched.cta || null,
                matched: true,
                itemId: matched.id
            };
        }

        return {
            source: 'fallback',
            text:
                faq.fallbackMessage ||
                'Não encontrei uma resposta exata para essa dúvida, mas nossa equipe responde rapidinho no WhatsApp!',
            cta: null,
            matched: false
        };
    }

    const ArenaChatAPI = {
        escapeHtml,
        normalizeText,
        sanitizeUrl,
        resolveAssetPath,
        findFaqMatch,
        buildWhatsAppFallbackUrl,
        queryBotArenaChat,
        resolveReply
    };

    if (typeof module !== 'undefined' && module.exports) {
        module.exports = ArenaChatAPI;
    }

    if (typeof window === 'undefined' || typeof document === 'undefined') {
        return;
    }

    root.ArenaChat = ArenaChatAPI;

    function detectBasePath() {
        const attr = document.body ? document.body.getAttribute('data-base-path') : null;
        if (attr) return normalizeBasePath(attr);
        return window.location.pathname.includes('/pages/') ? '../' : './';
    }

    function detectPageKey() {
        return (document.body && document.body.getAttribute('data-page')) || 'home';
    }

    function renderCtaHtml(cta, basePath) {
        if (!cta || !cta.href || !cta.label) return '';
        const safeHref = sanitizeUrl(cta.href);
        if (!safeHref) return '';
        const isExternal = cta.external === true || /^https?:\/\//i.test(safeHref);
        const resolvedHref = isExternal || safeHref.startsWith('#') || safeHref.startsWith('/')
            ? safeHref
            : resolveAssetPath(basePath, safeHref);
        const extAttrs = isExternal ? ' target="_blank" rel="noopener noreferrer"' : '';
        const downloadAttr = cta.download ? ` download="${escapeHtml(cta.download)}"` : '';
        return `
            <a href="${escapeHtml(resolvedHref)}" class="chat-msg-cta"${extAttrs}${downloadAttr}>
                ${escapeHtml(cta.label)}
                <i class="fa-solid fa-arrow-right" aria-hidden="true"></i>
            </a>
        `;
    }

    function mountChatWidget(faqData, basePath) {
        if (document.getElementById('chatLauncher')) return;

        const config = window.SITE_CONFIG || {
            whatsappNumber: '5500900000000',
            apiBaseUrl: 'https://sistema.arenajuvenal.com.br/api',
            chatApiEnabled: false,
            chatEndpoint: '/chats/public'
        };
        const pageKey = detectPageKey();
        const logoSrc = resolveAssetPath(basePath, 'assets/logo-arena.png');

        const quickItems = (faqData.items || []).filter((item) => item && item.quickAction !== false);
        const quickActionsHtml = quickItems
            .map(
                (item) => `
                    <button type="button" class="chat-quick-btn" data-faq-id="${escapeHtml(item.id)}">
                        ${escapeHtml(item.label)}
                    </button>
                `
            )
            .join('');

        const launcher = document.createElement('button');
        launcher.type = 'button';
        launcher.id = 'chatLauncher';
        launcher.className = 'chat-launcher';
        launcher.setAttribute('aria-label', 'Abrir chat de dúvidas da Arena Juvenal');
        launcher.setAttribute('aria-expanded', 'false');
        launcher.setAttribute('aria-controls', 'chatPanel');
        launcher.innerHTML = '<i class="fa-solid fa-comments" aria-hidden="true"></i>';

        const panel = document.createElement('section');
        panel.id = 'chatPanel';
        panel.className = 'chat-panel';
        panel.setAttribute('role', 'dialog');
        panel.setAttribute('aria-label', 'Assistente de dúvidas Arena Juvenal');
        panel.hidden = true;

        panel.innerHTML = `
            <header class="chat-header">
                <div class="chat-header-brand">
                    <img src="${escapeHtml(logoSrc)}" alt="Arena Juvenal" width="32" height="32" class="chat-header-logo">
                    <div>
                        <strong>Atendimento Arena</strong>
                        <span>Respostas rápidas</span>
                    </div>
                </div>
                <button type="button" id="chatClose" class="chat-close" aria-label="Fechar chat de dúvidas">
                    <i class="fa-solid fa-xmark" aria-hidden="true"></i>
                </button>
            </header>

            <div class="chat-messages" id="chatMessages" aria-live="polite"></div>

            <div class="chat-quick-actions" id="chatQuickActions" aria-label="Tópicos frequentes">
                ${quickActionsHtml}
            </div>

            <form class="chat-form" id="chatForm" autocomplete="off">
                <label for="chatInput" class="sr-only">Digite sua dúvida</label>
                <input
                    type="text"
                    id="chatInput"
                    class="chat-input"
                    placeholder="Digite sua dúvida (ex.: horários, cardápio)..."
                    maxlength="200"
                    required
                >
                <button type="submit" class="chat-send" aria-label="Enviar dúvida">
                    <i class="fa-solid fa-paper-plane" aria-hidden="true"></i>
                </button>
            </form>
        `;

        document.body.appendChild(launcher);
        document.body.appendChild(panel);

        const messagesEl = document.getElementById('chatMessages');
        const closeBtn = document.getElementById('chatClose');
        const formEl = document.getElementById('chatForm');
        const inputEl = document.getElementById('chatInput');
        const quickContainer = document.getElementById('chatQuickActions');

        function appendMessage(role, text, extraHtml) {
            if (!messagesEl) return;
            const bubble = document.createElement('div');
            bubble.className = `chat-msg chat-msg-${role}`;
            bubble.innerHTML = `<p>${escapeHtml(text)}</p>${extraHtml || ''}`;
            messagesEl.appendChild(bubble);
            messagesEl.scrollTop = messagesEl.scrollHeight;
        }

        appendMessage(
            'bot',
            faqData.welcomeMessage ||
                'Olá! Sou o assistente da Arena Juvenal. Escolha uma opção ou digite sua dúvida:'
        );

        function setOpen(open) {
            panel.hidden = !open;
            panel.classList.toggle('is-open', open);
            launcher.setAttribute('aria-expanded', String(open));
            launcher.setAttribute(
                'aria-label',
                open ? 'Fechar chat de dúvidas da Arena Juvenal' : 'Abrir chat de dúvidas da Arena Juvenal'
            );
            const icon = launcher.querySelector('i');
            if (icon) {
                icon.className = open ? 'fa-solid fa-xmark' : 'fa-solid fa-comments';
            }
            if (open && inputEl) {
                inputEl.focus();
            }
        }

        async function handleUserQuery(queryText) {
            const cleanQuery = String(queryText || '').trim();
            if (!cleanQuery) return;

            appendMessage('user', cleanQuery);

            const reply = await resolveReply(cleanQuery, faqData, {
                config,
                page: pageKey,
                botArenaClient: window.BotArenaApi || null
            });

            const waUrl = buildWhatsAppFallbackUrl(config.whatsappNumber, cleanQuery);
            const ctaHtml = renderCtaHtml(reply.cta, basePath);
            const waHtml = `
                <a href="${escapeHtml(waUrl)}" target="_blank" rel="noopener noreferrer" class="chat-msg-wa">
                    <i class="fa-brands fa-whatsapp" aria-hidden="true"></i>
                    Falar no WhatsApp
                </a>
            `;

            appendMessage('bot', reply.text, `<div class="chat-msg-actions">${ctaHtml}${waHtml}</div>`);
        }

        launcher.addEventListener('click', () => {
            setOpen(panel.hidden);
        });

        if (closeBtn) {
            closeBtn.addEventListener('click', () => {
                setOpen(false);
                launcher.focus();
            });
        }

        document.addEventListener('keydown', (event) => {
            if (event.key === 'Escape' && !panel.hidden) {
                setOpen(false);
                launcher.focus();
            }
        });

        if (quickContainer) {
            quickContainer.addEventListener('click', (event) => {
                const btn = event.target instanceof Element ? event.target.closest('.chat-quick-btn') : null;
                if (!btn) return;
                const faqId = btn.getAttribute('data-faq-id');
                const item = (faqData.items || []).find((entry) => entry.id === faqId);
                if (!item) return;

                appendMessage('user', item.label);
                const waUrl = buildWhatsAppFallbackUrl(config.whatsappNumber, item.label);
                const ctaHtml = renderCtaHtml(item.cta, basePath);
                const waHtml = `
                    <a href="${escapeHtml(waUrl)}" target="_blank" rel="noopener noreferrer" class="chat-msg-wa">
                        <i class="fa-brands fa-whatsapp" aria-hidden="true"></i>
                        Falar no WhatsApp
                    </a>
                `;
                appendMessage('bot', item.answer, `<div class="chat-msg-actions">${ctaHtml}${waHtml}</div>`);
            });
        }

        if (formEl && inputEl) {
            formEl.addEventListener('submit', (event) => {
                event.preventDefault();
                const value = inputEl.value.trim();
                if (!value) return;
                inputEl.value = '';
                handleUserQuery(value);
            });
        }
    }

    async function bootstrapChat() {
        const basePath = detectBasePath();
        let faqData = {
            welcomeMessage: 'Olá! Como podemos te ajudar na Arena Juvenal?',
            fallbackMessage: 'Fale com nossa equipe no WhatsApp para atendimento rápido!',
            items: []
        };

        try {
            const response = await fetch(resolveAssetPath(basePath, 'data/faq.json'));
            if (response.ok) {
                faqData = await response.json();
            }
        } catch (_err) {
            // Mantém fallback gracioso caso o JSON não carregue
        }

        mountChatWidget(faqData, basePath);
    }

    if (document.readyState === 'loading') {
        document.addEventListener('DOMContentLoaded', bootstrapChat);
    } else {
        bootstrapChat();
    }
})(typeof window !== 'undefined' ? window : globalThis);
