
(() => {
  // ==========================================
  // SUGUIAJAPÓN - FUNCIONES PRINCIPALES
  // ==========================================

  // MENÚ MÓVIL
  const menuButton = document.querySelector('.menu-toggle');
  const nav = document.querySelector('.main-nav');

  menuButton?.addEventListener('click', () => {
    const open = menuButton.getAttribute('aria-expanded') !== 'true';

    menuButton.setAttribute('aria-expanded', String(open));
    nav?.classList.toggle('open', open);
  });

  nav?.querySelectorAll('a').forEach(link => {
    link.addEventListener('click', () => {
      nav.classList.remove('open');
      menuButton?.setAttribute('aria-expanded', 'false');
    });
  });


  // ANIMACIONES AL DESPLAZARSE
  if ('IntersectionObserver' in window) {
    const revealObserver = new IntersectionObserver(entries => {
      entries.forEach(entry => {
        if (entry.isIntersecting) {
          entry.target.classList.add('is-visible');
          revealObserver.unobserve(entry.target);
        }
      });
    }, { threshold: 0.12 });

    document.querySelectorAll('.reveal').forEach(el => {
      revealObserver.observe(el);
    });
  } else {
    document.querySelectorAll('.reveal').forEach(el => {
      el.classList.add('is-visible');
    });
  }


  // CARRUSEL DE DESTINOS
  const carousel = document.querySelector('.destination-carousel');
  const track = document.querySelector('.destination-track');
  const slides = [...document.querySelectorAll('.destination-slide')];
  const progress = document.querySelector('.carousel-progress span');

  let index = 0;
  let timer;
  let startX = 0;

  if (carousel && track && slides.length > 0) {

    const maxIndex = () => {
      const slideWidth = slides[0].getBoundingClientRect().width + 18;

      return Math.max(
        0,
        slides.length - Math.floor(carousel.clientWidth / slideWidth)
      );
    };

    function moveTo(next) {
      const max = maxIndex();

      index = next < 0 ? max : next > max ? 0 : next;

      const step = slides[0].getBoundingClientRect().width + 18;

      track.style.transform = `translateX(${-index * step}px)`;

      if (progress) {
        progress.style.width = `${((index + 1) / (max + 1)) * 100}%`;
      }
    }

    function stopAuto() {
      clearInterval(timer);
    }

    function startAuto() {
      stopAuto();

      if (
        !window.matchMedia('(prefers-reduced-motion: reduce)').matches &&
        maxIndex() > 0
      ) {
        timer = setInterval(() => moveTo(index + 1), 4500);
      }
    }

    document.querySelector('.carousel-btn.prev')?.addEventListener('click', () => {
      moveTo(index - 1);
      startAuto();
    });

    document.querySelector('.carousel-btn.next')?.addEventListener('click', () => {
      moveTo(index + 1);
      startAuto();
    });

    carousel.addEventListener('mouseenter', stopAuto);
    carousel.addEventListener('mouseleave', startAuto);
    carousel.addEventListener('focusin', stopAuto);
    carousel.addEventListener('focusout', startAuto);

    carousel.addEventListener('touchstart', event => {
      startX = event.touches[0].clientX;
      stopAuto();
    }, { passive: true });

    carousel.addEventListener('touchend', event => {
      const delta = event.changedTouches[0].clientX - startX;

      if (Math.abs(delta) > 45) {
        moveTo(index + (delta < 0 ? 1 : -1));
      }

      startAuto();
    }, { passive: true });

    window.addEventListener('resize', () => moveTo(index));

    moveTo(0);
    startAuto();
  }


  // AÑO AUTOMÁTICO
  const year = document.getElementById('year');

  if (year) {
    year.textContent = new Date().getFullYear();
  }


  // ==========================================
  // FORMULARIO DE COTIZACIONES
  // SUPABASE + RESEND
  // ==========================================

  const form = document.getElementById('lead-form');
  const status = document.getElementById('form-status');

  form?.addEventListener('submit', async event => {
    event.preventDefault();

    if (!form.reportValidity()) return;

    const button = form.querySelector('button[type="submit"]');

    if (!button || button.disabled) return;

    const data = Object.fromEntries(
      new FormData(form).entries()
    );

    const cfg = window.APP_CONFIG || {};

    // Comprobar configuración de Supabase
    if (!cfg.supabaseUrl || !cfg.supabaseAnonKey) {
      status.textContent =
        'El servicio de cotizaciones todavía no está configurado. Inténtalo más tarde.';

      console.error('Falta configurar Supabase en js/config.js');
      return;
    }

    const endpoint =
      `${cfg.supabaseUrl.replace(/\/$/, '')}/functions/v1/enviar-cotizacion`;

    // Evitar envíos repetidos mientras se procesa
    button.disabled = true;
    button.style.opacity = '0.65';
    button.dataset.originalText = button.textContent;
    button.textContent = 'Enviando solicitud...';

    status.textContent = 'Estamos enviando tu solicitud. Espera un momento.';

    try {

      const response = await fetch(endpoint, {
        method: 'POST',

        headers: {
          'Content-Type': 'application/json',
          'apikey': cfg.supabaseAnonKey,
          'Authorization': `Bearer ${cfg.supabaseAnonKey}`
        },

        body: JSON.stringify({
          name: data.name,
          email: data.email,
          country: data.country || '',
          travel_date: data.travel_date || '',
          tour: data.tour || '',
          message: data.message || ''
        })
      });

      const result = await response.json();

      // Error HTTP o respuesta inesperada
      if (!response.ok) {
        throw new Error(
          result.error || 'No pudimos procesar tu solicitud.'
        );
      }

      if (!result.success || !result.saved) {
        throw new Error(
          result.error || 'No pudimos registrar tu solicitud.'
        );
      }

      // La solicitud quedó guardada, aunque el correo falle
      if (!result.emailSent) {
        status.textContent =
          'Tu solicitud quedó registrada correctamente, pero tuvimos un problema enviando la notificación.';

        form.reset();

        console.warn('Solicitud guardada; correo no enviado.');
        return;
      }

      // Envío completamente exitoso
      status.textContent =
        '¡Gracias por contactar a SuGuiaJapón! Tu solicitud fue enviada correctamente. Pronto nos pondremos en contacto contigo.';

      form.reset();

    } catch (error) {

      console.error('Error al enviar cotización:', error);

      status.textContent =
        error.message ||
        'No pudimos enviar tu solicitud. Inténtalo nuevamente más tarde.';

    } finally {

      button.disabled = false;
      button.style.opacity = '1';
      button.textContent = 'Solicitar información ↗';

    }

  });

})();
