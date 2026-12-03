(() => {
  const header = document.querySelector('.header');
  if (!header) return;
  const english = document.documentElement.lang.startsWith('en');
  const motion = () => window.matchMedia('(prefers-reduced-motion: reduce)').matches ? 'instant' : 'smooth';

  // 1. Inject Mobile Nav Toggle Button if not already in markup
  let navToggle = header.querySelector('.nav-toggle');
  const nav = header.querySelector('nav');
  if (!navToggle && nav) {
    navToggle = document.createElement('button');
    navToggle.className = 'nav-toggle';
    navToggle.setAttribute('aria-label', english ? 'Toggle navigation' : '切换主导航');
    navToggle.setAttribute('aria-expanded', 'false');
    navToggle.innerHTML = '<span class="nav-toggle-bar"></span><span class="nav-toggle-bar"></span><span class="nav-toggle-bar"></span>';
    header.appendChild(navToggle);
  }

  if (navToggle && nav) {
    header.classList.add('nav-ready');
    nav.id = nav.id || 'main-navigation';
    navToggle.type = 'button';
    navToggle.setAttribute('aria-controls', nav.id);
    const toggleNav = (open) => {
      const isOpen = open !== undefined ? open : !header.classList.contains('nav-open');
      header.classList.toggle('nav-open', isOpen);
      navToggle.setAttribute('aria-expanded', String(isOpen));
      if (isOpen) nav.querySelector('a')?.focus({ preventScroll: true });
    };

    navToggle.addEventListener('click', (e) => {
      e.stopPropagation();
      toggleNav();
    });

    // Close when clicking any nav link
    nav.addEventListener('click', (e) => {
      if (e.target.closest('a')) toggleNav(false);
    });

    // Close when clicking outside
    document.addEventListener('click', (e) => {
      if (header.classList.contains('nav-open') && !header.contains(e.target)) {
        toggleNav(false);
      }
    });

    // Close on ESC key
    document.addEventListener('keydown', (e) => {
      if (e.key === 'Escape' && header.classList.contains('nav-open')) {
        toggleNav(false);
        navToggle.focus();
      }
    });
    header.addEventListener('focusout', (e) => {
      if (!header.contains(e.relatedTarget)) toggleNav(false);
    });
    window.matchMedia('(max-width: 768px)').addEventListener('change', () => {
      toggleNav(false);
      if (document.activeElement === navToggle && window.innerWidth > 768) nav.querySelector('a')?.focus();
    });
  }

  // 2. Inject Back to Top Button
  let backToTop = document.querySelector('.back-to-top');
  if (!backToTop) {
    backToTop = document.createElement('button');
    backToTop.className = 'back-to-top';
    backToTop.setAttribute('aria-label', english ? 'Back to top' : '回到顶部');
    backToTop.setAttribute('title', english ? 'Back to top' : '回到顶部');
    backToTop.innerHTML = '↑';
    document.body.appendChild(backToTop);
  }
  // Reading-progress ring around the arrow
  backToTop.insertAdjacentHTML('afterbegin', '<svg class="back-to-top-ring" viewBox="0 0 44 44" aria-hidden="true" focusable="false"><circle cx="22" cy="22" r="19.5"/><circle class="back-to-top-progress" cx="22" cy="22" r="19.5" pathLength="100"/></svg>');
  const ringProgress = backToTop.querySelector('.back-to-top-progress');

  backToTop.addEventListener('click', (e) => {
    e.preventDefault();
    window.scrollTo({ top: 0, behavior: motion() });
  });

  // Intercept all回到顶部/href="#" links to smooth scroll rather than jumping
  document.querySelectorAll('a[href="#"]').forEach((a) => {
    a.addEventListener('click', (e) => {
      e.preventDefault();
      window.scrollTo({ top: 0, behavior: motion() });
    });
  });

  // 3. Scroll spy & Header Compactness
  let pending = false;
  const indexLinks = [...document.querySelectorAll('.page-index a[href^="#"]')];
  const pageIndexNav = document.querySelector('.page-index nav');
  const pageIndex = document.querySelector('.page-index');
  // Below 1680px the index is a second sticky bar: tuck it away while reading
  // downwards and bring it back on any upward scroll, near the top, or on focus.
  const indexIsBar = window.matchMedia('(max-width: 1679px)');
  let lastY = window.scrollY;

  const update = () => {
    const scrollY = window.scrollY;

    // Header transparency & compact shrink
    const progress = Math.min(1, Math.max(0, scrollY / 180));
    header.style.setProperty('--header-alpha', String(0.98 - progress * 0.24));
    const compact = scrollY > (header.classList.contains('is-scrolled') ? 8 : 80);
    header.classList.toggle('is-scrolled', compact);

    // Tuck the index bar
    if (pageIndex) {
      const delta = scrollY - lastY;
      if (!indexIsBar.matches || scrollY < 240 || pageIndex.querySelector(':focus-visible')) {
        pageIndex.classList.remove('is-tucked');
      } else if (delta > 6) {
        pageIndex.classList.add('is-tucked');
      } else if (delta < -6) {
        pageIndex.classList.remove('is-tucked');
      }
      if (Math.abs(delta) > 6) lastY = scrollY;
    }

    // Back to top visibility
    if (backToTop) {
      backToTop.classList.toggle('is-visible', scrollY > 380);
      const scrollable = document.documentElement.scrollHeight - window.innerHeight;
      const read = scrollable > 0 ? Math.min(1, scrollY / scrollable) : 1;
      ringProgress.style.strokeDashoffset = (100 - read * 100).toFixed(1);
    }

    // TOC Active state
    let active = null;
    for (const link of indexLinks) {
      const section = document.getElementById(link.hash.slice(1));
      if (section && section.getBoundingClientRect().top <= header.offsetHeight + 100) {
        active = link;
      }
    }

    for (const link of indexLinks) {
      if (link === active) {
        if (link.getAttribute('aria-current') !== 'location') {
          link.setAttribute('aria-current', 'location');
          // Auto-scroll pill horizontally inside its container ONLY - NEVER scroll window/document!
          if (pageIndexNav && window.innerWidth <= 1679) {
            const linkLeft = link.getBoundingClientRect().left - pageIndexNav.getBoundingClientRect().left + pageIndexNav.scrollLeft;
            const linkWidth = link.offsetWidth;
            const navWidth = pageIndexNav.clientWidth;
            const targetScrollLeft = linkLeft - (navWidth - linkWidth) / 2;
            pageIndexNav.scrollTo({ left: Math.max(0, targetScrollLeft), behavior: motion() });
          }
        }
      } else {
        link.removeAttribute('aria-current');
      }
    }

    pending = false;
  };

  const onScroll = () => {
    if (!pending) {
      pending = true;
      requestAnimationFrame(update);
    }
  };

  const measure = () => {
    document.documentElement.style.setProperty('--site-header-height', `${header.offsetHeight}px`);
  };

  pageIndex?.addEventListener('focusin', () => {
    if (pageIndex.querySelector(':focus-visible')) pageIndex.classList.remove('is-tucked');
  });
  new ResizeObserver(measure).observe(header);
  window.addEventListener('scroll', onScroll, { passive: true });
  window.addEventListener('pageshow', update);
  measure();
  update();
})();

