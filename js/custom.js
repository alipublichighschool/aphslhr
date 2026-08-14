(function () {
  "use strict";

  /* Mobile nav toggle */
  var nav = document.getElementById('siteNav');
  var toggle = document.getElementById('navToggle');

  /* Nav gains a deeper shadow once the page scrolls */
  if (nav) {
    function setNavScrolled() {
      nav.classList.toggle('scrolled', window.scrollY > 8);
    }
    setNavScrolled();
    window.addEventListener('scroll', setNavScrolled, { passive: true });
  }
  if (toggle) {
    toggle.addEventListener('click', function () {
      var isOpen = nav.classList.toggle('open');
      toggle.setAttribute('aria-expanded', isOpen ? 'true' : 'false');
      toggle.innerHTML = isOpen ? '<i class="bi bi-x-lg"></i>' : '<i class="bi bi-list"></i>';
    });
  }

  /* Smooth scroll with nav-height offset + close mobile menu on click */
  var navLinks = document.querySelectorAll('.nav-links a, a.click-target');
  function getNavOffset() {
    return (nav ? nav.offsetHeight : 72) + 12;
  }

  document.querySelectorAll('a[href^="#"]').forEach(function (link) {
    link.addEventListener('click', function (e) {
      var id = link.getAttribute('href');
      if (id.length < 2) return;
      var target = document.querySelector(id);
      if (!target) return;
      e.preventDefault();
      var top = target.getBoundingClientRect().top + window.pageYOffset - getNavOffset();
      window.scrollTo({ top: top, behavior: 'smooth' });

      if (nav && nav.classList.contains('open')) {
        nav.classList.remove('open');
        toggle.setAttribute('aria-expanded', 'false');
        toggle.innerHTML = '<i class="bi bi-list"></i>';
      }
    });
  });

  /* FAQ accordion */
  document.querySelectorAll('.faq-item').forEach(function (item) {
    var btn = item.querySelector('.faq-q');
    var panel = item.querySelector('.faq-a');
    var inner = item.querySelector('.faq-a-inner');

    function setHeight() {
      panel.style.maxHeight = item.classList.contains('open') ? inner.offsetHeight + 'px' : '0px';
    }
    setHeight();

    btn.addEventListener('click', function () {
      var willOpen = !item.classList.contains('open');
      document.querySelectorAll('.faq-item.open').forEach(function (openItem) {
        if (openItem !== item) {
          openItem.classList.remove('open');
          openItem.querySelector('.faq-q').setAttribute('aria-expanded', 'false');
          openItem.querySelector('.faq-a').style.maxHeight = '0px';
        }
      });
      item.classList.toggle('open', willOpen);
      btn.setAttribute('aria-expanded', willOpen ? 'true' : 'false');
      setHeight();
    });

    window.addEventListener('resize', setHeight);
  });

  /* Scroll reveal */
  var revealEls = document.querySelectorAll('.reveal');
  if ('IntersectionObserver' in window) {
    var io = new IntersectionObserver(function (entries) {
      entries.forEach(function (entry) {
        if (entry.isIntersecting) {
          entry.target.classList.add('is-visible');
          io.unobserve(entry.target);
        }
      });
    }, { threshold: 0.15, rootMargin: '0px 0px -40px 0px' });
    revealEls.forEach(function (el) { io.observe(el); });
  } else {
    revealEls.forEach(function (el) { el.classList.add('is-visible'); });
  }

})();
