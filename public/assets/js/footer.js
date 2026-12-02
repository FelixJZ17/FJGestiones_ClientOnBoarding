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

    window.FJFooter = { render: render };
    render(document.getElementById('site-footer'));
})();
