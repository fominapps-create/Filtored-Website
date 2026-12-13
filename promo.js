// Site promos. Runs in <head> so promo styles apply before first paint.
// Dates are the visitor's local time; once a promo ends the site falls back on its own.
// - Sale (Black November, Nov 1 - Dec 1, 2026): 40% off yearly plans. Marks the page
//   .promo-active; the pricing page reads window.filtoredPromo and its countdown.
// - Winter (Dec 1, 2026 - Jan 1, 2027): themes launched in Filtored 4.0 and Winter is
//   free to claim in the app through Dec 31 (ThemePack.freeUntil in the app).
//   data-banner: the page holds the .promo-banner markup; it shows while the html has
//   .has-promo-banner, and its close button hides it for good on this browser.
//   data-popup: the themes popup, once per browser, a moment after load (keep it off
//   legal/contact/pricing pages). Never shown to someone who closed the banner.
//   A new campaign needs new storage keys so old dismissals don't hide it.
// - Winter season (Dec 1, 2026 - Jan 16, 2027): mild decor on every page with promo.js:
//   .season-winter (snow cap on the nav button) and light snowfall in the home hero.
(function () {
    var now = new Date();
    var end = new Date(2026, 11, 1);
    var saleActive = now >= new Date(2026, 10, 1) && now < end;
    var winterActive = now >= new Date(2026, 11, 1) && now < new Date(2027, 0, 1);
    var seasonActive = now >= new Date(2026, 11, 1) && now < new Date(2027, 0, 16);
    var BANNER_DISMISSED_KEY = 'filtored-banner-dismissed-winter-2026';
    var POPUP_SEEN_KEY = 'filtored-popup-seen-winter-2026';
    var PLAY_URL = 'https://play.google.com/store/apps/details?id=com.filtored.gallery';
    var root = document.documentElement;

    window.filtoredPromo = { active: saleActive, yearlyDiscount: 0.4, endsAt: end };

    function isStored(key) {
        try { return localStorage.getItem(key) === '1'; } catch (error) { return false; }
    }
    function store(key) {
        try { localStorage.setItem(key, '1'); } catch (error) { /* storage blocked: applies to this page only */ }
    }

    var script = document.currentScript;
    function optedIn(attribute) { return Boolean(script && script.hasAttribute(attribute)); }
    var bannerDismissed = isStored(BANNER_DISMISSED_KEY);
    var wantsBanner = winterActive && optedIn('data-banner') && !bannerDismissed;
    var wantsPopup = winterActive && optedIn('data-popup') && !bannerDismissed && !isStored(POPUP_SEEN_KEY);
    if (!saleActive && !wantsBanner && !wantsPopup && !seasonActive) return;

    if (saleActive) root.classList.add('promo-active');
    if (wantsBanner) root.classList.add('has-promo-banner');
    if (seasonActive) root.classList.add('season-winter');
    var scriptUrl = script ? script.src : window.location.href;

    var unitLabels = {
        en: ['d', 'h', 'm', 's'],
        ru: ['д', 'ч', 'м', 'с'],
        he: [' ימ׳', ' שע׳', ' דק׳', ' שנ׳']
    };

    function startCountdowns() {
        var countdowns = document.querySelectorAll('[data-promo-countdown]');
        if (!countdowns.length) return;
        var timer;
        function tick() {
            var remaining = end - new Date();
            if (remaining <= 0) {
                clearInterval(timer);
                window.location.reload();
                return;
            }
            var total = Math.floor(remaining / 1000);
            var values = [Math.floor(total / 86400), Math.floor(total / 3600) % 24, Math.floor(total / 60) % 60, total % 60];
            var labels = unitLabels[root.lang] || unitLabels.en;
            var html = values.map(function (value, index) {
                if (index === 0 && value === 0) return '';
                var text = index === 0 ? String(value) : String(value).padStart(2, '0');
                return '<span class="cd-part"><b>' + text + '</b>' + labels[index] + '</span>';
            }).join('');
            countdowns.forEach(function (element) {
                if (element.innerHTML !== html) element.innerHTML = html;
            });
        }
        tick();
        timer = setInterval(tick, 1000);
    }

    function setUpBanner() {
        var banner = document.querySelector('.promo-banner');
        if (!banner) {
            root.classList.remove('has-promo-banner');
            return;
        }
        var height = 0;
        function measure() {
            height = banner.offsetHeight;
            root.style.setProperty('--promo-h', height + 'px');
            update();
        }
        function update() {
            root.style.setProperty('--promo-offset', Math.max(0, height - window.scrollY) + 'px');
        }
        measure();
        window.addEventListener('scroll', update, { passive: true });
        var observer = window.ResizeObserver ? new ResizeObserver(measure) : null;
        if (observer) observer.observe(banner);
        else window.addEventListener('resize', measure);

        var close = banner.querySelector('.promo-close');
        if (!close) return;
        close.addEventListener('click', function () {
            store(BANNER_DISMISSED_KEY);
            if (observer) observer.disconnect();
            else window.removeEventListener('resize', measure);
            window.removeEventListener('scroll', update);
            root.classList.remove('has-promo-banner');
            root.style.removeProperty('--promo-h');
            root.style.removeProperty('--promo-offset');
            banner.remove();
        });
    }

    var CLOSE_ICON = '<svg viewBox="0 0 24 24" aria-hidden="true" focusable="false"><path d="M6 6l12 12M18 6L6 18"></path></svg>';

    // Deterministic flakes, so every load looks the same; `slow` stretches the fall.
    function snowflakes(count, slow) {
        var html = '';
        for (var i = 0; i < count; i++) {
            var size = 3 + (i * 7) % 5;
            html += '<i style="left:' + ((i * 37 + 11) % 100) + '%;width:' + size + 'px;height:' + size + 'px;' +
                'animation-duration:' + (7 + (i * 5) % 6) * slow + 's;animation-delay:-' + ((i * 13) % 9) * slow + 's"></i>';
        }
        return html;
    }

    function addHeroSnow() {
        var hero = document.querySelector('.hero');
        if (!hero || window.matchMedia('(prefers-reduced-motion: reduce)').matches) return;
        var layer = document.createElement('div');
        layer.className = 'season-snow';
        layer.setAttribute('aria-hidden', 'true');
        layer.innerHTML = snowflakes(18, 2);
        hero.insertBefore(layer, hero.firstChild);
    }

    function showPopup() {
        // The banner can be closed during the delay before the popup.
        if (isStored(BANNER_DISMISSED_KEY) || isStored(POPUP_SEEN_KEY)) return;
        store(POPUP_SEEN_KEY);

        var whatsNewHref = new URL('patch-notes/', scriptUrl).href;
        var onWhatsNew = new URL(whatsNewHref).pathname === window.location.pathname;
        var previousFocus = document.activeElement;
        var popup = document.createElement('div');
        popup.className = 'promo-popup';
        popup.innerHTML =
            '<div class="promo-popup-card" role="dialog" aria-modal="true" aria-labelledby="promoPopupTitle" aria-describedby="promoPopupText">' +
                '<span class="promo-snow" aria-hidden="true">' + snowflakes(14, 1) + '</span>' +
                '<button class="promo-popup-close" type="button" aria-label="Close">' + CLOSE_ICON + '</button>' +
                '<p class="promo-popup-kicker">New in Filtored 4.0</p>' +
                '<h2 class="promo-popup-title" id="promoPopupTitle">Themes are here</h2>' +
                '<p class="promo-popup-text" id="promoPopupText">Living backgrounds and matching frames for the people in your life. ' +
                    '<strong>Winter is free until December 31</strong> and yours to keep. Claim it in the Theme Shop, in the Gallery menu (&#8942;).</p>' +
                '<a class="promo-popup-cta" href="' + PLAY_URL + '" target="_blank" rel="noopener noreferrer">Get Filtored on Google Play</a>' +
                (onWhatsNew ? '' : '<a class="promo-popup-link" href="' + whatsNewHref + '">See what\'s new in 4.0</a>') +
            '</div>';
        document.body.appendChild(popup);
        root.classList.add('promo-popup-open');

        var focusable = popup.querySelectorAll('button, a[href]');
        var first = focusable[0];
        var last = focusable[focusable.length - 1];

        function close() {
            document.removeEventListener('keydown', onKeydown);
            root.classList.remove('promo-popup-open');
            popup.classList.add('is-closing');
            setTimeout(function () { popup.remove(); }, 200);
            if (previousFocus && previousFocus.focus) previousFocus.focus({ preventScroll: true });
        }

        function onKeydown(event) {
            if (event.key === 'Escape') {
                close();
            } else if (event.key === 'Tab') {
                if (event.shiftKey && document.activeElement === first) {
                    event.preventDefault();
                    last.focus();
                } else if (!event.shiftKey && document.activeElement === last) {
                    event.preventDefault();
                    first.focus();
                }
            }
        }

        popup.addEventListener('click', function (event) {
            if (event.target === popup || event.target.closest('.promo-popup-close, .promo-popup-cta')) close();
        });
        document.addEventListener('keydown', onKeydown);
        popup.querySelector('.promo-popup-cta').focus({ preventScroll: true });
    }

    document.addEventListener('DOMContentLoaded', function () {
        if (saleActive) startCountdowns();
        if (wantsBanner) setUpBanner();
        if (seasonActive) addHeroSnow();
        if (wantsPopup) setTimeout(showPopup, 1200);
    });
})();
