/* =========================================================
   Ali Public High School — 3D Depth Layer
   Ambient Three.js scenes (hero emblem + particle fields)
   and pointer-driven tilt interactions.
   Degrades silently if WebGL / Three.js is unavailable.
   ========================================================= */
(function () {
  "use strict";

  var reduceMotion = window.matchMedia && window.matchMedia('(prefers-reduced-motion: reduce)').matches;
  var isSmallScreen = window.matchMedia && window.matchMedia('(max-width: 767px)').matches;
  var isCoarsePointer = window.matchMedia && window.matchMedia('(hover: none), (pointer: coarse)').matches;
  var AMBER = 0xF0A83B;
  var RUST = 0xC0472B;
  var WHITE = 0xFFFFFF;

  function supportsWebGL() {
    try {
      var c = document.createElement('canvas');
      return !!(window.WebGLRenderingContext && (c.getContext('webgl') || c.getContext('experimental-webgl')));
    } catch (e) { return false; }
  }

  var canRender3D = typeof THREE !== 'undefined' && supportsWebGL() && !reduceMotion;

  /* ---------------------------------------------------------
     1. Ambient particle / network field (used on dark sections:
        hero backdrop, page headers, CTA sections)
     --------------------------------------------------------- */
  function initField(canvas) {
    var baseCount = parseInt(canvas.dataset.count || '70', 10);
    var count = isSmallScreen ? Math.round(baseCount * 0.55) : baseCount;
    var color = canvas.dataset.color === 'rust' ? RUST : AMBER;
    var depth = parseFloat(canvas.dataset.depth || '1');

    var scene = new THREE.Scene();
    var camera = new THREE.PerspectiveCamera(55, 1, 0.1, 500);
    camera.position.z = 70;

    var renderer;
    try {
      renderer = new THREE.WebGLRenderer({ canvas: canvas, alpha: true, antialias: !isSmallScreen, powerPreference: 'low-power' });
    } catch (e) { return; }
    renderer.setPixelRatio(Math.min(window.devicePixelRatio || 1, isSmallScreen ? 1.5 : 1.75));

    function resize() {
      var w = canvas.clientWidth || canvas.parentElement.clientWidth;
      var h = canvas.clientHeight || canvas.parentElement.clientHeight;
      if (!w || !h) return;
      renderer.setSize(w, h, false);
      camera.aspect = w / h;
      camera.updateProjectionMatrix();
    }

    /* Scattered point field */
    var positions = new Float32Array(count * 3);
    for (var i = 0; i < count; i++) {
      positions[i * 3] = (Math.random() - 0.5) * 160;
      positions[i * 3 + 1] = (Math.random() - 0.5) * 100 * depth;
      positions[i * 3 + 2] = (Math.random() - 0.5) * 90;
    }
    var pGeo = new THREE.BufferGeometry();
    pGeo.setAttribute('position', new THREE.BufferAttribute(positions, 3));
    var pMat = new THREE.PointsMaterial({ color: color, size: 1.7, transparent: true, opacity: 0.55, sizeAttenuation: true });
    var points = new THREE.Points(pGeo, pMat);
    scene.add(points);

    /* Faint connective network between nearby points */
    var linePositions = [];
    for (var a = 0; a < count; a++) {
      for (var b = a + 1; b < count; b++) {
        var dx = positions[a * 3] - positions[b * 3];
        var dy = positions[a * 3 + 1] - positions[b * 3 + 1];
        var dz = positions[a * 3 + 2] - positions[b * 3 + 2];
        var dist = Math.sqrt(dx * dx + dy * dy + dz * dz);
        if (dist < 26) {
          linePositions.push(positions[a * 3], positions[a * 3 + 1], positions[a * 3 + 2]);
          linePositions.push(positions[b * 3], positions[b * 3 + 1], positions[b * 3 + 2]);
        }
      }
    }
    var lGeo = new THREE.BufferGeometry();
    lGeo.setAttribute('position', new THREE.BufferAttribute(new Float32Array(linePositions), 3));
    var lMat = new THREE.LineBasicMaterial({ color: color, transparent: true, opacity: 0.12 });
    var lines = new THREE.LineSegments(lGeo, lMat);
    scene.add(lines);

    /* One or two slow-turning wireframe polyhedra for depth accent */
    var shapes = [];
    var ico = new THREE.Mesh(
      new THREE.IcosahedronGeometry(13, 0),
      new THREE.MeshBasicMaterial({ color: color, wireframe: true, transparent: true, opacity: 0.3 })
    );
    ico.position.set(38, 14, -30);
    scene.add(ico);
    shapes.push({ mesh: ico, rx: 0.06, ry: 0.09 });

    var torus = new THREE.Mesh(
      new THREE.TorusGeometry(9, 1.6, 8, 32),
      new THREE.MeshBasicMaterial({ color: WHITE, wireframe: true, transparent: true, opacity: 0.14 })
    );
    torus.position.set(-40, -18, -18);
    scene.add(torus);
    shapes.push({ mesh: torus, rx: 0.04, ry: 0.05 });

    resize();
    window.addEventListener('resize', resize, { passive: true });

    var clock = new THREE.Clock();
    var frameId;
    function animate() {
      frameId = requestAnimationFrame(animate);
      var t = clock.getElapsedTime();
      points.rotation.y = t * 0.015;
      lines.rotation.y = t * 0.015;
      shapes.forEach(function (s) {
        s.mesh.rotation.x = t * s.rx;
        s.mesh.rotation.y = t * s.ry;
      });
      renderer.render(scene, camera);
    }
    animate();

    /* Pause rendering when off-screen to save battery */
    if ('IntersectionObserver' in window) {
      var io = new IntersectionObserver(function (entries) {
        entries.forEach(function (entry) {
          if (entry.isIntersecting) {
            if (!frameId) animate();
          } else if (frameId) {
            cancelAnimationFrame(frameId);
            frameId = null;
          }
        });
      }, { threshold: 0.01 });
      io.observe(canvas);
    }
  }

  /* ---------------------------------------------------------
     2. Hero emblem scene — orbiting wireframe polyhedra around
        the school seal, evoking subjects/ideas orbiting a core
     --------------------------------------------------------- */
  function initHeroScene(canvas) {
    var scene = new THREE.Scene();
    var camera = new THREE.PerspectiveCamera(48, 1, 0.1, 500);
    camera.position.z = 46;

    var renderer;
    try {
      renderer = new THREE.WebGLRenderer({ canvas: canvas, alpha: true, antialias: !isSmallScreen });
    } catch (e) { return; }
    renderer.setPixelRatio(Math.min(window.devicePixelRatio || 1, isSmallScreen ? 1.5 : 2));

    function resize() {
      var w = canvas.clientWidth || canvas.parentElement.clientWidth;
      var h = canvas.clientHeight || canvas.parentElement.clientHeight;
      if (!w || !h) return;
      renderer.setSize(w, h, false);
      camera.aspect = w / h;
      camera.updateProjectionMatrix();
    }

    var group = new THREE.Group();
    scene.add(group);

    var core = new THREE.Mesh(
      new THREE.DodecahedronGeometry(10, 0),
      new THREE.MeshBasicMaterial({ color: AMBER, wireframe: true, transparent: true, opacity: 0.45 })
    );
    group.add(core);

    var ring = new THREE.Mesh(
      new THREE.TorusGeometry(15, 0.35, 8, 60),
      new THREE.MeshBasicMaterial({ color: WHITE, wireframe: true, transparent: true, opacity: 0.25 })
    );
    ring.rotation.x = Math.PI / 2.4;
    group.add(ring);

    var orbiters = [];
    var n = isSmallScreen ? 4 : 6;
    for (var i = 0; i < n; i++) {
      var geo = i % 2 === 0
        ? new THREE.IcosahedronGeometry(1.7, 0)
        : new THREE.OctahedronGeometry(1.7, 0);
      var mat = new THREE.MeshBasicMaterial({
        color: i % 2 === 0 ? AMBER : WHITE,
        wireframe: true,
        transparent: true,
        opacity: 0.75
      });
      var mesh = new THREE.Mesh(geo, mat);
      mesh.userData = {
        angle: (i / n) * Math.PI * 2,
        radius: 17 + (i % 3) * 3.2,
        speed: 0.22 + (i % 4) * 0.07,
        yOff: (i - n / 2) * 2.4
      };
      orbiters.push(mesh);
      group.add(mesh);
    }

    resize();
    window.addEventListener('resize', resize, { passive: true });

    /* Subtle parallax toward pointer (desktop) or device tilt (mobile) */
    var targetRotX = 0, targetRotY = 0;
    window.addEventListener('pointermove', function (e) {
      var nx = (e.clientX / window.innerWidth) - 0.5;
      var ny = (e.clientY / window.innerHeight) - 0.5;
      targetRotY = nx * 0.35;
      targetRotX = ny * 0.2;
    }, { passive: true });

    if (isCoarsePointer && window.DeviceOrientationEvent) {
      try {
        window.addEventListener('deviceorientation', function (e) {
          if (e.gamma === null || e.beta === null) return;
          targetRotY = Math.max(-1, Math.min(1, e.gamma / 45)) * 0.3;
          targetRotX = Math.max(-1, Math.min(1, (e.beta - 45) / 45)) * 0.18;
        }, { passive: true });
      } catch (e) { /* no-op: gyro unavailable or blocked */ }
    }

    var clock = new THREE.Clock();
    var frameId;
    function animate() {
      frameId = requestAnimationFrame(animate);
      var t = clock.getElapsedTime();
      core.rotation.x = t * 0.12;
      core.rotation.y = t * 0.16;
      ring.rotation.z = t * 0.08;
      orbiters.forEach(function (o) {
        var a = o.userData.angle + t * o.userData.speed;
        o.position.set(Math.cos(a) * o.userData.radius, o.userData.yOff + Math.sin(t * 0.6 + o.userData.angle) * 2.2, Math.sin(a) * o.userData.radius);
        o.rotation.x += 0.015;
        o.rotation.y += 0.015;
      });
      group.rotation.y += (targetRotY - group.rotation.y) * 0.04;
      group.rotation.x += (targetRotX - group.rotation.x) * 0.04;
      renderer.render(scene, camera);
    }
    animate();

    if ('IntersectionObserver' in window) {
      var io = new IntersectionObserver(function (entries) {
        entries.forEach(function (entry) {
          if (entry.isIntersecting) {
            if (!frameId) animate();
          } else if (frameId) {
            cancelAnimationFrame(frameId);
            frameId = null;
          }
        });
      }, { threshold: 0.01 });
      io.observe(canvas);
    }
  }

  if (canRender3D) {
    document.querySelectorAll('[data-3d="field"]').forEach(initField);
    var heroCanvas = document.getElementById('hero3d');
    if (heroCanvas) initHeroScene(heroCanvas);
  } else {
    /* No WebGL / reduced motion: hide canvases, CSS depth still applies */
    document.querySelectorAll('[data-3d="field"], #hero3d').forEach(function (c) {
      c.style.display = 'none';
    });
  }

  /* ---------------------------------------------------------
     3. Pointer-driven tilt for cards & panels (mouse)
     --------------------------------------------------------- */
  if (!reduceMotion && window.matchMedia && window.matchMedia('(hover: hover)').matches) {
    document.querySelectorAll('[data-tilt]').forEach(function (el) {
      var strength = parseFloat(el.getAttribute('data-tilt-strength') || '8');
      var raf = null;

      el.addEventListener('mousemove', function (e) {
        var rect = el.getBoundingClientRect();
        var x = (e.clientX - rect.left) / rect.width - 0.5;
        var y = (e.clientY - rect.top) / rect.height - 0.5;
        if (raf) cancelAnimationFrame(raf);
        raf = requestAnimationFrame(function () {
          el.style.transform = 'perspective(1000px) rotateY(' + (x * strength).toFixed(2) + 'deg) rotateX(' + (-y * strength).toFixed(2) + 'deg) translateY(-8px) translateZ(0)';
        });
      });

      el.addEventListener('mouseleave', function () {
        if (raf) cancelAnimationFrame(raf);
        el.style.transform = '';
      });
    });
  }

  /* ---------------------------------------------------------
     4. Touch-driven tilt for cards & panels (mobile/tablet)
        Finger drag across a card tilts it in real time; lifting
        the finger eases it back. Purely transform-based, so it
        never changes the element's box size or page layout.
     --------------------------------------------------------- */
  if (!reduceMotion && isCoarsePointer) {
    document.querySelectorAll('[data-tilt]').forEach(function (el) {
      var strength = parseFloat(el.getAttribute('data-tilt-strength') || '8') * 0.8;
      var raf = null;

      el.addEventListener('touchmove', function (e) {
        if (!e.touches || !e.touches.length) return;
        var t = e.touches[0];
        var rect = el.getBoundingClientRect();
        var x = (t.clientX - rect.left) / rect.width - 0.5;
        var y = (t.clientY - rect.top) / rect.height - 0.5;
        if (raf) cancelAnimationFrame(raf);
        raf = requestAnimationFrame(function () {
          el.style.transform = 'perspective(1000px) rotateY(' + (x * strength).toFixed(2) + 'deg) rotateX(' + (-y * strength).toFixed(2) + 'deg) translateY(-6px) translateZ(0)';
        });
      }, { passive: true });

      el.addEventListener('touchend', function () {
        if (raf) cancelAnimationFrame(raf);
        el.style.transform = '';
      }, { passive: true });
    });
  }

})();
