/* Liga a cena à tela inicial do MedQuest. Usa do app: S (dados) e view (tela atual). */
(() => {
const app = document.getElementById('app');
const dados = () => ({ days: S.days, goal: S.goal });
const cena = CenaMedQuest.criar({ dados });

const css = document.createElement('style');
css.textContent = `
.cena-cartao{margin:0 0 14px}
.cena-info{padding:10px 2px 0;text-align:left}
.cena-info p{margin:0;display:flex;flex-wrap:wrap;justify-content:space-between;gap:2px 12px;font-size:.86rem;color:var(--mut)}
.cena-barra{height:6px;margin-top:10px;border-radius:6px;background:var(--in);overflow:hidden}
.cena-barra i{display:block;height:100%;border-radius:inherit;background:var(--acc);transition:width .5s}`;
document.head.append(css);

const cartao = document.createElement('div');
cartao.className = 'cena-cartao';
cartao.innerHTML = '<div class="cena-info"><p><span></span></p><div class="cena-barra" role="progressbar" aria-label="Volume da semana para a planta florescer" aria-valuemin="0" aria-valuemax="100"><i></i></div></div>';
cartao.prepend(cena.el);
const detalhe = cartao.querySelector('span'), barra = cartao.querySelector('.cena-barra');
const plural = (n, um, varios) => `${n} ${n === 1 ? um : varios}`;

function atualizar() {
  const r = CenaMedQuest.resumoDaPlanta(dados());
  const dias = Math.max(0, r.diasParaBom - r.sequencia), itens = Math.max(0, r.itensParaBom - r.semana);
  const falta = [dias && plural(dias, 'dia seguido', 'dias seguidos'), itens && plural(itens, 'item', 'itens')].filter(Boolean).join(' e ');
  detalhe.textContent = r.nivel === 'bom' ? `Sequência de ${plural(r.sequencia, 'dia', 'dias')}` : `Para florescer: ${falta}`;
  const pct = Math.min(100, Math.round(100 * r.semana / r.itensParaBom));
  barra.firstChild.style.width = pct + '%';
  barra.setAttribute('aria-valuenow', pct);
}

/* o app reescreve #app a cada redesenho; o cartão é o mesmo e volta para o lugar */
function montar() {
  if (view !== 'home' || cartao.parentNode === app) return;
  const cabecalho = app.querySelector(':scope > header');
  if (cabecalho) { atualizar(); cabecalho.after(cartao); }
}
new MutationObserver(montar).observe(app, { childList: true });
montar();
})();
