/**
 * Lógica do formulário de agendamentos da Arena Juvenal.
 * Valida data/horário/quadra e gera mensagem formatada para WhatsApp
 * com fallback inline caso o navegador bloqueie popups.
 */
(function initBookingForm() {
    'use strict';

    const form = document.getElementById('bookingForm');
    if (!form) return;

    const nameInput = document.getElementById('bookingName');
    const courtSelect = document.getElementById('bookingCourt');
    const dateInput = document.getElementById('bookingDate');
    const timeSelect = document.getElementById('bookingTime');
    const notesInput = document.getElementById('bookingNotes');
    const feedbackBox = document.getElementById('bookingFeedback');

    const config = window.SITE_CONFIG || { whatsappNumber: '5500900000000' };

    function getTodayISO() {
        const now = new Date();
        const year = now.getFullYear();
        const month = String(now.getMonth() + 1).padStart(2, '0');
        const day = String(now.getDate()).padStart(2, '0');
        return `${year}-${month}-${day}`;
    }

    function formatDateBR(isoDate) {
        const parts = isoDate.split('-');
        if (parts.length !== 3) return isoDate;
        return `${parts[2]}/${parts[1]}/${parts[0]}`;
    }

    if (dateInput) {
        dateInput.min = getTodayISO();
    }

    function showFeedback(type, messageHtml) {
        if (!feedbackBox) return;
        feedbackBox.className = `booking-feedback is-visible is-${type}`;
        feedbackBox.innerHTML = messageHtml;
    }

    form.addEventListener('submit', (event) => {
        event.preventDefault();

        const nome = nameInput ? nameInput.value.trim() : '';
        const quadra = courtSelect ? courtSelect.value : '';
        const dataIso = dateInput ? dateInput.value : '';
        const horario = timeSelect ? timeSelect.value : '';
        const observacoes = notesInput ? notesInput.value.trim() : '';

        if (!nome || !quadra || !dataIso || !horario) {
            showFeedback(
                'error',
                '<p><i class="fa-solid fa-circle-exclamation" aria-hidden="true"></i> Preencha seu nome, a quadra, a data e o horário desejado.</p>'
            );
            return;
        }

        const todayIso = getTodayISO();
        if (dataIso < todayIso) {
            showFeedback(
                'error',
                '<p><i class="fa-solid fa-circle-exclamation" aria-hidden="true"></i> Selecione uma data igual ou posterior a hoje.</p>'
            );
            return;
        }

        const dataBr = formatDateBR(dataIso);
        const linhas = [
            'Olá, Arena Juvenal! Gostaria de verificar disponibilidade para agendamento:',
            '',
            `*Nome:* ${nome}`,
            `*Quadra:* ${quadra}`,
            `*Data:* ${dataBr}`,
            `*Horário:* ${horario}`
        ];

        if (observacoes) {
            linhas.push(`*Observações:* ${observacoes}`);
        }

        const whatsappUrl = `https://wa.me/${config.whatsappNumber}?text=${encodeURIComponent(linhas.join('\n'))}`;

        const popup = window.open(whatsappUrl, '_blank', 'noopener,noreferrer');
        const popupNote = popup
            ? 'Abrimos o WhatsApp em uma nova aba com sua solicitação pronta.'
            : 'Caso o navegador tenha bloqueado a nova aba, clique no botão abaixo para enviar sua solicitação.';

        showFeedback(
            'success',
            `
                <p>
                    <i class="fa-solid fa-circle-check" aria-hidden="true"></i>
                    <strong>Solicitação pronta!</strong> ${popupNote}
                </p>
                <a href="${whatsappUrl}" target="_blank" rel="noopener noreferrer" class="btn btn-primary btn-sm">
                    <i class="fa-brands fa-whatsapp" aria-hidden="true"></i>
                    Enviar no WhatsApp
                </a>
            `
        );
    });
})();
