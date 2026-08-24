(function () {
  "use strict";

  var container = document.getElementById("site-bg");
  if (!container || typeof THREE === "undefined") {
    return;
  }

  var reducedMotion = window.matchMedia("(prefers-reduced-motion: reduce)").matches;
  var accent = new THREE.Color(0x3a7a66);
  var accent2 = new THREE.Color(0x5fa98c);
  var bg = new THREE.Color(0x0d0f12);

  var renderer = new THREE.WebGLRenderer({
    antialias: true,
    alpha: false,
    powerPreference: "high-performance"
  });
  renderer.setPixelRatio(Math.min(window.devicePixelRatio || 1, 2));
  renderer.setClearColor(0x0d0f12, 1);
  container.appendChild(renderer.domElement);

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
      "  float vignette = smoothstep(1.2, 0.25, length(uv - 0.5) * 1.35);",
      "  col *= vignette;",
      "  gl_FragColor = vec4(col, 1.0);",
      "}"
    ].join("\n"),
    depthWrite: false,
    depthTest: false
  });

  gradientScene.add(new THREE.Mesh(new THREE.PlaneGeometry(2, 2), gradientMaterial));

  var particleCount = reducedMotion ? 200 : 650;
  var positions = new Float32Array(particleCount * 3);
  var colors = new Float32Array(particleCount * 3);
  var seeds = new Float32Array(particleCount);
  var spread = 16;

  for (var i = 0; i < particleCount; i++) {
    var i3 = i * 3;
    positions[i3] = (Math.random() - 0.5) * spread;
    positions[i3 + 1] = (Math.random() - 0.5) * spread * 0.7;
    positions[i3 + 2] = (Math.random() - 0.5) * 6;
    seeds[i] = Math.random() * Math.PI * 2;
    var mix = Math.random();
    var c = accent.clone().lerp(accent2, mix);
    colors[i3] = c.r;
    colors[i3 + 1] = c.g;
    colors[i3 + 2] = c.b;
  }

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

  var mouse = { x: 0, y: 0 };
  var targetMouse = { x: 0, y: 0 };
  var cursorWorld = new THREE.Vector3(9999, 9999, 9999);
  var _rayDir = new THREE.Vector3();
  var _tmpV = new THREE.Vector3();
  var influenceRadius = 2.2;
  var influenceStrength = 6.0;
  var running = true;
  var clock = new THREE.Clock();

  function resize() {
    var w = window.innerWidth;
    var h = window.innerHeight;
    renderer.setSize(w, h, false);
    particleCamera.aspect = w / h;
    particleCamera.updateProjectionMatrix();
  }

  function onPointerMove(event) {
    targetMouse.x = (event.clientX / window.innerWidth - 0.5) * 2;
    targetMouse.y = (event.clientY / window.innerHeight - 0.5) * -2;

    // compute cursor position in world space on Z=0 plane for particle interaction
    var ndcX = (event.clientX / window.innerWidth) * 2 - 1;
    var ndcY = -(event.clientY / window.innerHeight) * 2 + 1;
    var ndc = new THREE.Vector3(ndcX, ndcY, 0.5);
    ndc.unproject(particleCamera);
    _rayDir.copy(ndc).sub(particleCamera.position).normalize();
    // intersect with Z=0 plane
    if (Math.abs(_rayDir.z) > 1e-5) {
      var t = (0 - particleCamera.position.z) / _rayDir.z;
      cursorWorld.copy(particleCamera.position).add(_rayDir.multiplyScalar(t));
    }
  }

  function animate() {
    if (!running) {
      return;
    }
    requestAnimationFrame(animate);

    var elapsed = clock.getElapsedTime();
    var speed = reducedMotion ? 0.2 : 1;

    gradientMaterial.uniforms.uTime.value = elapsed * speed;

    mouse.x += (targetMouse.x - mouse.x) * 0.04;
    mouse.y += (targetMouse.y - mouse.y) * 0.04;

    particles.rotation.z = elapsed * 0.018 * speed;
    particles.rotation.x = mouse.y * 0.1;
    particles.rotation.y = mouse.x * 0.1;

    var delta = clock.getDelta();
    var pos = particleGeometry.attributes.position.array;
    for (var p = 0; p < particleCount; p++) {
      var p3 = p * 3;
      var seed = seeds[p];
      pos[p3 + 1] += Math.sin(elapsed * 0.32 * speed + seed) * 0.001;
      pos[p3] += Math.cos(elapsed * 0.26 * speed + seed) * 0.0007;
      if (pos[p3 + 1] > spread * 0.38) {
        pos[p3 + 1] = -spread * 0.38;
      }
      if (pos[p3] > spread * 0.52) {
        pos[p3] = -spread * 0.52;
      }

      // apply cursor interaction: gentle repulsion from the cursor world position
      var dx = pos[p3] - cursorWorld.x;
      var dy = pos[p3 + 1] - cursorWorld.y;
      var dz = pos[p3 + 2] - cursorWorld.z;
      var distSq = dx * dx + dy * dy + dz * dz;
      var r = Math.sqrt(distSq);
      if (r < influenceRadius) {
        var strength = (1 - r / influenceRadius) * influenceStrength;
        // normalize
        if (r > 1e-5) {
          dx /= r; dy /= r; dz /= r;
        }
        // apply displacement scaled by delta for frame-rate independence
        pos[p3] += dx * strength * delta;
        pos[p3 + 1] += dy * strength * delta;
        pos[p3 + 2] += dz * strength * delta * 0.3;
      }
    }
    particleGeometry.attributes.position.needsUpdate = true;

    renderer.render(gradientScene, gradientCamera);
    renderer.clearDepth();
    renderer.render(particleScene, particleCamera);
  }

  resize();
  window.addEventListener("resize", resize);
  if (!reducedMotion) {
    window.addEventListener("pointermove", onPointerMove, { passive: true });
  }

  document.addEventListener("visibilitychange", function () {
    running = !document.hidden;
    if (running) {
      clock.start();
      animate();
    }
  });

  animate();
})();
