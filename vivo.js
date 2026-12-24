/* Contagem em curso: lê os pontos que os guardas marcam na app de mapa e atualiza esta página.
   Fica num ficheiro à parte: não se perde quando os dados desta app são atualizados. Não contém dados. */
(function () {
  'use strict';
  if (typeof D === 'undefined' || typeof TABS === 'undefined' || typeof FN === 'undefined') return;
  const API = 'https://script.google.com/macros/s/AKfycbwMzYePkr6xlA_AUtC2h79X4NgiDhENSI-tH47WO-dvU9uyE7aoBl33Ath4bZRxNoXa/exec';
  const ler = (k, d) => { try { const v = JSON.parse(localStorage.getItem(k)); return v == null ? d : v; } catch (e) { return d; } };
  const por = (k, v) => { try { localStorage.setItem(k, JSON.stringify(v)); } catch (e) {} };
  const api = async (acao, d) => { const r = await (await fetch(API, {method: 'POST', body: JSON.stringify(Object.assign({}, d || {}, {acao, chave: ler('gp_chave', '')})), headers: {'Content-Type': 'text/plain;charset=utf-8'}, redirect: 'follow'})).json(); if (r && r.erro) throw new Error(r.erro); return r; };
  const e = t => String(t == null ? '' : t).replace(/[&<>"]/g, c => ({'&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;'}[c]));
  const oficial = Z.every(z => D.jan[z][String(FN)] != null), SVJ = SV[11] * SV[12];

  // separador novo, logo a seguir ao primeiro
  const sec = document.createElement('section'); sec.id = 't-vivo'; sec.hidden = true; document.querySelector('main').appendChild(sec);
  TABS.push(['t-vivo', 'Contagem']);
  const bt = document.createElement('button'); bt.textContent = 'Contagem ' + FN; bt.setAttribute('aria-selected', false);
  bt.onclick = () => { TABS.forEach(([x]) => { const s = document.getElementById(x); if (s) s.hidden = x !== 't-vivo'; }); [...$('tabs').children].forEach(c => c.setAttribute('aria-selected', c === bt)); buscar(); };
  $('tabs').insertBefore(bt, $('tabs').children[1] || null);

  let zonas = ler('cp_vivo_zonas', null), dados = ler('cp_vivo', null), estado = '', aLer = false, auto = null;
  const zonaEm = (lng, lat) => {
    const d = a => { let r = false; for (let i = 0, j = a.length - 1; i < a.length; j = i++) if ((a[i][1] > lat) !== (a[j][1] > lat) && lng < (a[j][0] - a[i][0]) * (lat - a[i][1]) / (a[j][1] - a[i][1]) + a[i][0]) r = !r; return r; };
    const z = (zonas || []).find(z => z.p.some(p => d(p[0]) && !p.slice(1).some(d))); return z ? z.n : '';
  };
  const hoje = () => { const d = new Date(); return new Date(d - d.getTimezoneOffset() * 60000).toISOString().slice(0, 10); };

  async function buscar() {
    if (aLer) return; if (!ler('gp_chave', '')) { estado = 'Abra primeiro o separador GIS neste aparelho, para esta página poder ler a contagem.'; desenhar(); return; }
    aLer = true;
    try {
      const l = await api('listar'), re = new RegExp('^Contagem (?:de )?Janeiro (?:de )?' + FN + '$', 'i');
      if (!zonas) { const i = l.find(x => /^Zonas[_ ]dos[_ ]Guardas/i.test(x.nome)); if (i) { const r = await api('ler', {id: i.id}); zonas = JSON.parse(r.conteudo).features.filter(f => f.geometry).map(f => ({n: f.properties.nome, p: f.geometry.type === 'Polygon' ? [f.geometry.coordinates] : f.geometry.coordinates})); por('cp_vivo_zonas', zonas); } }
      const c = l.find(x => x.editavel && re.test(String((x.meta && x.meta.nome) || x.nome || '').trim()));
      if (!c) { estado = 'Ainda não há camada da contagem de janeiro de ' + FN + '.'; dados = null; }
      else if (!dados || dados.id !== c.id || dados.mod !== c.mod || !c.mod) {
        const r = await api('ler', {id: c.id});
        dados = {id: c.id, mod: c.mod, p: JSON.parse(r.conteudo).features.filter(f => f.geometry && f.geometry.type === 'Point' && +f.properties.Perdizes > 0).map(f => { const g = f.geometry.coordinates; return [String(f.properties.criado || '').slice(0, 16), zonaEm(g[0], g[1]), +f.properties.Perdizes, f.properties.criado_por_nome || '']; })};
        por('cp_vivo', dados); estado = '';
      } else estado = '';
      if (dados) { dados.lido = new Date().toTimeString().slice(0, 5); por('cp_vivo', dados); }
    } catch (x) { estado = navigator.onLine ? 'Não consegui ler agora a contagem.' : 'Sem rede: mostra-se o último valor lido.'; }
    aLer = false; desenhar();
  }

  function contas() {
    const pts = (dados && dados.p) || [], h = hoje(), dias = {}, zs = {};
    Z.forEach(z => zs[z] = {n: 0, sitios: 0, dia: '', est: 'falta'});
    pts.forEach(([t, z, n]) => { const d = t.slice(0, 10); (dias[d] = dias[d] || {t: 0, z: {}}).t += n; if (zs[z]) { dias[d].z[z] = (dias[d].z[z] || 0) + n; zs[z].n += n; zs[z].sitios++; } });
    // a zona do dia é a que tem a maior parte das perdizes; uma ou outra marcada do outro lado do limite não dá a zona por contada
    Object.keys(dias).sort().forEach(d => Z.forEach(z => { if ((dias[d].z[z] || 0) >= .25 * dias[d].t) { zs[z].dia = d; zs[z].est = d === h ? 'hoje' : 'feita'; } }));
    const s = share(FL), prev = FS[FL][10]; let c = 0, pc = 0, falta = 0; const nz = {hoje: 0, feita: 0, falta: 0};
    Z.forEach(z => { const q = zs[z]; q.prev = prev * s[z]; q.ant = jan(z, String(FL)); nz[q.est]++; if (q.est === 'feita') { c += q.n; pc += q.prev; } });
    const r = nz.feita >= 3 && pc ? c / pc : 1;
    let est = 0; Z.forEach(z => { const q = zs[z]; est += q.est === 'feita' ? q.n : q.est === 'hoje' ? Math.max(q.n, q.prev * r) : q.prev * r; });
    return {zs, nz, c, pc, r, est, prev, tot: pts.reduce((a, p) => a + p[2], 0), fora: pts.filter(p => !p[1]).reduce((a, p) => a + p[2], 0), hoje: (dias[h] || {t: 0}).t};
  }

  function desenhar() {
    const k = contas(), dt = d => d ? d.slice(8, 10) + '/' + d.slice(5, 7) : '', k1 = (t, v, s) => `<div class="kpi"><span class="small muted">${t}</span><b>${v}</b><span class="small muted">${s}</span></div>`, dif = (a, b) => b ? `<td class="${a >= b ? 'up' : 'dn'}">${a >= b ? '+' : ''}${fmt(100 * (a / b - 1))} %</td>` : '<td>–</td>';
    const temEst = k.nz.feita >= 3;
    sec.innerHTML = `<div class="card"><h3 style="margin-top:0">Contagem de janeiro ${FN}</h3>${estado ? `<p class="note">${e(estado)}</p>` : ''}
      <div class="kpis">${k1('Zonas contadas', k.nz.feita + ' de ' + Z.length, k.nz.hoje ? 'hoje: ' + Z.filter(z => k.zs[z].est === 'hoje').join(', ') : k.nz.falta ? 'faltam ' + k.nz.falta : 'terminada')}
      ${k1('Perdizes contadas', fmt(k.tot), k.hoje ? 'hoje: ' + fmt(k.hoje) : k.nz.feita ? 'nas zonas feitas: ' + fmt(k.c) : '')}
      ${k1('Couto em janeiro', fmt(k.est), k.nz.falta + k.nz.hoje ? (temEst ? 'estimativa' : 'previsto pelo modelo') : 'contado')}
      ${k1('Março ' + FN, fmt(k.est * SVJ), 'estimativa')}</div>
      <p class="note">${temEst ? `As zonas já contadas têm ${fmt(100 * k.r)} % do que o modelo previa. As que faltam estão estimadas com a mesma proporção.` : 'As zonas que faltam contar entram com o valor do modelo. A partir de 3 zonas contadas, passam a ser ajustadas pelo que se contou.'}${k.fora ? ` Há ${fmt(k.fora)} perdizes marcadas fora das zonas.` : ''}</p></div>
      <div class="card tw"><table><tr><th class="l">Zona</th><th>Dia</th><th>Contadas</th><th>Modelo</th><th>Diferença</th><th>Janeiro ${FL}</th><th>Contra ${FL}</th></tr>${Z.map(z => { const q = k.zs[z], f = q.est === 'feita'; return `<tr${q.est === 'hoje' ? ' class="hot"' : ''}><td class="l">${z}</td><td>${q.est === 'hoje' ? 'hoje' : f ? dt(q.dia) : '–'}</td><td>${q.est === 'falta' ? '–' : `<b>${fmt(q.n)}</b>`}</td><td>${fmt(q.prev)}</td>${f ? dif(q.n, q.prev) : '<td>–</td>'}<td>${fmt(q.ant)}</td>${f ? dif(q.n, q.ant) : '<td>–</td>'}</tr>`; }).join('')}
      <tr class="tot"><td class="l">Zonas feitas</td><td></td><td>${fmt(k.c)}</td><td>${fmt(k.pc)}</td>${k.pc ? dif(k.c, k.pc) : '<td>–</td>'}<td>${fmt(Z.reduce((a, z) => a + (k.zs[z].est === 'feita' ? k.zs[z].ant : 0), 0))}</td><td></td></tr></table></div>
      <p class="note">${dados && dados.lido ? 'Lido às ' + dados.lido + '. ' : ''}Atualiza-se de minuto a minuto enquanto esta página estiver aberta.</p>`;
    aplicar(k);
  }

  // leva o resultado às previsões
  function aplicar(k) {
    if (oficial || mar('Couto', String(FN)) != null) return;
    const fim = k.nz.feita === Z.length;
    Z.forEach(z => { if (fim) D.jan[z][String(FN)] = k.zs[z].n; else delete D.jan[z][String(FN)]; });
    const meu = ler(SK, {}) || {};
    if (k.nz.feita >= 3 && !meu.m) { auto = Math.round(k.est * SVJ); if (+$('s_m').value !== auto) $('s_m').value = auto; }
    if (!$('t-fc').hidden && document.activeElement.tagName !== 'INPUT') drawFc();
  }
  ['s_m', 's_y', 's_b', 's_z'].forEach(i => $(i).addEventListener(i === 's_z' ? 'change' : 'input', () => { if (auto != null && +$('s_m').value === auto) { const m = ler(SK, {}) || {}; m.m = ''; por(SK, m); } }));

  // valores para comparar no separador Contagens da GestPer
  { const k = contas(); por('cp_vivo_ref', {ano: FN, prev: Object.fromEntries(Z.map(z => [z, Math.round(k.zs[z].prev)])), ant: Object.fromEntries(Z.map(z => [z, k.zs[z].ant]))}); }
  desenhar(); buscar();
  setInterval(() => { if (document.visibilityState === 'visible') buscar(); }, 60000);
  document.addEventListener('visibilitychange', () => { if (document.visibilityState === 'visible') buscar(); });
})();
