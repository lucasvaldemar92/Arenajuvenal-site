/**
 * Configurações públicas centralizadas do Portal Institucional Arena Juvenal.
 * Nunca insira segredos, tokens, IPs internos ou dados privados aqui.
 */
(function initSiteConfig(global) {
    'use strict';

    global.SITE_CONFIG = Object.freeze({
        brandName: 'Arena Juvenal',
        siteUrl: 'https://arenajuvenal.com.br',
        cardapioUrl: 'https://cardapio.arenajuvenal.com.br',
        sistemaUrl: 'https://sistema.arenajuvenal.com.br',
        apiBaseUrl: 'https://sistema.arenajuvenal.com.br/api',
        chatApiEnabled: false,
        chatEndpoint: '/chats/public',
        whatsappNumber: '5500900000000',
        whatsappDisplay: '(00) 9 0000-0000',
        address: 'Av. dos Campeões, 1000 — Centro',
        openingHours: 'Segunda a Domingo, das 08h às 23h',
        social: Object.freeze({
            instagram: 'https://instagram.com/seuinstagram',
            facebook: 'https://facebook.com/suaarena',
            tiktok: 'https://tiktok.com/@seuinstagram'
        })
    });
})(window);
