// GLSL sources for the BlackHole shader material.
// Kept as plain strings (not .glsl imports) since the build has no GLSL loader configured.
//
// Everything here is built in polar coordinates (angle + log(radius)) around
// the black hole center. That keeps the whole field rotation-symmetric by
// construction -- no ellipse/squash math that could turn into a hard-edged
// oval, and no angle-segment color switches that could read as stripes.

export const vertexShader = /* glsl */ `
  varying vec2 vUv;

  void main() {
    vUv = uv;
    // Clip-space passthrough: this quad always fills the viewport regardless
    // of camera, so the effect stays resolution/camera independent.
    gl_Position = vec4(position.xy, 0.0, 1.0);
  }
`;

export const fragmentShader = /* glsl */ `
  precision highp float;

  uniform float uTime;
  uniform float uAspect;
  uniform vec2 uCenter;
  uniform float uHorizon;
  uniform float uGlowWidth;
  uniform float uSpiralTwist;
  uniform float uFiberCount;
  uniform float uRotationSpeed;
  uniform float uFalloffRadius;
  uniform float uLensStrength;
  uniform float uWarpStrength;
  uniform float uIntensity;

  varying vec2 vUv;

  float hash21(vec2 p) {
    p = fract(p * vec2(123.34, 456.21));
    p += dot(p, p + 45.32);
    return fract(p.x * p.y);
  }

  float valueNoise(vec2 p) {
    vec2 i = floor(p);
    vec2 f = fract(p);
    float a = hash21(i);
    float b = hash21(i + vec2(1.0, 0.0));
    float c = hash21(i + vec2(0.0, 1.0));
    float d = hash21(i + vec2(1.0, 1.0));
    vec2 u = f * f * (3.0 - 2.0 * f);
    return mix(a, b, u.x) + (c - a) * u.y * (1.0 - u.x) + (d - b) * u.x * u.y;
  }

  float fbm(vec2 p) {
    float v = 0.0;
    float amp = 0.5;
    for (int i = 0; i < 3; i++) {
      v += amp * valueNoise(p);
      p *= 2.05;
      amp *= 0.5;
    }
    return v;
  }

  // Sparse background star speckle -- rotation-symmetric sampling only,
  // no cartesian grid stretching so it stays round under lensing.
  float starField(vec2 p) {
    vec2 grid = floor(p * 26.0);
    vec2 local = fract(p * 26.0) - 0.5;
    float h = hash21(grid);
    float star = smoothstep(0.988, 1.0, h);
    float twinkle = 0.6 + 0.4 * sin(uTime * 2.4 + h * 62.0);
    float falloff = smoothstep(0.5, 0.0, length(local));
    return star * twinkle * falloff;
  }

  void main() {
    vec2 p = (vUv - 0.5) * 2.0;
    p.x *= uAspect;

    vec2 rel = p - uCenter;
    float r = max(length(rel), 0.0001);
    float angle = atan(rel.y, rel.x);

    // ---- gravitational lensing: bend the sampling coordinate radially ----
    // Pure radial displacement (direction-independent) keeps the bend
    // rotation-symmetric -- stars and fibers curve around the hole evenly
    // instead of warping into an oval on one axis.
    float bend = uLensStrength / (r * r);
    vec2 lensedRel = rel * (1.0 + bend);
    float lensedR = max(length(lensedRel), 0.0001);
    float lensedAngle = atan(lensedRel.y, lensedRel.x);
    float lensedLogR = log(lensedR);

    // ---- domain warp, done in cartesian space so it wraps seamlessly ----
    // (a warp based on raw angle/log-radius would tear at the +-pi seam;
    // warping the plane itself before ever taking atan()/log() avoids that).
    vec2 warpUv = lensedRel * 2.2 + vec2(0.0, uTime * 0.05);
    vec2 warp = vec2(fbm(warpUv), fbm(warpUv + vec2(9.2, -4.7))) - 0.5;
    vec2 warped = lensedRel + warp * uWarpStrength * lensedR;

    float wr = max(length(warped), 0.0001);
    float wAngle = atan(warped.y, warped.x);
    float wLogR = log(wr);

    // Low-frequency phase perturbation, sampled on the unit circle so it is
    // seamless across the angle wrap -- staggers individual fibers instead
    // of every one spiraling in perfect lockstep.
    vec2 circlePos = vec2(cos(wAngle), sin(wAngle)) * 1.4;
    float phase = fbm(circlePos + wLogR * 0.5) - 0.5;

    float twist = wAngle + wLogR * uSpiralTwist - uTime * uRotationSpeed + phase * 1.6;

    // Per-fiber thickness/contrast modulation -- some strands read thicker
    // and brighter, others thin and faint, instead of a uniform ring pitch.
    float thickness = fbm(vec2(twist * 0.25, wLogR - uTime * 0.03));
    float sharpness = mix(2.0, 6.0, thickness);
    float streaksRaw = pow(abs(sin(twist * uFiberCount)), sharpness);
    float streaks = smoothstep(0.08, 0.92, streaksRaw);

    // Coarse flow noise fades whole patches of fibers in/out (wispy,
    // uneven coverage); fine noise adds close-up grain within a strand.
    float coarse = fbm(warped * 0.85 - uTime * 0.015);
    float fine = fbm(warped * 3.4 + uTime * 0.06);
    float fibers = streaks * mix(0.3, 1.0, smoothstep(0.2, 0.8, coarse)) * mix(0.75, 1.0, fine);

    // Radial falloff: bright near the horizon, fading smoothly to black --
    // driven purely by distance, never by angle.
    float falloff = exp(-max(r - uHorizon, 0.0) / uFalloffRadius);
    float diskField = fibers * falloff;

    // Very light Doppler beaming: a smooth cosine brightness bias, not a
    // hard angular color switch, so it reads as a soft asymmetry only.
    float beam = 1.0 + 0.18 * cos(angle - 1.1);
    diskField *= beam;

    // ---- sparse background stars, lensed near the hole ----
    float stars = starField(lensedRel * 1.15);
    stars *= 0.15 + 0.5 * smoothstep(uFalloffRadius * 1.6, uHorizon, r);

    vec3 dark = vec3(0.015, 0.02, 0.045);
    vec3 hot = vec3(0.65, 0.85, 1.0);
    vec3 color = mix(dark, hot, clamp(diskField, 0.0, 1.0));
    color += vec3(0.8, 0.9, 1.0) * stars;

    // ---- soft halo around the horizon: gaussian falloff, no hard ring ----
    float haloDist = max(r - uHorizon, 0.0);
    float halo = exp(-pow(haloDist / uGlowWidth, 2.0));
    color += vec3(0.55, 0.78, 1.0) * halo * 0.9;

    // ---- event horizon: solid black core ----
    float horizonMask = smoothstep(uHorizon, uHorizon * 0.85, r);
    color = mix(color, vec3(0.0), horizonMask);

    color *= uIntensity;

    float alpha = clamp(diskField + halo + stars + horizonMask, 0.0, 1.0);
    gl_FragColor = vec4(color, alpha);
  }
`;
