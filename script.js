/* ==========================================================================
   FROGGER — Official Website Scripts
   Vanilla JS: nav, reveal, counters, FAQ, lightbox, back-to-top, active nav
   ========================================================================== */

(function () {
    'use strict';

    /* ---------- Helpers ---------- */
    const $ = (sel, ctx = document) => ctx.querySelector(sel);
    const $$ = (sel, ctx = document) => Array.from(ctx.querySelectorAll(sel));

    /* ---------- Elements ---------- */
    const header = $('#siteHeader');
    const navToggle = $('#navToggle');
    const navMenu = $('#navMenu');
    const navLinks = $$('.nav-link');
    const backToTop = $('#backToTop');
    const lightbox = $('#lightbox');
    const lightboxImg = $('#lightboxImg');
    const lightboxCaption = $('#lightboxCaption');
    const lightboxClose = $('#lightboxClose');
    const galleryItems = $$('.gallery-item');
    const faqItems = $$('.faq-item');
    const revealEls = $$('.reveal');
    const counterEls = $$('[data-counter]');
    const placeholderLinks = $$('[data-placeholder-link]');

    /* ========================================================================
       MOBILE NAVIGATION
       ======================================================================== */
    function closeMenu() {
        if (!navMenu || !navToggle) return;
        navMenu.classList.remove('open');
        navToggle.setAttribute('aria-expanded', 'false');
    }

    function toggleMenu() {
        if (!navMenu || !navToggle) return;
        const isOpen = navMenu.classList.toggle('open');
        navToggle.setAttribute('aria-expanded', String(isOpen));
    }

    if (navToggle) {
        navToggle.addEventListener('click', toggleMenu);
    }

    navLinks.forEach((link) => {
        link.addEventListener('click', () => {
            closeMenu();
        });
    });

    // Close menu on outside click
    document.addEventListener('click', (e) => {
        if (!navMenu || !navToggle) return;
        if (!navMenu.classList.contains('open')) return;
        if (navMenu.contains(e.target) || navToggle.contains(e.target)) return;
        closeMenu();
    });

    // Close menu on Escape
    document.addEventListener('keydown', (e) => {
        if (e.key === 'Escape') {
            closeMenu();
            closeLightbox();
        }
    });

    /* ========================================================================
       STICKY HEADER + BACK TO TOP VISIBILITY
       ======================================================================== */
    function onScroll() {
        const y = window.scrollY || window.pageYOffset;

        if (header) {
            header.classList.toggle('scrolled', y > 12);
        }

        if (backToTop) {
            backToTop.classList.toggle('visible', y > 560);
        }

        updateActiveNav();
    }

    window.addEventListener('scroll', onScroll, { passive: true });

    if (backToTop) {
        backToTop.addEventListener('click', () => {
            window.scrollTo({ top: 0, behavior: 'smooth' });
        });
    }

    /* ========================================================================
       ACTIVE NAV HIGHLIGHTING
       ======================================================================== */
    const sectionIds = ['home', 'about', 'features', 'gameplay', 'levels', 'developer', 'contact'];
    const sections = sectionIds
        .map((id) => document.getElementById(id))
        .filter(Boolean);

    function updateActiveNav() {
        if (!sections.length) return;

        const scrollPos = (window.scrollY || window.pageYOffset) + 140;
        let currentId = sections[0].id;

        sections.forEach((section) => {
            if (section.offsetTop <= scrollPos) {
                currentId = section.id;
            }
        });

        // Special case: near bottom -> last section
        if (window.innerHeight + window.scrollY >= document.body.offsetHeight - 40) {
            currentId = sections[sections.length - 1].id;
        }

        navLinks.forEach((link) => {
            const href = link.getAttribute('href');
            link.classList.toggle('active', href === '#' + currentId);
        });
    }

    /* ========================================================================
       SCROLL REVEAL ANIMATIONS
       ======================================================================== */
    let revealObserver = null;

    if ('IntersectionObserver' in window) {
        revealObserver = new IntersectionObserver(
            (entries, observer) => {
                entries.forEach((entry) => {
                    if (entry.isIntersecting) {
                        entry.target.classList.add('in-view');
                        observer.unobserve(entry.target);
                    }
                });
            },
            { threshold: 0.12, rootMargin: '0px 0px -40px 0px' }
        );

        revealEls.forEach((el) => revealObserver.observe(el));
    } else {
        // Fallback: reveal everything
        revealEls.forEach((el) => el.classList.add('in-view'));
    }

    /* ========================================================================
       ANIMATED COUNTERS (50 Levels)
       ======================================================================== */
    function animateCounter(el) {
        const target = Number(el.getAttribute('data-counter'));
        if (!Number.isFinite(target)) return;

        const duration = 1400;
        const start = performance.now();
        const startVal = 0;

        function frame(now) {
            const progress = Math.min((now - start) / duration, 1);
            // easeOutCubic
            const eased = 1 - Math.pow(1 - progress, 3);
            const value = Math.round(startVal + (target - startVal) * eased);
            el.textContent = String(value);
            if (progress < 1) {
                requestAnimationFrame(frame);
            } else {
                el.textContent = String(target);
            }
        }

        requestAnimationFrame(frame);
    }

    if ('IntersectionObserver' in window && counterEls.length) {
        const counterObserver = new IntersectionObserver(
            (entries, observer) => {
                entries.forEach((entry) => {
                    if (entry.isIntersecting) {
                        animateCounter(entry.target);
                        observer.unobserve(entry.target);
                    }
                });
            },
            { threshold: 0.5 }
        );

        counterEls.forEach((el) => counterObserver.observe(el));
    } else {
        counterEls.forEach((el) => {
            el.textContent = el.getAttribute('data-counter') || el.textContent;
        });
    }

    /* ========================================================================
       FAQ ACCORDION
       ======================================================================== */
    faqItems.forEach((item) => {
        const question = $('.faq-question', item);
        const answer = $('.faq-answer', item);
        if (!question || !answer) return;

        question.addEventListener('click', () => {
            const isOpen = item.classList.contains('open');

            // Close all
            faqItems.forEach((other) => {
                other.classList.remove('open');
                const q = $('.faq-question', other);
                const a = $('.faq-answer', other);
                if (q) q.setAttribute('aria-expanded', 'false');
                if (a) a.style.maxHeight = '0px';
            });

            // Open clicked if it was closed
            if (!isOpen) {
                item.classList.add('open');
                question.setAttribute('aria-expanded', 'true');
                answer.style.maxHeight = answer.scrollHeight + 'px';
            }
        });
    });

    /* ========================================================================
       GALLERY LIGHTBOX
       ======================================================================== */
    let lastFocusedElement = null;

    function openLightbox(src, caption, alt) {
        if (!lightbox || !lightboxImg) return;

        lastFocusedElement = document.activeElement;

        lightboxImg.src = src;
        lightboxImg.alt = alt || caption || 'Expanded gameplay screenshot';
        if (lightboxCaption) {
            lightboxCaption.textContent = caption || '';
        }

        lightbox.hidden = false;
        document.body.style.overflow = 'hidden';

        // small delay to allow display before focus
        requestAnimationFrame(() => {
            if (lightboxClose) lightboxClose.focus();
        });
    }

    function closeLightbox() {
        if (!lightbox || lightbox.hidden) return;

        lightbox.hidden = true;
        document.body.style.overflow = '';

        if (lightboxImg) {
            // clear after closing to avoid flash
            setTimeout(() => {
                if (lightbox.hidden) {
                    lightboxImg.src = '';
                }
            }, 300);
        }

        if (lastFocusedElement && typeof lastFocusedElement.focus === 'function') {
            lastFocusedElement.focus();
        }
    }

    galleryItems.forEach((item) => {
        item.addEventListener('click', () => {
            const src = item.getAttribute('data-lightbox');
            const caption = item.getAttribute('data-caption') || '';
            const img = $('img', item);
            const alt = img ? img.getAttribute('alt') : '';
            if (src) openLightbox(src, caption, alt);
        });
    });

    if (lightboxClose) {
        lightboxClose.addEventListener('click', closeLightbox);
    }

    if (lightbox) {
        lightbox.addEventListener('click', (e) => {
            // close when clicking backdrop (not the figure)
            if (e.target === lightbox) {
                closeLightbox();
            }
        });
    }

    /* ========================================================================
       PLACEHOLDER LINK GUARD
       Prevents navigating to placeholder Google Play / email URLs.
       ======================================================================== */
    placeholderLinks.forEach((link) => {
        link.addEventListener('click', (e) => {
            const href = link.getAttribute('href') || '';
            if (
                href.includes('YOUR_GOOGLE_PLAY_STORE_URL') ||
                href.includes('YOUR_EMAIL_ADDRESS')
            ) {
                e.preventDefault();
                // Gentle feedback without inventing a real link
                const original = link.getAttribute('data-original-text') || link.innerHTML;
                if (!link.getAttribute('data-original-text')) {
                    link.setAttribute('data-original-text', original);
                }
                link.style.opacity = '0.7';
                setTimeout(() => {
                    link.style.opacity = '';
                }, 600);

                // Brief inline note using title attribute as tooltip fallback
                link.title =
                    'Placeholder link — replace YOUR_GOOGLE_PLAY_STORE_URL or YOUR_EMAIL_ADDRESS in the code.';
                setTimeout(() => {
                    link.removeAttribute('title');
                }, 2600);
            }
        });
    });

    /* ========================================================================
       INIT
       ======================================================================== */
    onScroll();
    updateActiveNav();

    // Recalculate FAQ max-heights on resize (for open item)
    let resizeTimer = null;
    window.addEventListener('resize', () => {
        if (resizeTimer) clearTimeout(resizeTimer);
        resizeTimer = setTimeout(() => {
            const openFaq = $('.faq-item.open');
            if (openFaq) {
                const answer = $('.faq-answer', openFaq);
                if (answer) {
                    answer.style.maxHeight = answer.scrollHeight + 'px';
                }
            }
        }, 160);
    });
})();