if ('IntersectionObserver' in window && !matchMedia('(prefers-reduced-motion: reduce)').matches) {
  // Section headings and research cards start hidden only once this script runs (see site.css 24).
  document.documentElement.classList.add('motion-ready');

  // Count numbers up from zero the first time they come into view.
  const counters = new Map();
  for (const el of document.querySelectorAll('.member-work-link, .publication-filters output')) {
    const walker = document.createTreeWalker(el, NodeFilter.SHOW_TEXT);
    let node;
    while ((node = walker.nextNode()) && !/\d/.test(node.data));
    const match = node && node.data.match(/\d+/);
    if (!match || Number(match[0]) < 2) continue;
    const original = node.data;
    const live = el.getAttribute('aria-live');
    if (live) el.setAttribute('aria-live', 'off');
    else el.setAttribute('aria-label', el.textContent.trim());
    node.data = original.replace(match[0], '0');
    counters.set(el, { node, original, match, live });
  }
  const finishCount = (el, write) => {
    const c = counters.get(el);
    if (!c) return;
    counters.delete(el);
    if (write && c.node.isConnected) c.node.data = c.original;
    if (c.live) el.setAttribute('aria-live', c.live);
    else el.removeAttribute('aria-label');
  };
  const countUp = el => {
    const c = counters.get(el);
    if (!c) return;
    const to = Number(c.match[0]);
    const start = performance.now();
    let shown = c.node.data;
    const step = now => {
      // Stop if something else (e.g. the publication filter) has rewritten the text.
      if (!c.node.isConnected || c.node.data !== shown) return finishCount(el, false);
      const k = Math.min(1, (now - start) / 800);
      if (k === 1) return finishCount(el, true);
      shown = c.node.data = c.original.replace(c.match[0], String(Math.round(to * (1 - (1 - k) ** 3))));
      requestAnimationFrame(step);
    };
    requestAnimationFrame(step);
  };
  const counterObserver = new IntersectionObserver(entries => {
    for (const entry of entries) {
      if (!entry.isIntersecting) continue;
      counterObserver.unobserve(entry.target);
      countUp(entry.target);
    }
  }, { threshold: 0.6 });
  counters.forEach((_, el) => counterObserver.observe(el));
  window.addEventListener('beforeprint', () => [...counters.keys()].forEach(el => finishCount(el, true)));

  const observer = new IntersectionObserver(entries => {
    for (const entry of entries) {
      if (!entry.isIntersecting) continue;
      entry.target.classList.add('section-enter');
      observer.unobserve(entry.target);
    }
  }, { rootMargin: '0px 0px -8% 0px' });
  document.querySelectorAll('main section.section, .research-grid').forEach(section => observer.observe(section));
}
