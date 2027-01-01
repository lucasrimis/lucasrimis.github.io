function frame_() {
  const now = performance.now(); PERF.tri = PERF.calls = PERF.stri = 0;
  const dt = Math.min(0.05, (now - last) / 1000); last = now;
  liteWatch(now); wxFrame(dt); guideFrame(dt); visitFrame(dt);
  step(dt);
  const t = (nowMs() / 1000) % 3600;   // tempo das animações vem do relógio compartilhado
  // dynamic mesh
  dynB.reset(); FEET.length = 0; SKINQ.length = 0;
  fotoFrame(); if ((!(cam.fp || (FOTO.on && !FOTO.sel)) || (VIAGEM.on && VIAGEM.dist > 3)) && !player.onBus && !(window.__net && window.__net.drawMe && window.__net.drawMe(dynB))) buildPlayer(dynB, player, MY_LOOK);
  if (cam.fp && player.car) { const K = frame(player.x, floorAt(player.x, player.z) + 0.02, player.z, player.a), c = hex('#e3e6ea');   // guidão em primeira pessoa
    const S = BIKES[bikeKind(player)]; beam(dynB, P(K, S.bar[0], S.bar[1], -S.bar[2]), P(K, S.bar[0], S.bar[1], S.bar[2]), 0.035, c); }
  if (window.__net) window.__net.frame(dynB, dt);
  for (const f of FLY_SPOTS) for (let k = 0; k < 7; k++) {
    const ph = t * (2.2 + k * 0.37) + k * 1.9, r = 0.25 + 0.18 * Math.sin(t * 1.3 + k);
    const fx = f.x + Math.cos(ph) * r, fz = f.z + Math.sin(ph * 1.1) * r, fy = f.y + 0.12 + 0.22 * (0.5 + 0.5 * Math.sin(t * 3.1 + k * 2.3));
    box(dynB, frame(fx, fy, fz, ph), -0.035, 0.035, 0, 0.04, -0.03, 0.03, hex('#101010'), hex('#101010'), F_UNLIT);
  }
  if (!BOTICO.n) BOTICO.n = NPCS.find(n => n.style === 'botico');
  if (!WORLD_PUPPET) boticoFrame(dt); else if (BOTICO.n && BOTICO.n.spd) BOTICO.n.ph = (BOTICO.n.ph || 0) + dt * BOTICO.n.spd * 4.2;
  for (const n of NPCS) {
    if (n.home && n.style !== 'caudinho') {   // Portela
      portelaUpdate(n);
      const poi = POIS.find(p => p.n === 'Portela'), px_ = n.hidden ? 1e6 : n.x; if (poi && (poi.x !== px_ || poi.z !== n.z)) { poi.x = px_; poi.z = n.z; poi.gy = undefined; }   // dentro da guarita: sem o nome flutuando
      if (!n.riding && n.mountK === undefined && PORTELA_PARK) buildProp(dynB, 'bike', PORTELA_PARK.x, PORTELA_PARK.z, PORTELA_PARK.a, { y: PORTELA_PARK.y });
      { const G = GUARITA_TV; if (G && Math.hypot(player.x - G.door.x, player.z - G.door.z) < 90) {   // porta de abrir (dobradiça do lado da janela), abre para fora
          const T = G.T, z = G.wf + 0.01, o = G.open || 0, q = (u0, u1, y0, y1, c, dz) => dynB.quad(P(T, u0, y0, z + (dz || 0)), P(T, u1, y0, z + (dz || 0)), P(T, u1, y1, z + (dz || 0)), P(T, u0, y1, z + (dz || 0)), N(T, 0, 0, 1), c, F_PLAIN);
          if (o > 0.01) { q(0.3, 1.3, 0.25, 2.3, hex('#1e1b17')); q(0.38, 1.22, 0.25, 0.95, hex('#3a2f22'), 0.002); q(0.45, 0.7, 1.0, 1.55, hex('#4a3d2a'), 0.003); }   // vão escuro com um pouco da luz de dentro
          const an = o * 1.75, ca = Math.cos(an), sa = Math.sin(an), ax = [T.ax[0] * ca + T.az[0] * sa, 0, T.ax[2] * ca + T.az[2] * sa], az = [-T.ax[0] * sa + T.az[0] * ca, 0, -T.ax[2] * sa + T.az[2] * ca];
          const D = { o: P(T, 0.3, 0.25, z + 0.03), ax, ay: [0, 1, 0], az }, ST = hex('#6c7d95'), ST2 = hex('#5a6a80'), DK = hex('#3c4657');
          box(dynB, D, 0.02, 1.0, 0, 2.05, -0.03, 0.03, ST, ST2);                                       // folha da porta
          for (const [y0, y1] of [[0.15, 0.95], [1.1, 1.9]]) for (const sd of [-1, 1]) box(dynB, D, 0.12, 0.9, y0, y1, sd * 0.03 - 0.006, sd * 0.03 + 0.006, ST2, ST2);   // almofadas (dos dois lados)
          for (const sd of [-1, 1]) { box(dynB, D, 0.82, 0.88, 0.95, 1.0, sd * 0.04 - 0.012, sd * 0.04 + 0.012, hex('#c9ccd1'), hex('#c9ccd1')); box(dynB, D, 0.84, 0.86, 0.85, 0.92, sd * 0.035 - 0.008, sd * 0.035 + 0.008, DK, DK); }   // maçaneta e fechadura
          for (const y of [0.25, 1.8]) box(dynB, D, -0.01, 0.04, y, y + 0.12, -0.04, 0.04, DK, DK); } }   // dobradiças
      { const h = window.__sky ? window.__sky.h : 12, G = GUARITA_TV;   // 22h–23h30: luz da TV piscando pela janela
        if (G && h >= 22.1 && h < 23.5 && Math.hypot(player.x - G.door.x, player.z - G.door.z) < 45) {
          const sc = Math.floor(t / 2.7), cut = Math.floor(t * 3.1), r1 = Math.sin(sc * 12.9898) * 43758.5, r2 = Math.sin(cut * 78.233 + sc) * 12345.6, a = r1 - Math.floor(r1), b = r2 - Math.floor(r2);
          const base = [[150, 190, 255], [225, 235, 255], [170, 230, 190], [255, 220, 170], [195, 175, 255]][Math.floor(a * 5)], k = 0.75 + 0.25 * b, col = base.map(v => Math.min(255, Math.round(v * k)));
          const T = G.T, wf = G.wf + 0.012, q = (u0, u1, y0, y1, c) => dynB.quad(P(T, u0, y0, wf), P(T, u1, y0, wf), P(T, u1, y1, wf), P(T, u0, y1, wf), N(T, 0, 0, 1), c, F_GLOW);
          q(-1.38, -0.22, 0.97, 1.98, col.map(v => Math.round(v * 0.7)));
          q(-1.1, -0.45, 1.15, 1.7, col);   // brilho mais forte no meio (a tela lá dentro)
          for (const u of [-1.0, -0.6]) q(u - 0.025, u + 0.025, 0.97, 1.98, [40, 44, 52]);   // grades continuam escuras na frente da luz
          q(-1.38, -0.22, 1.45, 1.5, [40, 44, 52]);
          const pa = P(T, -1.5, 0.03, G.wf + 0.1), pb = P(T, -0.1, 0.03, G.wf + 0.1), pc = P(T, 0.1, 0.03, G.wf + 1.6), pd = P(T, -1.7, 0.03, G.wf + 1.6);   // reflexo fraco no chão em frente à janela
          dynB.quad(pa, pb, pc, pd, UP, col.map(v => Math.round(v * 0.22 + 25)), F_GLOW); } }
    }
    const dx = player.x - n.x, dz = player.z - n.z, dd = Math.hypot(dx, dz), NPn = nearestP(n.x, n.z);
    let want = 0;
    if (NPn.d < 14) { want = Math.atan2(NPn.p.z - n.z, NPn.p.x - n.x) - n.base; while (want > Math.PI) want -= 2 * Math.PI; while (want < -Math.PI) want += 2 * Math.PI; want = Math.max(-1.3, Math.min(1.3, want)); }
    if (n.walking || n.cspd > 0 || (n.cs && n.cs.st !== 'idle')) want = 0;
    n.look += (want - n.look) * Math.min(1, dt * 4);
    if (n.style === 'caudinho') { caudCasa(n); const poi = POIS.find(p => p.n === 'Caudinho'); if (poi) { const px_ = n.hidden ? 1e6 : n.x; if (poi.x !== px_ || poi.z !== n.z) { poi.x = px_; poi.z = n.z; poi.gy = undefined; } } }
    if (n.hidden) { n.show = false; n.near = false; continue; }
    if (n.style === 'caudinho') caudinhoUpdate(n, dt);
    npcWatch(n, dd);
    if (n.mountK !== undefined) buildMount(dynB, n, t); else if (n.riding) buildRider(dynB, n, t); else buildNPC(dynB, n, t);
    // fala: ao chegar perto, uma fala com contexto (hora, tempo, memória...); quem fica por ali ouve mais algumas, uma a cada ~5 s
    const smart = !n.riding && (n.name === 'Portela' || n.style === 'caudinho'), nowS = performance.now() / 1000;
    if (dd < (n.r || 6) && !n.near) { n.near = true;
      if (smart) { n.lines = n.style === 'caudinho' ? caudinhoLines(n) : portelaLines(n); n.lk = 0; n.line = n.lines[0]; n.lineT = nowS; }
      else { const L = n.says || SAYS; n.line = L[(n.k = ((n.k || 0) + 1)) % L.length]; } }
    else if (smart && n.near && n.lines && nowS - n.lineT > 5.5 && n.lk < n.lines.length - 1) { n.lk++; n.line = n.lines[n.lk]; n.lineT = nowS; }
    if (dd > (n.r || 6) + 2) n.near = false;
    n.show = dd < (n.r || 6);
    if (n.react) { const e = nowS - n.react.t0; if (e > n.react.d) n.react = null; else if (e > 0 && dd < 14) { n.show = true; n.rline = n.react.line; } }
    if (!n.react) n.rline = null;
    if (n.forceLine) { n.rline = n.forceLine; n.show = dd < 35; }
  }
  if (WORLD_PUPPET) worldPuppetApply(dt);
  gateFrame(dynB, dt);
  vhsFrame(dynB, t); photoFrame(dynB, t);
  gate489Frame(dynB, dt); gate9Frame(dynB, dt); casaCaudFrame(dynB); gate389gFrame(dynB, dt); aedbGatesFrame(dynB, dt); bolaFrame(dynB, dt); damaFrame(dynB, dt); if (SITIO_DATA) sitioFrame(dynB); busFrame(dynB, dt); bichosFrame(dynB, now / 1000); bichosPop(dynB, dt); expoBichosFrame(dynB, dt);
  beagleFrame(dynB, dt, t); natalFrame(dynB, dt, t); festaFrame(dynB, dt, t);
  benchFrame();
  if (WORLD_PUPPET) worldPuppetFrame(dynB, dt, t); else dogsFrame(dynB, dt, t);
  petFrame(dynB, dt);
  { const SKY = window.__sky = skyState();
    if (SKY.night > 0.05) for (const p of PROPS) if ((p.k === 'luminaria' || p.k === 'poste') && Math.abs(p.x - player.x) < 300 && Math.abs(p.z - player.z) < 300) {   // lâmpadas acesas
      const T = frame(p.x, surfAt(p.x, p.z), p.z, p.a), g = Math.round(150 + 105 * SKY.night), c = [g, Math.round(g * 0.86), Math.round(g * 0.6)];
      if (p.k === 'luminaria') box(dynB, T, 1.42, 2.08, 6.52, 6.6, -0.22, 0.22, c, c, F_GLOW);
      else { box(dynB, T, 2.4, 3.0, 7.48, 7.57, -0.19, 0.19, c, c, F_GLOW); box(dynB, T, 2.47, 2.93, 7.42, 7.48, -0.14, 0.14, c, c, F_GLOW); }
    }
    drawSky(dynB, [player.x, groundAt(player.x, player.z) + 2, player.z], SKY); wxDraw(dynB, SKY); ambFrame(dt, SKY); }
  for (const c of traffic) { if (c.off) continue; c.wr = ((c.wr || 0) + (c.v || 0) * dt / 0.31) % 6.2832; const br = (c.v || 0) < (c.vp || 0) - 0.02 * 60 * dt || (c.v || 0) < 0.3; c.vp = c.v || 0; if (farOff(c.x, c.z, 300)) continue; const ce = CAM_EYE || [player.x, 0, player.z];
    if (Math.hypot(c.x - ce[0], c.z - ce[2]) > 90) carLow(dynB, groundFrame(c.x, c.z, c.a_, 0.0), c.col); else carMesh(dynB, groundFrame(c.x, c.z, c.a_, 0.0), c.col, { wr: c.wr, brake: br }); }
  skyMB.reset(); skyMsgFrame(skyMB, t);
  if (skyMB.n) { gl.bindBuffer(gl.ARRAY_BUFFER, skyMVBO); gl.bufferData(gl.ARRAY_BUFFER, new Uint8Array(skyMB.buf, 0, skyMB.n * 20), gl.DYNAMIC_DRAW); }
  gl.bindBuffer(gl.ARRAY_BUFFER, dynVBO);
  gl.bufferData(gl.ARRAY_BUFFER, new Uint8Array(dynB.buf, 0, dynB.n * 20), gl.DYNAMIC_DRAW);
  const dynM = { vbo: dynVBO, n: dynB.n };

  // camera
  const gy = floorAt(player.x, player.z) + (player.jy || 0) * 0.7 + (player.climbY || 0) + (player.by || 0);
  camY += (gy - camY) * Math.min(1, dt * 8);
  const cp = Math.cos(cam.pitch), sp = Math.sin(cam.pitch);
  let eye, tgt;
  if (cam.fp) { // primeira pessoa: olhos na altura da cabeça (ou do objeto, no esconde-esconde)
    const eh = (window.__net && window.__net.eyeH && window.__net.eyeH()) || (player.car ? 1.6 * PSC : 1.68 * PSC);
    const fx = Math.cos(player.a), fz = Math.sin(player.a);
    eye = player.car ? [player.x + fx * 0.15 - fz * 0.38, camY + eh, player.z + fz * 0.15 + fx * 0.38] : [player.x + fx * 0.12, camY + eh, player.z + fz * 0.12];
    tgt = [eye[0] - Math.sin(cam.yaw) * cp, eye[1] - sp, eye[2] - Math.cos(cam.yaw) * cp];
  } else {
    tgt = [player.x, camY + (player.car ? 1.2 : 1.3 * PSC), player.z];
    if (window.__hunt && window.__hunt.shoulder()) { tgt[0] += Math.cos(cam.yaw) * 0.9; tgt[2] -= Math.sin(cam.yaw) * 0.9; tgt[1] += 0.35; }   // mira por cima do ombro
    // olhando para cima: a câmera para de descer (fica baixa, atrás do jogador, mais perto) e só o olhar sobe
    const PL = 0.14, up = Math.max(0, PL - cam.pitch), pe = Math.max(cam.pitch, PL), de = cam.dist * (1 - 0.55 * Math.min(1, up / 0.7));
    eye = [tgt[0] + Math.sin(cam.yaw) * Math.cos(pe) * de, tgt[1] + Math.sin(pe) * de, tgt[2] + Math.cos(cam.yaw) * Math.cos(pe) * de];
    eye[1] = Math.max(eye[1], groundAt(eye[0], eye[2]) + 1.5);
    if (up > 0) { const L = Math.hypot(tgt[0] - eye[0], tgt[1] - eye[1], tgt[2] - eye[2]); tgt = [eye[0] - Math.sin(cam.yaw) * cp * L, eye[1] - sp * L, eye[2] - Math.cos(cam.yaw) * cp * L]; }
  }
  if (window.__camOv) { eye = window.__camOv.eye; tgt = window.__camOv.tgt; }   // câmera livre (prévias e testes)
  const VG = viagemCam(eye, tgt, dt); if (VG) { eye = VG.eye; tgt = VG.tgt; } VIAGEM.dist = VG ? VG.dist : 0; const CD = VG ? VG.dist : cam.dist;   // viagem pelo mapa (21b)
  const CZ = VG ? null : caraCam(eye, tgt, dt); if (CZ) { eye = CZ[0]; tgt = CZ[1]; }   // ajuste do rosto (18d): zoom no rosto do personagem
  const FC = VG || window.__camOv ? null : fotoCam(cv.width / cv.height, dt); if (FC) { eye = FC[0]; tgt = FC[1]; }   // câmera do celular (20c)
  CAM_EYE = eye; VIAGEM.olho = [eye, tgt];
  if (window.__net && window.__net.setCam) window.__net.setCam(eye, tgt);
  const CAM_N = FC ? 0.08 : window.__camOv || CZ ? 0.03 : cam.fp ? 0.3 : 1.0, fov0 = cam.fp ? 0.95 : cam.dist > 60 ? 0.6 : 0.75, proj = persp(FC ? FC[2] : VG ? fov0 + (0.6 - fov0) * VG.k : fov0, cv.width / cv.height, CAM_N, 2600);
  if (CZ) { proj[8] = -CZ[2]; proj[9] = -CZ[3]; }   // o rosto cai no meio do quadro da telinha, e não no meio da tela
  const VP = CARA.VP = mul(proj, lookAt(eye, tgt, [0, 1, 0]));
  if (window.__vhsProj) window.__vhsProj(VP);
  if (window.__skyProj) window.__skyProj(VP);
  let fogR = (cam.fp || FOTO.on) && !VG ? [220, 760] : [Math.max(220, CD * 3), Math.max(760, CD * 6)];
  if (LITE) fogR = [fogR[0] * 0.55, fogR[1] * 0.55];
  if (WX.rain > 0.02) fogR = [fogR[0] * (1 - 0.45 * WX.rain), fogR[1] * (1 - 0.3 * WX.rain)];   // chuva: tudo mais enevoado   // modo leve: neblina mais perto = muito menos coisa desenhada

  // shadow pass
  const SR = Math.min(VG ? 260 : 170, Math.ceil((70 + CD * 1.2) / 10) * 10), sx0 = VG ? tgt[0] : player.x, sz0 = VG ? tgt[2] : player.z, sk0 = VG ? 0.35 * (1 - VG.k) : 0.35;
  const sc = [sx0 - Math.sin(cam.yaw) * SR * sk0, VG ? tgt[1] : gy, sz0 - Math.cos(cam.yaw) * SR * sk0];
  const SKY = window.__sky || skyState(), LD = SKY.lightDir;
  const sEye = [sc[0] + LD[0] * 400, sc[1] + LD[1] * 400, sc[2] + LD[2] * 400];
  const sProj = ortho(-SR, SR, -SR, SR, 50, 800);
  let SVP = mul(sProj, lookAt(sEye, sc, CEU_POLO));
  { // a grade do mapa de sombra fica presa a um ponto fixo PERTO do jogador (de 32 em 32 m): presa ao centro do mundo, ela escorregava vários pontos por segundo conforme o sol andava, e as sombras tremiam
    const o = xform(SVP, [Math.round(sx0 / 32) * 32, Math.round(sc[1] / 16) * 16, Math.round(sz0 / 32) * 32]); const hs = SMS / 2;
    const ox = (Math.round(o[0] * hs) - o[0] * hs) / hs, oy = (Math.round(o[1] * hs) - o[1] * hs) / hs;
    SVP[12] += ox; SVP[13] += oy;
  }
  if (shadowsOn) {
    gl.bindFramebuffer(gl.FRAMEBUFFER, smFB); gl.viewport(0, 0, SMS, SMS);
    gl.clearColor(1, 1, 1, 1); gl.clear(gl.COLOR_BUFFER_BIT | gl.DEPTH_BUFFER_BIT);
    gl.enable(gl.DEPTH_TEST); gl.disable(gl.CULL_FACE);
    gl.useProgram(PS); gl.uniformMatrix4fv(SU.uSVP, false, SVP);
    gl.enableVertexAttribArray(SLOC.aP);
    const lim = SR * 1.45 + 75;
    for (const c of natalMalhas(true)) { if (c.det || c.lod === 2 || Math.abs(c.cx - sc[0]) > lim || Math.abs(c.cz - sc[2]) > lim) continue; if (c.lod === 1 && Math.hypot(c.cx - eye[0], c.cz - eye[2]) > LOD_R()) continue; if (!boxVisible(SVP, c.bb)) continue; bindShadow(c.m); drawM(c.m); PERF.stri += c.m.n / 3; }
    bindShadow(dynM); gl.drawArrays(gl.TRIANGLES, 0, dynM.n); drawSkinQ(false);
    gl.bindFramebuffer(gl.FRAMEBUFFER, null);
  }
  // main pass
  const PORT = window.__portrait, REF = REF_ON(); if (REF && !HM_TEX) buildHM(); const POSTON = REF && POST && !PORT; if (POSTON) { POST.ensure(); gl.bindFramebuffer(gl.FRAMEBUFFER, POST.fb); }
  gl.viewport(0, 0, cv.width, cv.height);   // só para gerar as prévias dos personagens (fundo magenta, sem cenário)
  gl.colorMask(true, true, true, true); if (PORT) gl.clearColor(1, 0, 1, 1); else gl.clearColor(SKY.fog[0], SKY.fog[1], SKY.fog[2], 1); gl.clear(gl.COLOR_BUFFER_BIT | gl.DEPTH_BUFFER_BIT);
  gl.colorMask(true, true, true, false);   // o alfa fica 1 (opaco) em tudo; só o buraco do telão mexe nele
  gl.enable(gl.DEPTH_TEST); gl.disable(gl.CULL_FACE);
  gl.useProgram(PM);
  gl.uniformMatrix4fv(U.uVP, false, VP); gl.uniformMatrix4fv(U.uSVP, false, SVP);
  gl.uniform3fv(U.uL, LD); gl.uniform3fv(U.uEye, eye); gl.uniform3fv(U.uFog, SKY.fog); gl.uniform2fv(U.uFogR, fogR);
  gl.uniform1f(U.uGfx, GFX_NOVO ? 1 : 0); gl.uniform1f(U.uT, t); gl.uniform3f(U.uPl, player.x, 0, player.z); gl.uniform1f(U.uGR, grassR()); gl.uniform1f(U.uLv, 22); gl.uniform1f(U.uShadowOn, shadowsOn && SKY.shadowK > 0 ? 1 : 0);
  gl.uniform3fv(U.uSunC, SKY.sunC); gl.uniform3fv(U.uAmbC, SKY.ambC); gl.uniform3fv(U.uTint, SKY.tint); gl.uniform1f(U.uNight, SKY.night); gl.uniform1f(U.uWin, SKY.h == null ? 0 : winFrac(SKY.h >= 22 || SKY.h < 5 ? SKY.h : Math.max(5, Math.min(21.9, SKY.hb))));
  gl.uniform4fv(U.uLamp, lampState(SKY, tgt[0], tgt[2]));
  gl.uniform1f(U.uSNo, 2 * SR / SMS * 1.5);   // empurrão da sombra pela normal: 1,5 pixel do mapa de sombra
  { const a = new Float32Array(48); FEET.forEach((F, i) => a.set(F, i * 4)); gl.uniform4fv(U.uFt, a); }
  gl.uniform1f(U.uRef, REF && HM_TEX ? 1 : 0); if (REF && HM_TEX) { gl.activeTexture(gl.TEXTURE2); gl.bindTexture(gl.TEXTURE_2D, HM_TEX); gl.uniform1i(U.uHM, 2); gl.uniform4fv(U.uHMO, HM_O); }
  gl.activeTexture(gl.TEXTURE0); gl.bindTexture(gl.TEXTURE_2D, smTex); gl.uniform1i(U.uSM, 0);
  gl.activeTexture(gl.TEXTURE3); gl.bindTexture(gl.TEXTURE_2D, SKIN_TEX[0]); gl.activeTexture(gl.TEXTURE4); gl.bindTexture(gl.TEXTURE_2D, SKIN_TEX[1]); gl.activeTexture(gl.TEXTURE5); gl.bindTexture(gl.TEXTURE_2D, SKIN_TEX[2]); gl.activeTexture(gl.TEXTURE6); gl.bindTexture(gl.TEXTURE_2D, SKIN_TEX[3]); gl.activeTexture(gl.TEXTURE7); gl.bindTexture(gl.TEXTURE_2D, SKIN_TEX[4]); gl.activeTexture(gl.TEXTURE0);
  gl.uniform1i(U.uSkin, 3); gl.uniform1i(U.uSkin2, 4); gl.uniform1i(U.uSkin3, 5); gl.uniform1i(U.uSkin4, 6); gl.uniform1i(U.uSkin5, 7);
  { const L = i => SKIN_OWN[i] && SKIN_OWN[i].albedo ? 1 : 0.35; gl.uniform4f(U.uSkA, L(0), L(1), L(2), L(3)); gl.uniform1f(U.uSkB, L(4)); }   // quanto da luz do jogo cada pele leva   // peles dos personagens 3D
  gl.enableVertexAttribArray(LOC.aP); gl.enableVertexAttribArray(LOC.aN); gl.enableVertexAttribArray(LOC.aC); gl.enableVertexAttribArray(LOC.aX);
  const SER = inSerrinha(player.x, player.z);   // na Serrinha não se desenha o chão grande nem as montanhas do bairro
  const F2B = !window.__noSort;   // de perto para longe: o que fica escondido atrás nem chega a ser pintado (economiza a placa de vídeo)
  if (!F2B && !PORT && !SER) { bindMain(groundM); gl.drawArrays(gl.TRIANGLES, 0, groundM.n); }
  if (F2B) { bindMain(dynM); gl.drawArrays(gl.TRIANGLES, 0, dynM.n); drawSkinQ(true); }
  const vis = fogR[1] + 80, VIS = [];
  const fwx = -Math.sin(cam.yaw), fwz = -Math.cos(cam.yaw);
  if (!PORT) for (const c of natalMalhas(false)) {
    const b = c.bb, nx = Math.max(b[0], Math.min(eye[0], b[3])), nz = Math.max(b[2], Math.min(eye[2], b[5]));
    if (Math.hypot(nx - eye[0], nz - eye[2]) > (c.nat ? Math.min(vis, LITE ? c.nat * 0.5 : c.nat) : c.det ? (LITE ? 45 : 75) : vis)) continue;
    if (c.lod) { const near = Math.hypot(c.cx - eye[0], c.cz - eye[2]) <= LOD_R(); if ((c.lod === 1) !== near) continue; }
    if (!boxVisible(VP, b)) continue;
    c.dd = Math.hypot(nx - eye[0], nz - eye[2]); VIS.push(c);
  }
  if (F2B) VIS.sort((a, b) => a.dd - b.dd);
  for (const c of VIS) { bindMain(c.m); drawM(c.m); PERF.tri += c.m.n / 3; PERF.calls++; }
  if (!F2B) { bindMain(dynM); gl.drawArrays(gl.TRIANGLES, 0, dynM.n); drawSkinQ(true); }
  if (F2B && !PORT && !SER) { bindMain(groundM); gl.drawArrays(gl.TRIANGLES, 0, groundM.n); }
  if (!PORT) { const gm = grassFrame(); if (gm) { bindMain(gm); gl.drawArrays(gl.TRIANGLES, 0, gm.n); } }
  if (!PORT && !SER) { const bm = expoBichosLonge(); if (bm) { bindMain(bm); gl.drawArrays(gl.TRIANGLES, 0, bm.n); } }   // bichos do parque de exposições parados de longe
  if (skyMB.n && !PORT) { gl.uniform1f(U.uFade, SKYMSG ? 1 - (SKYMSG.fade || 0) : 1); bindMain({ vbo: skyMVBO, n: skyMB.n }); gl.drawArrays(gl.TRIANGLES, 0, skyMB.n); }
  if (!PORT && !SER) { bindMain(farM); gl.drawArrays(gl.TRIANGLES, 0, farM.n); }
  caraFrame(); CARA_GL.draw(VP, 1);   // rostos da câmera na frente das cabeças
  telaoFrame(VP, dt); if (!PORT && TELAO.ifr && TELAO.vis) TEL_HOLE.draw(VP, TELAO.cn);   // buraco do telão: o vídeo aparece por trás
  gl.colorMask(true, true, true, true);
  if (POSTON) POST.draw(CAM_N, 2600);


  ceuNomes(VP, [player.x, groundAt(player.x, player.z) + 2, player.z]);
  // labels
  for (const p of POIS) { if (!p.el) continue;
    const d = Math.hypot(p.x - player.x, p.z - player.z);
    if (p.gy === undefined) p.gy = groundAt(p.x, p.z);
    const q = xform(VP, [p.x, p.y + p.gy, p.z]);
    const show = q[3] > 0 && Math.abs(q[0]) < 1.1 && Math.abs(q[1]) < 1.1 && (p.big ? d < 420 : p.npc ? (d < 45 && d > 6) : d < 260) && (p.big ? cam.dist > 30 || d > 60 : true);
    if (show) { p.el.style.display = 'block'; p.el.style.transform = `translate(${(q[0] * 0.5 + 0.5) * innerWidth}px,${(-q[1] * 0.5 + 0.5) * innerHeight}px) translate(-50%,-100%)`; }
    else p.el.style.display = 'none';
  }
  for (const n of NATAL.on ? NPCS.concat(NATAL.gente) : FESTA.id ? NPCS.concat(FESTA.D.gente) : NPCS) {
    const q = xform(VP, [n.x, n.y + (n.style === 'note' ? 0.9 : 2.45), n.z]);
    if (!n.el) { n.el = document.createElement('div'); n.el.className = 'bubble' + (n.style === 'caudinho' ? ' mad' : n.style === 'note' ? ' note' : ''); document.getElementById('labels').appendChild(n.el); }
    if (n.style !== 'note') n.el.classList.toggle('mad', n.style === 'caudinho' || !!(n.rline && n.react && n.react.mad));   // ofendido: balão vermelho
    if (n.show && q[3] > 0) { n.el.style.display = 'block'; { const ln = n.rline || n.line; if (n.el.dataset.l !== ln) { n.el.dataset.l = ln; n.el.innerHTML = (n.name ? '<b>' + n.name + ':</b> ' : '') + ln; } } n.el.style.transform = `translate(${(q[0] * 0.5 + 0.5) * innerWidth}px,${(-q[1] * 0.5 + 0.5) * innerHeight}px) translate(-50%,-115%)`; }
    else n.el.style.display = 'none';
  }
  for (let i = FLOATS.length - 1; i >= 0; i--) {   // textos flutuando (buzina, latido)
    const f = FLOATS[i], a = (performance.now() - f.t0) / f.dur;
    if (a > 1 || FLOATS.length > 12 && i === 0) { if (f.el) f.el.remove(); FLOATS.splice(i, 1); continue; }
    if (!f.el) { f.el = document.createElement('div'); f.el.className = 'lbl emo ' + f.cls; f.el.textContent = f.txt; document.getElementById('labels').appendChild(f.el); }
    const q = xform(VP, [f.x, f.y + a * 0.6, f.z]);
    if (q[3] > 0 && Math.abs(q[0]) < 1.2 && Math.abs(q[1]) < 1.2) { f.el.style.display = 'block'; f.el.style.opacity = 1 - a * a; f.el.style.transform = `translate(${(q[0] * 0.5 + 0.5) * innerWidth}px,${(-q[1] * 0.5 + 0.5) * innerHeight}px) translate(-50%,-100%)`; }
    else f.el.style.display = 'none';
  }
  for (const d of DOGS.concat(BEAGLE.d ? [BEAGLE.d] : [])) {   // nome dos cães quando o jogador chega perto
    const nm = DOG_NAMES[d.kind]; if (!nm) continue;
    if (!d.el) { d.el = document.createElement('div'); d.el.className = 'lbl dog'; d.el.textContent = '🐾 ' + nm; lblLayer.appendChild(d.el); }
    const dd = Math.hypot(d.x - player.x, d.z - player.z), q = xform(VP, d.hc ? [d.hc[0], d.hc[1] + 0.08, d.hc[2]] : [d.x, surfAt(d.x, d.z) + 0.7, d.z]);
    if (dd < 7 && q[3] > 0 && Math.abs(q[0]) < 1.1 && Math.abs(q[1]) < 1.1) { d.el.style.display = 'block'; d.el.style.transform = `translate(${(q[0] * 0.5 + 0.5) * innerWidth}px,${(-q[1] * 0.5 + 0.5) * innerHeight}px) translate(-50%,-100%)`; }
    else d.el.style.display = 'none';
  }
  if (window.__net) window.__net.labels(VP);
  emoteLabels(VP);
  hudT += dt; if (hudT > 0.2) { hudT = 0; updateHUD(); drawMini(); }
  PERF.js = PERF.js * 0.9 + (performance.now() - now) * 0.1; PERF.dyn = dynM.n / 3;
  frames++; fpsT += dt; if (fpsT > 1) { fps = frames / fpsT; frames = 0; fpsT = 0; document.getElementById('fps').textContent = Math.round(fps) + ' fps'; }
  requestAnimationFrame(frame_);
}
if (window.mdcLoadDone) window.mdcLoadDone(); else document.getElementById('load').style.display = 'none';
simplifyLater();
updateHUD(); drawMini();
requestAnimationFrame(frame_);
window.__game = { aedbGates: () => AEDB_GATES, botico: () => BOTICO, floorAt: (x, z) => floorAt(x, z), player, cam, totalV, NPCS, DOGS, PROPS, gate: () => GATE116, beagle: () => BEAGLE, gate489: () => GATE489, gate389g: () => GATE389G, gate9: () => GATE9, bench: () => BENCH, skymsg: () => SKYMSG, vhs: () => ({ pos: vhsPos(), near: VHS.near, vis: VHS.vis, sx: VHS.tapes[0].sx, sy: VHS.tapes[0].sy, open: VHS.open, tapes: VHS.tapes, cur: VHS.cur && VHS.cur.video }), PROPDEF, freeAt, groundAt, demRaw, SEGS, setPixel: p => { pixel = p; resize(); }, traffic, stats: () => ({ totalV, chunks: meshes.length, houses: W.houses.length, trees: W.trees.length, traffic: traffic.length, shadowOK }) };
})();
