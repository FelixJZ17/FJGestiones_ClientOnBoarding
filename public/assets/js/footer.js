(function () {
    'use strict';

    function render(target) {
        if (!target) return;
        var root = document.body.dataset.siteRoot || './';
        var link = function (file) { return root + file; };

        target.innerHTML =
            '<footer class="site-footer no-print">' +
                '<div class="site-footer-inner">' +
                    '<div class="site-footer-col">' +
                        '<span class="site-footer-brand">FJ Gestiones</span>' +
                        '<p class="site-footer-text">Asesoría fiscal, contable y laboral para empresas, autónomos y particulares.</p>' +
                    '</div>' +
                    '<nav class="site-footer-col" aria-label="Navegación del pie">' +
                        '<span class="site-footer-heading">Navegación</span>' +
                        '<div class="site-footer-links">' +
                            '<a href="' + link('index.html') + '">Inicio</a>' +
                            '<a href="' + link('servicios.html') + '">Servicios</a>' +
                            '<a href="' + link('blog-index.html') + '">Blog</a>' +
                            '<a href="' + link('presupuesto.html') + '">Presupuesto</a>' +
                            '<a href="' + link('sobre-mi.html') + '">Sobre mí</a>' +
                        '</div>' +
                    '</nav>' +
                    '<div class="site-footer-col">' +
                        '<span class="site-footer-heading">Información y contacto</span>' +
                        '<div class="site-footer-links">' +
                            '<a href="' + link('contacto.html') + '">Contacto</a>' +
                            '<a href="' + link('rgpd.html') + '">RGPD</a>' +
                            '<span>Horario de atención habitual: de lunes a domingo de 8:00–14:00</span>' +
                            '<span>Version 1.00</span>' +
                        '</div>' +
                    '</div>' +
                '</div>' +
            '</footer>';
    }

    function renderClientSessionStatus() {
        var header = document.querySelector('#site-header header, body > header, header');
        if (!header || header.querySelector('#client-session-status')) return;

        var status = document.createElement('div');
        status.id = 'client-session-status';
        status.className = 'hidden border-t border-teal-500/20 bg-navy-800/80';
        status.setAttribute('role', 'status');
        status.setAttribute('aria-label', 'Sesión activa del área PRO');
        status.innerHTML =
            '<div class="mx-auto flex max-w-7xl px-4 py-2 sm:px-6 lg:px-8">' +
                '<span class="inline-flex flex-wrap items-center gap-x-1.5 gap-y-1 rounded-full border border-teal-400/25 bg-teal-400/10 px-3 py-1 text-xs text-teal-100">' +
                    '<i class="fa-solid fa-circle-check text-teal-300" aria-hidden="true"></i>' +
                    '<span>Área PRO activa:</span>' +
                    '<strong id="client-session-username" class="font-bold"></strong>' +
                '</span>' +
            '</div>';
        header.appendChild(status);

        fetch('/api/cliente/me', { credentials: 'same-origin', cache: 'no-store' })
            .then(function (response) {
                if (!response.ok) return null;
                return response.json();
            })
            .then(function (payload) {
                if (!payload || !payload.username) return;
                document.getElementById('client-session-username').textContent = payload.username;
                status.classList.remove('hidden');
            })
            .catch(function () {
                /* Mantiene oculta la franja si no se puede comprobar la sesión. */
            });
    }

    window.FJFooter = { render: render };
    render(document.getElementById('site-footer'));
    renderClientSessionStatus();
})();
