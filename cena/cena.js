/* Cena MedQuest: quarto animado que acompanha o relógio e a constância nos estudos.
   Uso: const cena = CenaMedQuest.criar({ base: 'cena/img/', dados: () => ({ days, goal }) });
        document.body.append(cena.el);
   As imagens já chegam recortadas e estabilizadas; aqui só se escolhe o estado e se desenha. */
(() => {
'use strict';

/* ---------- regras (edite aqui) ---------- */
const PERIODOS = [[0, 'noite'], [5, 'amanhecer'], [7, 'dia'], [17, 'entardecer'], [19, 'noite']]; // [hora de início, nome]
const TRANSICAO_MIN = 20;                    // o céu e a luz se misturam nos primeiros minutos de cada período
const CLIMA = { chuva: .12, neve: .03 };     // chance por bloco de 2 h da noite (19h às 5h)
const PLANTA = { dias: 5, volumeBom: 5, volumeMinimo: 1 }; // volumes em múltiplos da meta diária, somando 7 dias

/* ---------- composição: base de 1344 × 756; x = centro, y = base, a = altura do quadro original ---------- */
const L = 1344, A = 756;
// só o desktop corta o quarto (21:9, logo acima da prateleira baixa); no celular ele aparece inteiro
const DESKTOP = matchMedia('(min-width:700px) and (min-height:500px)'); // mesma regra do layout do app
const corte = () => DESKTOP.matches ? { y: 153, a: 576, sala: '_desk' } : { y: 0, a: A, sala: '' };
const JANELA = [344, 84, 460, 348];          // recorte do céu (x, y, largura, altura)
const POS = {
  clima:   { x: 574, y: 432, a: 536 },
  pessoa:  { x: 737, y: 733, a: 458 },
  planta:  { x: 1136.5, y: 464, a: 187, giro: 2, espelhar: true },
  gatoDia: { x: 1041, y: 756, a: 175 },
  gatoNoite: { x: 300.5, y: 746, a: 175 },
};

/* ---------- animações ---------- */
// pausa/fim em segundos; suave mistura um quadro no seguinte; ritmo acelera e freia o ciclo
const ANIM = {
  folhear: { fps: 1, vaivem: true, suave: true, ritmo: true },
  virarPagina: { fps: 5, pausa: 1, fim: .6, suave: true, ritmo: true },
  planta_ruim: { fps: 1, pausa: 2, suave: true, ritmo: true },
  planta_medio: { fps: 5, pausa: 2, suave: true, ritmo: true },
  planta_bom: { fps: 4, pausa: 2, suave: true, ritmo: true },
  gato: { fps: 3, pausa: 1, vaivem: true, suave: true, ritmo: true, respirar: true },
  chuva: { fps: 7, suave: true, opacidade: .26 },
  neve: { fps: 5, suave: true, opacidade: .37 },
};

/* ---------- folhas de sprites (4 colunas) ----------
   n = quadros; w,h = tamanho do quadro recortado; q = quadro original; r = recorte dentro dele (x, y, l, a) */
const FOLHAS = {
  casual_1: {"n":8,"w":234,"h":321,"q":[352,352],"r":[0.1392,0.05682,0.66477,0.91193]},
  casual_2: {"n":8,"w":235,"h":321,"q":[352,352],"r":[0.13636,0.05682,0.66761,0.91193]},
  pijama_1: {"n":8,"w":297,"h":417,"q":[444,444],"r":[0.13514,0.03153,0.66892,0.93919]},
  pijama_2: {"n":8,"w":299,"h":417,"q":[444,444],"r":[0.13063,0.03153,0.67342,0.93919]},
  planta_ruim: {"n":8,"w":261,"h":290,"q":[364,360],"r":[0.21429,0.11944,0.71703,0.80556]},
  planta_medio: {"n":8,"w":259,"h":290,"q":[364,360],"r":[0.21154,0.11944,0.71154,0.80556]},
  planta_bom: {"n":8,"w":338,"h":314,"q":[364,360],"r":[0.03846,0.10833,0.92857,0.87222]},
  gato: {"n":8,"w":301,"h":138,"q":[352,352],"r":[0.06818,0.35795,0.85511,0.39205]},
  chuva: {"n":8,"w":352,"h":352,"q":[352,352],"r":[0,0,1,1]},
  neve: {"n":8,"w":352,"h":352,"q":[352,352],"r":[0,0,1,1]}
};

/* ---------- estado a partir do relógio e dos estudos ---------- */
const chaveDia = d => d.toLocaleDateString('sv');
const diasAtras = (d, n) => { const x = new Date(d); x.setHours(12); x.setDate(x.getDate() - n); return x; };

function periodo(d) {
  const h = d.getHours();
  let i = PERIODOS.length - 1;
  while (PERIODOS[i][0] > h) i--;
  const [inicio, nome] = PERIODOS[i];
  const min = (h - inicio) * 60 + d.getMinutes();
  const anterior = PERIODOS[(i || PERIODOS.length) - 1][1];
  const mistura = anterior !== nome && min < TRANSICAO_MIN ? min / TRANSICAO_MIN : 1;
  return { nome, anterior, mistura };
}

/* sorteio estável: recarregar a página não muda o tempo lá fora */
function sorteio(texto) {
  let h = 2166136261;
  for (const c of texto) h = Math.imul(h ^ c.charCodeAt(0), 16777619);
  h = Math.imul(h ^ (h >>> 16), 2246822507);
  h = Math.imul(h ^ (h >>> 13), 3266489909);
  return ((h ^ (h >>> 16)) >>> 0) / 4294967296;
}

function climaDe(d) {
  if (periodo(d).nome !== 'noite') return null;
  const noite = chaveDia(new Date(d - 12 * 36e5));         // a madrugada pertence à noite anterior
  const bloco = Math.floor(((d.getHours() + 5) % 24) / 2); // 19h = bloco 0
  const s = sorteio(noite + '#' + bloco);
  return s < CLIMA.neve ? 'neve' : s < CLIMA.neve + CLIMA.chuva ? 'chuva' : null;
}

/* 'ruim' | 'medio' | 'bom'. Questões (n) e flashcards (c) contam igualmente. */
function resumoDaPlanta({ days = {}, goal = 20 } = {}, hoje = new Date()) {
  const itens = k => (days[k]?.n || 0) + (days[k]?.c || 0);
  const estudados = Object.keys(days).filter(itens).sort();
  let i = itens(chaveDia(hoje)) ? 0 : 1, sequencia = 0;     // hoje ainda pode ser estudado
  while (itens(chaveDia(diasAtras(hoje, i++)))) sequencia++;
  let semana = 0;
  for (let n = 0; n < 7; n++) semana += itens(chaveDia(diasAtras(hoje, n)));
  const meta = goal > 0 ? goal : 20;
  const novato = estudados[0] > chaveDia(diasAtras(hoje, 7));
  const nivel = !estudados.length ? 'ruim'                  // a planta começa seca
    : !sequencia || (!novato && semana < PLANTA.volumeMinimo * meta) ? 'ruim'
    : sequencia >= PLANTA.dias && semana >= PLANTA.volumeBom * meta ? 'bom' : 'medio';
  return { nivel, sequencia, semana, diasParaBom: PLANTA.dias, itensParaBom: PLANTA.volumeBom * meta };
}
const nivelDaPlanta = (dados, hoje) => resumoDaPlanta(dados, hoje).nivel;

/* ---------- desenho ---------- */
function quadroEm(a, n, segundos) {
  const ordem = [...Array(n).keys()];
  if (a.vaivem) ordem.push(...ordem.slice(1, -1).reverse());
  const N = ordem.length, pausa = a.pausa || 0, fim = a.fim || 0, ciclo = pausa + N / a.fps + fim;
  let r = (segundos % ciclo) - pausa;
  if (r < 0) return { i: ordem[0] };
  if (fim) { // segura o último quadro
    const alvo = (N - 1 + (a.suave ? .5 : 1)) / N;
    let lo = 0, hi = 1;
    for (let k = 0; k < 20; k++) {
      const m = (lo + hi) / 2;
      if ((a.ritmo ? m - .6 * Math.sin(2 * Math.PI * m) / (2 * Math.PI) : m) < alvo) lo = m; else hi = m;
    }
    const inicio = lo * N / a.fps;
    if (r >= inicio) { if (r < inicio + fim) return { i: ordem[N - 1] }; r -= fim; }
  }
  let f = r * a.fps / N;
  if (a.ritmo) f -= .6 * Math.sin(2 * Math.PI * f) / (2 * Math.PI);
  const u = f * N, k = Math.floor(u) % N, mistura = a.suave ? Math.max(0, (u % 1) * 2 - 1) : 0;
  return { i: ordem[k], j: ordem[(k + 1) % N], mistura };
}
const duracao = (a, n) => (a.pausa || 0) + (a.fim || 0) + (a.vaivem ? 2 * n - 2 : n) / a.fps;

function criar({ base = 'cena/img/', dados = () => ({}), agora = () => new Date() } = {}) {
  const el = document.createElement('div');
  el.className = 'cena-mq';

  el.style.cssText = 'width:100%;overflow:hidden;border-radius:16px;background:#1d2036';
  const tela = document.createElement('canvas');
  tela.style.cssText = 'display:block;width:100%;height:100%';
  tela.setAttribute('role', 'img');
  el.append(tela);
  const ctx = tela.getContext('2d');
  const proporcao = () => { el.style.aspectRatio = L + '/' + corte().a; };
  proporcao();
  const rascunho = document.createElement('canvas'), rx = rascunho.getContext('2d');
  const imagens = new Map();
  const calmo = matchMedia('(prefers-reduced-motion: reduce)');
  let forcado = {}, estado = null, visivel = false, pedido = 0, ultimo = 0;

  function imagem(nome) {
    let i = imagens.get(nome);
    if (!i) {
      i = new Image();
      i.onload = () => desenhar(performance.now());
      i.onerror = () => setTimeout(() => imagens.delete(nome), 10000); // tenta de novo mais tarde
      i.src = base + nome + '.webp';
      imagens.set(nome, i);
    }
    return i;
  }

  function calcular() {
    const d = new Date(agora());
    if (forcado.hora != null) d.setHours(forcado.hora, 30);
    const p = periodo(d), noite = p.nome === 'noite';
    const clima = forcado.clima !== undefined ? (noite ? forcado.clima : null) : climaDe(d);
    const planta = forcado.planta || nivelDaPlanta(dados(), agora());
    const roupa = noite ? 'pijama' : 'casual';
    const usa = ['ceu_' + p.nome, 'sala_' + p.nome + corte().sala, roupa + '_1', roupa + '_2', 'planta_' + planta, 'gato'];
    if (p.mistura < 1) usa.push('ceu_' + p.anterior, 'sala_' + p.anterior + corte().sala);
    if (clima) usa.push(clima);
    return { ...p, noite, clima, planta, roupa, usa, corte: corte() };
  }

  /* desenha um sprite na posição da composição */
  function sprite(nome, anim, pos, t) {
    const f = FOLHAS[nome], img = imagens.get(nome);
    const alt = pos.a, larg = alt * f.q[0] / f.q[1];
    const [cx, cy, cl, ca] = f.r;
    const { i, j, mistura } = quadroEm(anim, f.n, t);
    const recorte = n => [(n % 4) * f.w, Math.floor(n / 4) * f.h, f.w, f.h];
    let fonte = img, [sx, sy] = recorte(i);
    if (mistura) {
      if (rascunho.width !== f.w || rascunho.height !== f.h) { rascunho.width = f.w; rascunho.height = f.h; }
      rx.globalCompositeOperation = 'copy';
      rx.globalAlpha = 1 - mistura;
      rx.drawImage(img, ...recorte(i), 0, 0, f.w, f.h);
      rx.globalCompositeOperation = 'lighter';
      rx.globalAlpha = mistura;
      rx.drawImage(img, ...recorte(j), 0, 0, f.w, f.h);
      fonte = rascunho; sx = sy = 0;
    }
    ctx.save();
    ctx.globalAlpha = anim.opacidade ?? 1;
    ctx.translate(pos.x, pos.y);
    if (pos.giro) { ctx.translate(0, -alt / 2); ctx.rotate(pos.giro * Math.PI / 180); ctx.translate(0, alt / 2); }
    const r = anim.respirar && !calmo.matches ? Math.sin(t * Math.PI / 2) : 0;
    ctx.scale((pos.espelhar ? -1 : 1) * (1 - r * .004), 1 + r * .012);
    ctx.drawImage(fonte, sx, sy, f.w, f.h, -larg / 2 + cx * larg, -alt + cy * alt, cl * larg, ca * alt);
    ctx.restore();
  }

  function fundo(tipo, sufixo, e, ...onde) {
    if (e.mistura < 1) ctx.drawImage(imagens.get(tipo + e.anterior + sufixo), ...onde);
    ctx.globalAlpha = e.mistura;
    ctx.drawImage(imagens.get(tipo + e.nome + sufixo), ...onde);
    ctx.globalAlpha = 1;
  }

  function desenhar(ms) {
    const novo = calcular();
    const prontas = novo.usa.map(imagem).every(i => i.complete && i.naturalWidth);
    if (prontas) estado = novo; // enquanto carrega, mantém a cena anterior
    const e = estado;
    if (!e || !tela.width) return;
    const t = calmo.matches ? 0 : ms / 1000;

    ctx.setTransform(-tela.width / L, 0, 0, tela.height / e.corte.a, tela.width, -e.corte.y * tela.height / e.corte.a); // a composição é espelhada
    ctx.imageSmoothingQuality = 'high';
    fundo('ceu_', '', e, ...JANELA);
    if (e.clima) sprite(e.clima, ANIM[e.clima], POS.clima, t);
    fundo('sala_', e.corte.sala, e, 0, 0, L, A);

    const animacoes = [ANIM.folhear, ANIM.virarPagina];             // animação 1, depois 2, em loop
    const d = animacoes.map((a, n) => duracao(a, FOLHAS[e.roupa + '_' + (n + 1)].n));
    let r = t % (d[0] + d[1]);
    const n = r < d[0] ? 0 : 1;
    sprite(e.roupa + '_' + (n + 1), animacoes[n], POS.pessoa, n ? r - d[0] : r);
    sprite('planta_' + e.planta, ANIM['planta_' + e.planta], POS.planta, t);
    sprite('gato', ANIM.gato, e.noite ? POS.gatoNoite : POS.gatoDia, t);

    const rotulo = `Quarto de estudos, ${e.nome === 'dia' ? 'de dia' : e.nome === 'noite' ? 'à noite' : 'no ' + e.nome}` +
      `${e.clima ? ', com ' + e.clima : ''}. Planta em estado ${e.planta === 'medio' ? 'médio' : e.planta}.`;
    if (tela.getAttribute('aria-label') !== rotulo) tela.setAttribute('aria-label', rotulo);
  }

  /* anima só quando a cena está na tela */
  function laco(ms) {
    pedido = requestAnimationFrame(laco);
    if (ms - ultimo < (calmo.matches ? 30000 : 33)) return;
    ultimo = ms;
    desenhar(ms);
  }
  function ligar() {
    cancelAnimationFrame(pedido);
    pedido = 0;
    if (visivel && !document.hidden) { ultimo = -1e9; pedido = requestAnimationFrame(laco); }
  }
  new IntersectionObserver(l => { visivel = l[l.length - 1].isIntersecting; ligar(); }).observe(el);
  document.addEventListener('visibilitychange', ligar);
  function medir() {
    const w = Math.min(2016, Math.round(el.clientWidth * (devicePixelRatio || 1)));
    const h = Math.round(w * corte().a / L);
    if (!w || (w === tela.width && h === tela.height)) return;
    tela.width = w;
    tela.height = h;
    desenhar(performance.now());
  }
  new ResizeObserver(medir).observe(el);
  DESKTOP.addEventListener('change', () => { proporcao(); medir(); desenhar(performance.now()); });

  return {
    el,
    /* para testes: {hora: 0–23, planta: 'ruim'|'medio'|'bom', clima: 'chuva'|'neve'|null}; {} volta ao automático */
    forcar(o = {}) { forcado = o; desenhar(performance.now()); },
    get estado() { return estado; },
  };
}

window.CenaMedQuest = { criar, nivelDaPlanta, resumoDaPlanta, climaDe, periodo };
})();
