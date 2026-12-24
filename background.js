(function () {
  "use strict";

  var container = document.getElementById("site-bg");
  if (!container || typeof THREE === "undefined") {
    return;
  }

  var motionQuery = window.matchMedia("(prefers-reduced-motion: reduce)");
  var reducedMotion = motionQuery.matches;
  var isMobile = window.innerWidth < 768;

  var accent = new THREE.Color(0x3a7a66);
  var accent2 = new THREE.Color(0x5fa98c);
  var bg = new THREE.Color(0x0d0f12);

  var renderer;
  try {
    renderer = new THREE.WebGLRenderer({
      antialias: !isMobile,
      alpha: false,
      powerPreference: isMobile ? "low-power" : "default"
    });
  } catch (err) {
    // CSS background remains visible if WebGL is unavailable.
    return;
  }
  // Preserve the gradient when particles are rendered as the second scene.
  renderer.autoClear = false;
  renderer.setPixelRatio(Math.min(window.devicePixelRatio || 1, isMobile ? 1.5 : 2));
  renderer.setClearColor(bg, 1);
  container.appendChild(renderer.domElement);

  // Background gradient: a full-screen quad drawn with a shader.
  var gradientScene = new THREE.Scene();
  var gradientCamera = new THREE.OrthographicCamera(-1, 1, 1, -1, 0, 1);
  gradientCamera.position.z = 1;

  var gradientMaterial = new THREE.ShaderMaterial({
    uniforms: {
      uTime: { value: 0 },
      uAccent: { value: accent },
      uAccent2: { value: accent2 },
      uBg: { value: bg }
    },
    vertexShader: [
      "varying vec2 vUv;",
      "void main() {",
      "  vUv = uv;",
      "  gl_Position = vec4(position, 1.0);",
      "}"
    ].join("\n"),
    fragmentShader: [
      "uniform float uTime;",
      "uniform vec3 uAccent;",
      "uniform vec3 uAccent2;",
      "uniform vec3 uBg;",
      "varying vec2 vUv;",
      "void main() {",
      "  vec2 uv = vUv;",
      "  float t = uTime * 0.12;",
      "  vec2 c1 = vec2(0.18 + 0.08 * sin(t), 0.82 + 0.06 * cos(t * 0.9));",
      "  vec2 c2 = vec2(0.88 + 0.07 * cos(t * 0.8), 0.22 + 0.08 * sin(t * 1.1));",
      "  vec2 c3 = vec2(0.5 + 0.12 * sin(t * 0.6 + 1.2), 0.55 + 0.1 * cos(t * 0.7));",
      "  float g1 = exp(-dot(uv - c1, uv - c1) * 5.5);",
      "  float g2 = exp(-dot(uv - c2, uv - c2) * 6.0);",
      "  float g3 = exp(-dot(uv - c3, uv - c3) * 4.5);",
      "  vec3 col = uBg;",
      "  col += uAccent * g1 * 0.34;",
      "  col += uAccent2 * g2 * 0.26;",
      "  col += mix(uAccent, uAccent2, 0.5) * g3 * 0.17;",
      "  float vignette = 1.0 - smoothstep(0.25, 1.2, length(uv - 0.5) * 1.35);",
      "  col *= vignette;",
      "  gl_FragColor = vec4(col, 1.0);",
      "}"
    ].join("\n"),
    depthWrite: false,
    depthTest: false
  });
  gradientScene.add(new THREE.Mesh(new THREE.PlaneGeometry(2, 2), gradientMaterial));

  // Particles: home positions are kept so they spring back after the cursor pushes them.
  var particleCount = reducedMotion ? 200 : isMobile ? 350 : 650;
  var positions = new Float32Array(particleCount * 3);
  var colors = new Float32Array(particleCount * 3);
  var seeds = new Float32Array(particleCount);
  var spread = 16;
  var tmpColor = new THREE.Color();

  for (var i = 0; i < particleCount; i++) {
    var i3 = i * 3;
    positions[i3] = (Math.random() - 0.5) * spread;
    positions[i3 + 1] = (Math.random() - 0.5) * spread * 0.7;
    positions[i3 + 2] = (Math.random() - 0.5) * 6;
    seeds[i] = Math.random() * Math.PI * 2;
    tmpColor.copy(accent).lerp(accent2, Math.random());
    colors[i3] = tmpColor.r;
    colors[i3 + 1] = tmpColor.g;
    colors[i3 + 2] = tmpColor.b;
  }
  var home = new Float32Array(positions);

  var particleGeometry = new THREE.BufferGeometry();
  particleGeometry.setAttribute("position", new THREE.BufferAttribute(positions, 3));
  particleGeometry.setAttribute("color", new THREE.BufferAttribute(colors, 3));

  var particleMaterial = new THREE.PointsMaterial({
    size: reducedMotion ? 0.025 : 0.032,
    vertexColors: true,
    transparent: true,
    opacity: 0.45,
    blending: THREE.AdditiveBlending,
    depthWrite: false,
    sizeAttenuation: true
  });

  var particleScene = new THREE.Scene();
  var particles = new THREE.Points(particleGeometry, particleMaterial);
  particleScene.add(particles);

  var particleCamera = new THREE.PerspectiveCamera(52, 1, 0.1, 80);
  particleCamera.position.z = 9;

  // Cursor state: cursorWorld is the pointer projected onto the particle plane (z = 0).
  var mouse = { x: 0, y: 0 };
  var targetMouse = { x: 0, y: 0 };
  var cursorWorld = new THREE.Vector3(9999, 9999, 9999);
  var influenceRadius = 2.2;
  var influenceStrength = 2.5;

  // Reused objects, so pointer and frame handlers allocate nothing per call.
  var ndc = new THREE.Vector3();
  var rayDir = new THREE.Vector3();
  var inverseMatrix = new THREE.Matrix4();
  var localCursor = new THREE.Vector3();

  var rafId = 0;
  var pageVisible = !document.hidden;
  var contextLost = false;
  var lastTime = performance.now();
  var time = 0;
  var lastWidth = 0;
  var lastHeight = 0;

  function resize() {
    var w = window.innerWidth;
    var h = window.innerHeight;
    // Keep the drawing buffer and camera aspect in sync with the real viewport.
    if (!w || !h || (w === lastWidth && h === lastHeight)) {
      return;
    }
    lastWidth = w;
    lastHeight = h;
    renderer.setPixelRatio(Math.min(window.devicePixelRatio || 1, w < 768 ? 1.5 : 2));
    renderer.setSize(w, h, false);
    particleCamera.aspect = w / h;
    particleCamera.updateProjectionMatrix();
    particleCamera.updateMatrixWorld();
  }

  function onPointerMove(event) {
    if (reducedMotion || contextLost || event.pointerType === "touch") return;
    targetMouse.x = (event.clientX / window.innerWidth - 0.5) * 2;
    targetMouse.y = (event.clientY / window.innerHeight - 0.5) * -2;

    var ndcX = (event.clientX / window.innerWidth) * 2 - 1;
    var ndcY = -(event.clientY / window.innerHeight) * 2 + 1;
    ndc.set(ndcX, ndcY, 0.5).unproject(particleCamera);
    rayDir.copy(ndc).sub(particleCamera.position).normalize();
    if (Math.abs(rayDir.z) > 1e-5) {
      var t = (0 - particleCamera.position.z) / rayDir.z;
      cursorWorld.copy(particleCamera.position).addScaledVector(rayDir, t);
    }
  }

  // Draws one frame. dt is seconds since the last frame; animate=false draws a still frame.
  function renderFrame(dt, animate) {
    if (contextLost) return;
    if (animate) {
      time += dt;
    }
    var k = dt * 60; // frame-rate independent step, normalised to 60 fps

    gradientMaterial.uniforms.uTime.value = time;

    if (animate) {
      mouse.x += (targetMouse.x - mouse.x) * 0.04;
      mouse.y += (targetMouse.y - mouse.y) * 0.04;
    }

    particles.rotation.z = time * 0.018;
    particles.rotation.x = mouse.y * 0.1;
    particles.rotation.y = mouse.x * 0.1;
    particles.updateMatrixWorld(true);

    // Move the cursor into the particles' local space so the rotation above does not skew the push.
    inverseMatrix.copy(particles.matrixWorld).invert();
    localCursor.copy(cursorWorld).applyMatrix4(inverseMatrix);

    var pos = particleGeometry.attributes.position.array;
    for (var p = 0; p < particleCount; p++) {
      var p3 = p * 3;

      if (animate) {
        var seed = seeds[p];
        pos[p3] += Math.cos(time * 0.26 + seed) * 0.0007 * k;
        pos[p3 + 1] += Math.sin(time * 0.32 + seed) * 0.001 * k;
      }

      // Spring back to the home position, so pushed particles return.
      pos[p3] += (home[p3] - pos[p3]) * 0.02 * k;
      pos[p3 + 1] += (home[p3 + 1] - pos[p3 + 1]) * 0.02 * k;
      pos[p3 + 2] += (home[p3 + 2] - pos[p3 + 2]) * 0.02 * k;

      if (animate) {
        var dx = pos[p3] - localCursor.x;
        var dy = pos[p3 + 1] - localCursor.y;
        var dz = pos[p3 + 2] - localCursor.z;
        var r = Math.sqrt(dx * dx + dy * dy + dz * dz);
        if (r < influenceRadius && r > 1e-5) {
          var strength = (1 - r / influenceRadius) * influenceStrength * dt;
          pos[p3] += (dx / r) * strength;
          pos[p3 + 1] += (dy / r) * strength;
          pos[p3 + 2] += (dz / r) * strength * 0.3;
        }
      }
    }
    particleGeometry.attributes.position.needsUpdate = true;

    renderer.clear();
    renderer.render(gradientScene, gradientCamera);
    renderer.clearDepth();
    renderer.render(particleScene, particleCamera);
  }

  function loop(now) {
    rafId = 0;
    if (!pageVisible || reducedMotion || contextLost) {
      return;
    }
    var dt = Math.min((now - lastTime) / 1000, 0.05);
    lastTime = now;
    renderFrame(dt, true);
    rafId = requestAnimationFrame(loop);
  }

  function start() {
    if (rafId || reducedMotion || !pageVisible || contextLost) {
      return;
    }
    lastTime = performance.now();
    rafId = requestAnimationFrame(loop);
  }

  function stop() {
    if (rafId) {
      cancelAnimationFrame(rafId);
      rafId = 0;
    }
  }

  function onResize() {
    resize();
    if (reducedMotion) {
      renderFrame(0, false);
    }
  }

  resize();
  renderFrame(0, false);
  window.addEventListener("resize", onResize);

  window.addEventListener("pointermove", onPointerMove, { passive: true });
  function resetCursor() {
    targetMouse.x = 0;
    targetMouse.y = 0;
    cursorWorld.set(9999, 9999, 9999);
  }
  window.addEventListener("pointerout", function (event) {
    if (!event.relatedTarget) resetCursor();
  });
  window.addEventListener("blur", resetCursor);

  function updateMotion(event) {
    reducedMotion = event.matches;
    resetCursor();
    if (reducedMotion) {
      stop();
      renderFrame(0, false);
    } else {
      start();
    }
  }
  if (motionQuery.addEventListener) motionQuery.addEventListener("change", updateMotion);
  else if (motionQuery.addListener) motionQuery.addListener(updateMotion);

  renderer.domElement.addEventListener("webglcontextlost", function (event) {
    event.preventDefault();
    contextLost = true;
    stop();
    renderer.domElement.style.visibility = "hidden";
  });
  renderer.domElement.addEventListener("webglcontextrestored", function () {
    contextLost = false;
    lastWidth = 0;
    lastHeight = 0;
    resize();
    renderFrame(0, false);
    renderer.domElement.style.visibility = "";
    start();
  });

  start();

  document.addEventListener("visibilitychange", function () {
    pageVisible = !document.hidden;
    if (pageVisible) {
      start();
    } else {
      resetCursor();
      stop();
    }
  });
})();
