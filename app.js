/* Audit Comptable — interface (vanilla JS, sans dépendance) */
(function () {
  'use strict';
  const E = window.AuditEngine;
  const fmt = E.fmt, num = E.num;
  const $ = (s, r) => (r || document).querySelector(s);
  const $$ = (s, r) => Array.from((r || document).querySelectorAll(s));
  const STORE = 'audit-comptable:v1';

  /* ---------------- schéma de saisie ---------------- */
  const SECTIONS = [
    {
      id: 'soc', title: 'Société et capital', hint: 'forme, unité, capital',
      fields: [
        { k: 'nom', label: 'Nom ou référence du dossier', type: 'text', wide: true, ph: 'SARL ALPHA — exercice N' },
        { k: 'exercice', label: 'Exercice', type: 'text', ph: '2026' },
        { k: 'forme', label: 'Forme juridique', type: 'seg', options: ['SARL', 'SA'], hint: 'SARL : loi 5-96 art. 86 (réduction à la clôture de l\'exercice suivant). SA : loi 17-95 art. 357 (deuxième exercice suivant).' },
        { k: 'unite', label: 'Unité de saisie', type: 'seg', options: ['KDH', 'DH'], hint: 'Gardez la même unité pour tous les montants. KDH = milliers de dirhams.' },
        { k: 'capital.souscrit', label: 'Capital souscrit', code: '1111', type: 'num' },
        { k: 'capital.verse', label: 'Capital versé (libéré)', code: '1111 / 1119', type: 'num' },
        { k: 'capital.nonAppele', label: 'Capital souscrit non appelé', code: '1119', type: 'num' },
        { k: 'tauxIs', label: 'Taux d\'IS retenu pour les calculs', type: 'seg', options: ['20', '35'], hint: '20 % : taux normal. 35 % : bénéfice net supérieur à 100 MDH (CGI art. 19-IV).' }
      ]
    },
    {
      id: 'actif', title: 'Bilan — actif', hint: 'total actif', total: 'actif',
      fields: [
        { k: 'actif.nonValeurs', label: 'Immobilisations en non-valeurs', code: '2111 à 2119', type: 'num' },
        { k: 'actif.incorp', label: 'Immobilisations incorporelles (nettes)', code: '22', type: 'num' },
        { k: 'actif.corp', label: 'Immobilisations corporelles (nettes)', code: '23', type: 'num' },
        { k: 'actif.fin', label: 'Immobilisations financières (nettes)', code: '24', type: 'num' },
        { k: 'actif.stocks', label: 'Stocks', code: '31', type: 'num' },
        { k: 'actif.clients', label: 'Clients et comptes rattachés', code: '3421', type: 'num' },
        { k: 'actif.fournDeb', label: 'Fournisseurs débiteurs, avances et acomptes', code: '3411', type: 'num' },
        { k: 'actif.autresCreances', label: 'Autres créances (dont crédit de TVA)', code: '345', type: 'num' },
        { k: 'actif.comptesRatt', label: 'Comptes de régularisation — actif', code: '34', type: 'num' },
        { k: 'actif.treso', label: 'Trésorerie — actif', code: '514', type: 'num' }
      ]
    },
    {
      id: 'passif', title: 'Bilan — passif', hint: 'total passif', total: 'passif',
      fields: [
        { k: 'passif.capital', label: 'Capital social', code: '1111', type: 'num' },
        { k: 'passif.primes', label: 'Primes d\'émission, de fusion, d\'apport', code: '112', type: 'num' },
        { k: 'passif.reserves', label: 'Réserves', code: '114', type: 'num' },
        { k: 'passif.ran', label: 'Report à nouveau (négatif si pertes)', code: '116', type: 'num' },
        { k: 'passif.resultat', label: 'Résultat net de l\'exercice', code: '119', type: 'num' },
        { k: 'passif.subventions', label: 'Subventions d\'investissement', code: '131', type: 'num' },
        { k: 'passif.provRegl', label: 'Provisions réglementées', code: '155', type: 'num' },
        { k: 'passif.dettesFin', label: 'Dettes de financement', code: '14', type: 'num' },
        { k: 'passif.ccAssocies', label: 'Comptes courants d\'associés (créditeurs)', code: '446', type: 'num' },
        { k: 'passif.fournisseurs', label: 'Fournisseurs et comptes rattachés', code: '4411', type: 'num' },
        { k: 'passif.clientsCred', label: 'Clients créditeurs, avances et acomptes', code: '4421', type: 'num' },
        { k: 'passif.dettesFisc', label: 'Dettes fiscales, sociales et autres dettes', code: '45', type: 'num' },
        { k: 'passif.autresDettes', label: 'Autres dettes', code: '448', type: 'num' },
        { k: 'passif.provRisques', label: 'Provisions durables pour risques et charges', code: '151', type: 'num' },
        { k: 'passif.ecartsPassif', label: 'Écarts de conversion — passif', code: '17', type: 'num' },
        { k: 'passif.decouverts', label: 'Trésorerie — passif (découverts)', code: '554', type: 'num' }
      ]
    },
    {
      id: 'cpc', title: 'Compte de produits et charges', hint: 'résultat', total: 'cpc',
      fields: [
        { k: 'cpc.ventes', label: 'Ventes de biens et services', code: '711 à 718', type: 'num' },
        { k: 'cpc.varStocks', label: 'Variation des stocks de produits', code: '713', type: 'num' },
        { k: 'cpc.immoProduites', label: 'Immobilisations produites par l\'entreprise', code: '72', type: 'num' },
        { k: 'cpc.subvExpl', label: 'Subventions d\'exploitation', code: '716', type: 'num' },
        { k: 'cpc.autresProduits', label: 'Autres produits d\'exploitation', code: '718', type: 'num' },
        { k: 'cpc.reprises', label: 'Reprises d\'exploitation, transferts de charges', code: '719', type: 'num' },
        { k: 'cpc.achats', label: 'Achats revendus de marchandises et matières', code: '611/612', type: 'num' },
        { k: 'cpc.autresChargesExt', label: 'Autres charges externes', code: '613/614', type: 'num' },
        { k: 'cpc.impotsTaxes', label: 'Impôts et taxes', code: '616', type: 'num' },
        { k: 'cpc.personnel', label: 'Charges de personnel', code: '617', type: 'num' },
        { k: 'cpc.autresCharges', label: 'Autres charges d\'exploitation', code: '618', type: 'num' },
        { k: 'cpc.dotations', label: 'Dotations d\'exploitation (amortissements, provisions)', code: '619', type: 'num' },
        { k: 'cpc.prodFin', label: 'Produits financiers', code: '73', type: 'num' },
        { k: 'cpc.chgFin', label: 'Charges financières', code: '63', type: 'num' },
        { k: 'cpc.prodNC', label: 'Produits non courants', code: '75', type: 'num' },
        { k: 'cpc.chgNC', label: 'Charges non courantes', code: '65', type: 'num' },
        { k: 'cpc.impot', label: 'Impôt sur les résultats', code: '67', type: 'num' }
      ]
    },
    {
      id: 'cc', title: 'Comptes courants d\'associés', hint: 'plafond fiscal',
      fields: [
        { k: 'cc.montant', label: 'Montant des avances en compte courant', type: 'num' },
        { k: 'cc.taux', label: 'Taux d\'intérêt servi (%)', type: 'num', ph: 'ex. 3' },
        { k: 'cc.interets', label: 'Intérêts comptabilisés dans l\'exercice', type: 'num' },
        { k: 'cc.tauxMax', label: 'Taux maximum déductible (%)', type: 'num', hint: '2,15 % pour 2026 (arrêté n° 231-26 du 6 février 2026, BO n° 7488). Modifiable si l\'arrêté change.' },
        { k: 'cc.bloque', label: 'Compte courant bloqué (quasi-capital)', type: 'seg', options: ['non', 'oui'], hint: 'Bloqué et assimilé à des capitaux propres : il peut alors être présenté comme quasi-capital, mais reste une dette au bilan.' }
      ]
    },
    {
      id: 'banque', title: 'Rapprochement bancaire', hint: 'écart',
      fields: [
        { k: 'banque.soldeComptable', label: 'Solde comptable au 31/12 (grand livre)', type: 'num' },
        { k: 'banque.soldeReleve', label: 'Solde du relevé bancaire au 31/12', type: 'num' },
        { k: 'banque.chequesNonPresentes', label: 'Chèques émis non présentés', type: 'num' },
        { k: 'banque.virementsTransit', label: 'Virements en transit (relevé seulement)', type: 'num' },
        { k: 'banque.fraisNonCompta', label: 'Frais bancaires non comptabilisés', type: 'num' },
        { k: 'banque.erreursCompta', label: 'Erreurs de comptabilisation (+/-)', type: 'num' },
        { k: 'banque.ancienneteJours', label: 'Ancienneté du plus ancien chèque (jours)', type: 'num', hint: 'Présentation sous 20 jours (Code de commerce, art. 268) ; recours du porteur prescrit après 6 mois (art. 295).' }
      ]
    },
    {
      id: 'tva', title: 'Crédit de TVA', hint: 'reconstitution',
      fields: [
        { k: 'tva.creditOuverture', label: 'Crédit de TVA à l\'ouverture', type: 'num' },
        { k: 'tva.tvaFacturee', label: 'TVA facturée au titre de l\'exercice', type: 'num' },
        { k: 'tva.tvaRecuperable', label: 'TVA récupérable de l\'exercice', type: 'num' },
        { k: 'tva.regularisations', label: 'Régularisations (+/-)', type: 'num' },
        { k: 'tva.creditDeclare', label: 'Crédit de TVA à la clôture (déclaré / bilan)', type: 'num' },
        { k: 'tva.caComptable', label: 'Chiffre d\'affaires comptable', type: 'num' },
        { k: 'tva.caTaxable', label: 'Base taxable déclarée à la TVA', type: 'num' }
      ]
    },
    {
      id: 'seuils', title: 'Seuils d\'importance', hint: 'SS / ET / SR',
      fields: [
        { k: 'seuils.base', label: 'Base du seuil de signification', type: 'select', options: [['CA', 'Chiffre d\'affaires'], ['ACTIF', 'Total actif'], ['CP', 'Capitaux propres'], ['MANUEL', 'Montant saisi']] },
        { k: 'seuils.tauxSS', label: 'Seuil de signification (% de la base)', type: 'num' },
        { k: 'seuils.pctET', label: 'Erreur tolérable (% du SS)', type: 'num' },
        { k: 'seuils.pctSR', label: 'Seuil de remontée (% du SS)', type: 'num' },
        { k: 'seuils.ssManuel', label: 'Seuil de signification saisi', type: 'num' }
      ]
    },
    {
      id: 'n1', title: 'Comparatif N-1 (facultatif)', hint: 'tendance',
      fields: [
        { k: 'n1.resultat', label: 'Résultat net N-1', type: 'num' },
        { k: 'n1.sn', label: 'Situation nette N-1', type: 'num' },
        { k: 'n1.ca', label: 'Chiffre d\'affaires N-1', type: 'num' }
      ]
    }
  ];

  /* ---------------- état ---------------- */
  const blank = () => ({
    nom: '', exercice: String(new Date().getFullYear()), forme: 'SARL', unite: 'KDH', tauxIs: '20',
    capital: { souscrit: '', verse: '', nonAppele: '', dateImmo: '' },
    actif: {}, passif: {}, cpc: {},
    cc: { montant: '', taux: '', interets: '', tauxMax: '2.15', bloque: 'non' },
    banque: {}, tva: {},
    seuils: { base: 'CA', tauxSS: '5', pctET: '60', pctSR: '5', ssManuel: '' },
    n1: {}
  });
  let state = load();

  function load() {
    try {
      const raw = localStorage.getItem(STORE);
      if (!raw) return blank();
      const s = JSON.parse(raw);
      return Object.assign(blank(), s, {
        capital: Object.assign(blank().capital, s.capital || {}),
        cc: Object.assign(blank().cc, s.cc || {}),
        seuils: Object.assign(blank().seuils, s.seuils || {})
      });
    } catch (e) { return blank(); }
  }
  let saveTimer = null;
  function save() {
    clearTimeout(saveTimer);
    saveTimer = setTimeout(() => { try { localStorage.setItem(STORE, JSON.stringify(state)); } catch (e) {} }, 200);
  }
  const get = (path) => path.split('.').reduce((o, k) => (o == null ? undefined : o[k]), state);
  function set(path, v) {
    const parts = path.split('.'); const last = parts.pop();
    let o = state;
    parts.forEach((p) => { if (o[p] == null || typeof o[p] !== 'object') o[p] = {}; o = o[p]; });
    o[last] = v;
  }
  const results = () => E.compute(state);
  const U = () => state.unite || 'KDH';

  /* ---------------- vues ---------------- */
  function go(view) {
    $$('.view').forEach((v) => v.classList.toggle('active', v.id === 'view-' + view));
    $$('.tab').forEach((t) => t.setAttribute('aria-current', String(t.dataset.view === view)));
    window.scrollTo(0, 0);
    refresh();
    if (view === 'controles') renderControles();
    if (view === 'export') renderExport();
    if (view === 'accueil') renderAccueil();
  }

  /* ---------------- saisie ---------------- */
  function fieldHTML(f) {
    const v = get(f.k);
    if (f.type === 'seg') {
      const opts = f.options.map((o) => `<button type="button" data-seg="${f.k}" data-val="${o}" aria-pressed="${String(v) === o}">${o}</button>`).join('');
      return `<div class="field wide"><label>${f.label}</label><div class="seg">${opts}</div>${f.hint ? `<div class="hint">${f.hint}</div>` : ''}</div>`;
    }
    if (f.type === 'select') {
      const opts = f.options.map(([val, lab]) => `<option value="${val}"${v === val ? ' selected' : ''}>${lab}</option>`).join('');
      return `<div class="field wide"><label>${f.label}</label><select data-in="${f.k}">${opts}</select>${f.hint ? `<div class="hint">${f.hint}</div>` : ''}</div>`;
    }
    const type = f.type === 'text' ? 'text' : 'text';
    const im = f.type === 'num' ? ' inputmode="decimal" autocomplete="off"' : '';
    return `<div class="field"><label for="f-${f.k}">${f.label}${f.code ? `<span class="code">${f.code}</span>` : ''}</label>
      <input id="f-${f.k}" type="${type}"${im} data-in="${f.k}" value="${v == null ? '' : String(v).replace(/"/g, '&quot;')}" placeholder="${f.ph || ''}" aria-label="${f.label}"></div>`;
  }

  function sectionTotal(sec) {
    const r = results();
    if (sec.total === 'actif') return `${fmt(r.totaux.totalActif)} ${U()}`;
    if (sec.total === 'passif') return `${fmt(r.totaux.totalPassif)} ${U()}`;
    if (sec.total === 'cpc') return `${fmt(r.resultat.resultatNetCalcule)} ${U()}`;
    return sec.hint || '';
  }

  function renderSaisie() {
    const host = $('#saisie-sections');
    host.innerHTML = SECTIONS.map((sec, i) => `
      <details class="acc"${i === 0 ? ' open' : ''} data-sec="${sec.id}">
        <summary><span class="idx">${i + 1}</span><span>${sec.title}</span><span class="hint" data-total="${sec.id}">${sectionTotal(sec)}</span></summary>
        <div class="body">
          ${sec.fields.map(fieldHTML).join('')}
          ${sec.total ? `<div class="subtotal"><span>Total ${sec.total === 'cpc' ? 'résultat net calculé' : sec.total}</span><span data-sub="${sec.id}">${sectionTotal(sec)}</span></div>` : ''}
        </div>
      </details>`).join('');
    host.addEventListener('input', onInput);
    host.addEventListener('change', onInput);
    host.addEventListener('click', onSeg);
  }

  function onSeg(e) {
    const b = e.target.closest('[data-seg]');
    if (!b) return;
    set(b.dataset.seg, b.dataset.val);
    b.parentElement.querySelectorAll('button').forEach((x) => x.setAttribute('aria-pressed', String(x === b)));
    save(); refresh();
  }

  function onInput(e) {
    const el = e.target.closest('[data-in]');
    if (!el) return;
    set(el.dataset.in, el.value);
    save(); refresh();
  }

  function refresh() {
    const r = results();
    SECTIONS.forEach((sec) => {
      const t = $(`[data-total="${sec.id}"]`); if (t) t.textContent = sectionTotal(sec);
      const s = $(`[data-sub="${sec.id}"]`); if (s) s.textContent = sectionTotal(sec);
    });
    const chip = $('#chip');
    if (chip) chip.innerHTML = `<span class="dot" style="background:${r.seuilAtteint ? '#e0574f' : '#2f9e75'}"></span>${state.forme} · SN <b>${fmt(r.sn)}</b> ${r.unite}`;
    const bar = $('#stickybar');
    if (bar) {
      const showBar = $('#view-saisie').classList.contains('active') || $('#view-controles').classList.contains('active');
      bar.classList.toggle('on', showBar);
      document.body.classList.toggle('has-sticky', showBar);
      $('#sb-actif').textContent = fmt(r.totaux.totalActif) + ' ' + r.unite;
      $('#sb-passif').textContent = fmt(r.totaux.totalPassif) + ' ' + r.unite;
      $('#sb-sn').textContent = fmt(r.sn) + ' ' + r.unite;
    }
  }

  /* ---------------- accueil ---------------- */
  function renderAccueil() {
    const has = !!(state.nom || num(state.actif.stocks) || num(state.passif.capital));
    $('#accueil-reprendre').style.display = has ? 'grid' : 'none';
    $('#accueil-reprendre-label').textContent = state.nom ? state.nom : 'Dossier en cours';
  }

  /* ---------------- contrôles ---------------- */
  const badge = (st) => {
    const map = { ok: ['ok', 'Conforme'], warn: ['warn', 'À surveiller'], ko: ['ko', 'Anomalie'], info: ['info', 'Information'], na: ['na', 'Non calculé'] };
    const [c, l] = map[st] || map.na;
    return `<span class="badge ${c}"><span class="dot"></span>${l}</span>`;
  };

  function hasData() {
    return !!(num(state.passif.capital) || num(state.actif.stocks) || num(state.actif.clients) || num(state.cpc.ventes) || num(state.passif.dettesFisc));
  }

  function renderControles() {
    const host = $('#controles-body');
    const r = results();
    if (!hasData()) {
      host.innerHTML = `<div class="card"><h2>Aucune donnée</h2><p class="muted">Saisissez les états de synthèse, ou chargez le cas ALPHA depuis l'accueil.</p><button class="btn primary" data-go="saisie">Aller à la saisie</button></div>`;
      return;
    }
    const sevColor = r.conclusion.niveau === 'critique' ? 'ko' : r.conclusion.niveau === 'alerte' ? 'warn' : 'ok';

    const kpis = `<div class="kpis">
      <div class="kpi ${r.sn < 0 ? 'neg' : ''}"><div class="lab">Situation nette</div><div class="val">${fmt(r.sn)}</div><div class="note">${r.unite} — actif − non-valeurs − dettes</div></div>
      <div class="kpi"><div class="lab">Seuil légal (¼ capital)</div><div class="val">${fmt(r.seuil)}</div><div class="note">${r.unite} — capital ${fmt(r.capital)}</div></div>
      <div class="kpi ${r.seuilAtteint ? 'neg' : 'pos'}"><div class="lab">Écart au seuil</div><div class="val">${fmt(r.ecartSeuil)}</div><div class="note">${r.seuilAtteint ? 'seuil franchi' : 'seuil respecté'}</div></div>
      <div class="kpi"><div class="lab">Anomalies / alertes</div><div class="val">${r.compteurs.critiques} / ${r.compteurs.alertes}</div><div class="note">contrôles de cohérence</div></div>
    </div>`;

    /* --- volet 1 --- */
    const v1 = `<div class="card">
      <div class="card-head"><span class="num">1</span><div><h2>Situation nette et seuil du quart du capital</h2>
      <div class="sub">Loi ${state.forme === 'SA' ? '17-95, art. 357' : '5-96, art. 86'} · ${r.forme}</div></div>
      <span style="margin-left:auto">${badge(r.seuilAtteint ? 'ko' : 'ok')}</span></div>
      <div class="scroll"><table class="tbl">
        <thead><tr><th>Calcul</th><th class="n">Montant (${r.unite})</th></tr></thead>
        <tbody>
          <tr><td>Total de l'actif</td><td class="n">${fmt(r.totaux.totalActif)}</td></tr>
          <tr><td>(−) Immobilisations en non-valeurs</td><td class="n">${fmt(-r.nonValeurs)}</td></tr>
          <tr><td>(−) Total des dettes</td><td class="n">${fmt(-r.totaux.totalDettes)}</td></tr>
          <tr class="total"><td>Situation nette</td><td class="n">${fmt(r.sn)}</td></tr>
          <tr><td>Contrôle : capitaux propres − non-valeurs</td><td class="n">${fmt(r.snControle)}</td></tr>
          <tr><td>Capital social</td><td class="n">${fmt(r.capital)}</td></tr>
          <tr><td>Seuil : ¼ du capital</td><td class="n">${fmt(r.seuil)}</td></tr>
          <tr class="total"><td>Écart situation nette − seuil</td><td class="n">${fmt(r.ecartSeuil)}</td></tr>
        </tbody></table></div>
      <div class="callout ${r.seuilAtteint ? 'ko' : 'ok'}"><b>${r.conclusion.titre}</b>${r.conclusion.texte}</div>
      ${r.forme === 'SARL' ? `<div class="callout"><b>Point de méthode sur le délai</b>Le texte de l'article 86 de la loi 5-96 retient la clôture de l'<b>exercice suivant</b> celui où la perte a été constatée. Certains corrigés appliquent à la SARL le délai de la société anonyme (deuxième exercice suivant) : c'est l'article 357 de la loi 17-95. L'outil retient le texte de la loi ; en soutenance, mieux vaut citer l'article 86 et signaler la divergence.</div>` : ''}
      ${r.seuilAtteint ? `<h3>Procédure légale</h3>
      <ul class="plain">
        <li>Consultation de l'organe compétent dans les <b>trois mois</b> suivant l'approbation des comptes qui font apparaître la perte.</li>
        <li>${r.forme === 'SA' ? 'Conseil d\'administration ou directoire' : 'Associés'} : décision sur la dissolution anticipée ou la poursuite de l\'activité.</li>
        <li>Si la dissolution n'est pas prononcée : réduction du capital d'au moins <b>${fmt(r.montantReduction)} ${r.unite}</b> (pertes non imputées sur les réserves), ${r.delai.texte}.</li>
        <li>Publication dans un journal d'annonces légales, dépôt au greffe et inscription au registre de commerce${r.forme === 'SA' ? ', publication au Bulletin officiel' : ''}.</li>
        <li>À défaut, tout intéressé peut demander la dissolution au tribunal.</li>
      </ul>
      <h3 style="margin-top:14px">Diligences à documenter</h3>
      <ul class="plain">
        <li>Procès-verbal de la décision et preuve de publication, dépôt au greffe et inscription au RC.</li>
        <li>Procès-verbal de l'exercice précédent : le seuil était-il déjà franchi ?</li>
        <li>Lettre de soutien ou engagement écrit de financement des associés, avec montant et durée.</li>
        <li>Plan de trésorerie et prévisions d'exploitation sur douze mois.</li>
        <li>Information dans l'état des informations complémentaires (continuité d'exploitation).</li>
      </ul>` : ''}
    </div>`;

    /* --- volet 1 bis : capital et comptes courants --- */
    const cc = r.cc;
    const v1b = `<div class="card">
      <div class="card-head"><span class="num">1b</span><div><h2>Capital libéré et comptes courants d'associés</h2>
      <div class="sub">Loi ${r.forme === 'SA' ? '17-95, art. 21' : '5-96, art. 51'} · CGI art. 10-II-A-2°</div></div>
      <span style="margin-left:auto">${badge(r.capital.entierementLibere === false || cc.interetsNonDeductibles > 0 ? 'warn' : 'ok')}</span></div>
      <div class="scroll"><table class="tbl">
        <thead><tr><th>Élément</th><th class="n">Valeur</th></tr></thead>
        <tbody>
          <tr><td>Capital souscrit</td><td class="n">${fmt(r.capital.souscrit)} ${r.unite}</td></tr>
          <tr><td>Capital versé</td><td class="n">${fmt(r.capital.verse)} ${r.unite}</td></tr>
          <tr><td>Part libérée</td><td class="n">${r.capital.pctLibere == null ? '—' : fmt(r.capital.pctLibere, 1) + ' %'}</td></tr>
          <tr><td>Capital non appelé</td><td class="n">${fmt(r.capital.nonAppele)} ${r.unite}</td></tr>
          <tr><td>Avances en compte courant</td><td class="n">${fmt(cc.montant)} ${r.unite}</td></tr>
          <tr><td>Plafond des sommes portant intérêts (capital social)</td><td class="n">${fmt(cc.plafondInterets)} ${r.unite}</td></tr>
          <tr><td>Intérêts comptabilisés</td><td class="n">${fmt(cc.interets)} ${r.unite}</td></tr>
          <tr><td>Intérêts déductibles (taux max ${fmt(cc.tauxMax, 2)} %)</td><td class="n">${fmt(cc.interetsDeductibles)} ${r.unite}</td></tr>
          <tr class="total"><td>Réintégration fiscale</td><td class="n">${fmt(cc.interetsNonDeductibles)} ${r.unite}</td></tr>
        </tbody></table></div>
      <div class="callout ${cc.interetsNonDeductibles > 0 ? 'warn' : 'ok'}">
        <b>${cc.interetsNonDeductibles > 0 ? 'Intérêts non déductibles' : 'Pas de réintégration détectée'}</b>
        ${cc.interetsNonDeductibles > 0
          ? `Les intérêts servis aux associés ne sont déductibles que si le capital est entièrement libéré, si les sommes portant intérêts ne dépassent pas le capital social et si le taux ne dépasse pas le taux annuel fixé par arrêté (2,15 % pour 2026). Au-delà, la charge est réintégrée : surcoût d'IS estimé à <b>${fmt(cc.economieIsPerdue)} ${r.unite}</b> au taux de ${cc.tauxIs} %.`
          : `Les conditions du CGI art. 10-II-A-2° sont réunies sur les montants saisis. Vérifier que les intérêts sont bien facturés et encaissés par l'associé.`}
      </div>
      ${r.capital.entierementLibere === false ? `<div class="callout warn"><b>Capital non entièrement libéré</b>Libération minimale : un quart à la constitution, le solde dans les ${r.forme === 'SA' ? 'trois' : 'cinq'} ans de l'immatriculation. Tant que le capital n'est pas entièrement libéré, aucun intérêt de compte courant n'est déductible, et les associés restent débiteurs de la fraction non appelée.</div>` : ''}
    </div>`;

    /* --- volet 2 : banque --- */
    const b = r.banque;
    const v2 = `<div class="card">
      <div class="card-head"><span class="num">2</span><div><h2>Rapprochement bancaire</h2>
      <div class="sub">Code de commerce, art. 268 et 295</div></div>
      <span style="margin-left:auto">${badge(b.saisi ? (b.ok ? 'ok' : 'ko') : 'na')}</span></div>
      ${b.saisi ? `<div class="scroll"><table class="tbl">
        <thead><tr><th>Élément</th><th class="n">Montant</th></tr></thead>
        <tbody>
          <tr><td>Solde comptable (grand livre)</td><td class="n">${fmt(b.soldeComptable, 2)}</td></tr>
          <tr><td>(−) Frais bancaires non comptabilisés</td><td class="n">${fmt(-num(state.banque.fraisNonCompta), 2)}</td></tr>
          <tr><td>(+/−) Erreurs de comptabilisation</td><td class="n">${fmt(num(state.banque.erreursCompta), 2)}</td></tr>
          <tr class="total"><td>Solde comptable ajusté</td><td class="n">${fmt(b.comptableAjuste, 2)}</td></tr>
          <tr><td>Solde du relevé</td><td class="n">${fmt(b.soldeReleve, 2)}</td></tr>
          <tr><td>(−) Chèques non présentés</td><td class="n">${fmt(-num(state.banque.chequesNonPresentes), 2)}</td></tr>
          <tr><td>(+) Virements en transit</td><td class="n">${fmt(num(state.banque.virementsTransit), 2)}</td></tr>
          <tr class="total"><td>Solde du relevé ajusté</td><td class="n">${fmt(b.releveAjuste, 2)}</td></tr>
          <tr class="total"><td>Écart résiduel</td><td class="n">${fmt(b.ecartBanque, 2)}</td></tr>
        </tbody></table></div>
      <div class="callout ${b.ok ? 'ok' : 'ko'}"><b>${b.ok ? 'Comptes rapprochés' : 'Écart non justifié'}</b>
        ${b.ok ? 'L\'état de rapprochement est équilibré : les éléments en suspens expliquent la différence entre la comptabilité et la banque.'
        : `Un écart de ${fmt(b.ecartBanque, 2)} subsiste : rechercher une écriture non comptabilisée, un chèque non enregistré ou une erreur de relevé avant de conclure.`}
      </div>
      ${b.chequePerime ? `<div class="callout warn"><b>Chèque ancien non présenté</b>Le plus ancien chèque non présenté a ${fmt(b.ancienneteCheque)} jours : au-delà des 20 jours de présentation (art. 268), et ${b.chequePrescrit ? 'au-delà des 6 mois de prescription du recours du porteur (art. 295)' : 'proche de la prescription du recours du porteur (art. 295)'}. Vérifier l'existence de la dette et l'opposition éventuelle ; la trésorerie comptable peut être sous-évaluée.</div>` : ''}
      <h3 style="margin-top:14px">Points à documenter</h3>
      <ul class="plain">
        <li>Confirmation bancaire directe : soldes, chèques en circulation, engagements et oppositions.</li>
        <li>Examen des souches de chéquier et de la séquence des numéros.</li>
        <li>Relevés du mois suivant la clôture : les chèques en suspens ont-ils été débités ?</li>
        <li>Justification des virements reçus des associés (soutien ou remboursement d'avances).</li>
      </ul>` : `<p class="muted">Renseignez les soldes comptable et bancaire pour obtenir l'état de rapprochement.</p>`}
    </div>`;

    /* --- volet 3 : TVA --- */
    const t = r.tva;
    const v3 = `<div class="card">
      <div class="card-head"><span class="num">3</span><div><h2>Crédit de TVA</h2>
      <div class="sub">CGI art. 101 (report) et 103 (remboursement)</div></div>
      <span style="margin-left:auto">${badge(t.saisi ? (Math.abs(t.ecartTva) < Math.max(1, t.sr) ? 'ok' : 'warn') : 'na')}</span></div>
      ${t.saisi ? `<div class="scroll"><table class="tbl">
        <thead><tr><th>Mouvement</th><th class="n">Montant (${r.unite})</th></tr></thead>
        <tbody>
          <tr><td>Crédit de TVA à l'ouverture</td><td class="n">${fmt(num(state.tva.creditOuverture))}</td></tr>
          <tr><td>(−) TVA facturée</td><td class="n">${fmt(-num(state.tva.tvaFacturee))}</td></tr>
          <tr><td>(+) TVA récupérable</td><td class="n">${fmt(num(state.tva.tvaRecuperable))}</td></tr>
          <tr><td>(+/−) Régularisations</td><td class="n">${fmt(num(state.tva.regularisations))}</td></tr>
          <tr class="total"><td>Crédit reconstitué à la clôture</td><td class="n">${fmt(t.creditCalcule)}</td></tr>
          <tr><td>Crédit déclaré / au bilan</td><td class="n">${fmt(t.creditDeclare)}</td></tr>
          <tr class="total"><td>Écart</td><td class="n">${fmt(t.ecartTva)}</td></tr>
          <tr><td>Années de TVA facturée pour absorber le crédit</td><td class="n">${t.anneesAbsorption == null ? '—' : fmt(t.anneesAbsorption, 1)}</td></tr>
        </tbody></table></div>
      <div class="callout ${Math.abs(t.ecartTva) < Math.max(1, t.sr) ? 'ok' : 'warn'}"><b>${Math.abs(t.ecartTva) < Math.max(1, t.sr) ? 'Crédit reconstitué cohérent' : 'Écart à expliquer'}</b>
        Le crédit se reporte sur la TVA des déclarations suivantes (art. 101) ; son remboursement n'est ouvert que dans les cas limités de l'article 103 (exonérations avec droit à déduction, régime suspensif). Un crédit de ${fmt(t.creditDeclare)} ${r.unite} représente ${t.anneesAbsorption == null ? '—' : fmt(t.anneesAbsorption, 1)} année(s) de TVA facturée : c'est un actif à évaluer en recouvrabilité, et un point d'information dans l'ETIC.
      </div>
      ${t.caComptable > 0 && t.caTaxable > 0 ? `<div class="callout ${Math.abs(t.ecartCaPct) < 5 ? 'ok' : 'warn'}"><b>CA comptable et base taxable déclarée</b>
        CA comptable ${fmt(t.caComptable)} ${r.unite} — base taxable ${fmt(t.caTaxable)} ${r.unite} — écart ${fmt(t.caComptable - t.caTaxable)} ${r.unite} (${fmt(t.ecartCaPct, 1)} %). Causes à tester : fait générateur à l'encaissement (CGI art. 95), ventes exonérées avec droit à déduction (CGI art. 92-I-28°), taux réduits, avoirs, décalage de période, omission de déclaration.</div>` : ''}
      <h3 style="margin-top:14px">Points à documenter</h3>
      <ul class="plain">
        <li>Rapprocher le crédit du bilan avec les déclarations de TVA des douze mois.</li>
        <li>Reperformer la TVA d'un mois : ventes taxables × taux, TVA déductible sur achats et charges.</li>
        <li>Vérifier les bases exonérées et le droit à déduction (art. 92-I-28°, art. 106).</li>
        <li>Évaluer la recouvrabilité du crédit et son information dans l'ETIC.</li>
      </ul>` : `<p class="muted">Renseignez le crédit d'ouverture, la TVA facturée et la TVA récupérable pour reconstituer le crédit.</p>`}
    </div>`;

    /* --- volet 4 : cohérence et seuils --- */
    const v4 = `<div class="card">
      <div class="card-head"><span class="num">4</span><div><h2>Cohérence des états et seuils d'importance</h2>
      <div class="sub">Bilan, CPC, seuils SS / ET / SR</div></div>
      <span style="margin-left:auto">${badge(r.compteurs.critiques ? 'ko' : r.compteurs.alertes ? 'warn' : 'ok')}</span></div>
      <div class="grid three" style="margin-bottom:6px">
        <div class="kpi"><div class="lab">Seuil de signification</div><div class="val">${fmt(r.seuils.ss)}</div><div class="note">${r.unite} — ${fmt(num(state.seuils.tauxSS) || 5, 1)} % de la base</div></div>
        <div class="kpi"><div class="lab">Erreur tolérable</div><div class="val">${fmt(r.seuils.et)}</div><div class="note">${r.unite} — ${fmt(num(state.seuils.pctET) || 60, 0)} % du SS</div></div>
        <div class="kpi"><div class="lab">Seuil de remontée</div><div class="val">${fmt(r.seuils.sr)}</div><div class="note">${r.unite} — ${fmt(num(state.seuils.pctSR) || 5, 0)} % du SS</div></div>
      </div>
      <p class="small muted">Les seuils suivent la démarche des normes d'audit (importance relative, appréciation du risque, sondage) ; les pourcentages appliqués à la base sont ceux du cabinet ou du cours, modifiables dans la saisie.</p>
      <ul class="checks">${r.checks.map((c) => `<li><span class="mark ${c.statut}">${c.statut === 'ok' ? '✓' : c.statut === 'warn' ? '!' : c.statut === 'ko' ? '×' : 'i'}</span><div><div class="t">${c.label}</div><div class="d">${c.detail}</div>${c.ref ? `<div class="r">${c.ref}</div>` : ''}</div></li>`).join('')}</ul>
    </div>`;

    /* --- ratios --- */
    const vr = `<div class="card">
      <div class="card-head"><span class="num">5</span><div><h2>Ratios et indicateurs</h2>
      <div class="sub">${r.ratios.filter((x) => x.statut === 'ko').length} hors norme sur ${r.ratios.length}</div></div></div>
      <div class="scroll"><table class="tbl">
        <thead><tr><th>Ratio</th><th class="n">Valeur</th><th>Repère</th><th>Lecture</th></tr></thead>
        <tbody>${r.ratios.map((x) => `<tr><td>${x.label}<div class="small muted">${x.formule}</div></td>
          <td class="n">${x.value == null ? '—' : fmt(x.value, Math.abs(x.value) >= 100 ? 0 : 2)} ${x.unit}</td>
          <td>${x.seuil}</td><td>${badge(x.statut)}</td></tr>`).join('')}</tbody></table></div>
    </div>`;

    /* --- continuité --- */
    const vc = `<div class="card">
      <div class="card-head"><span class="num">6</span><div><h2>Continuité d'exploitation</h2>
      <div class="sub">${r.compteurs.aggravants} facteur(s) aggravant(s)</div></div>
      <span style="margin-left:auto">${badge(sevColor)}</span></div>
      <div class="scroll"><table class="tbl">
        <thead><tr><th>Facteur</th><th class="n">Valeur</th><th>Nature</th></tr></thead>
        <tbody>${r.facteurs.map((f) => `<tr><td>${f.label}<div class="small muted">${f.commentaire}</div></td>
          <td class="n">${f.valeur}</td><td>${f.nature === 'aggravant' ? '<span class="badge ko">Aggravant</span>' : f.nature === 'atténuant' ? '<span class="badge ok">Atténuant</span>' : '<span class="badge na">Neutre</span>'}</td></tr>`).join('')}</tbody></table></div>
      <div class="callout ${sevColor}"><b>${r.conclusion.titre}</b>${r.conclusion.texte}</div>
      <h3 style="margin-top:14px">Incidence possible sur le rapport</h3>
      <div class="scroll"><table class="tbl">
        <thead><tr><th>Situation</th><th>Incidence</th></tr></thead>
        <tbody>
          <tr><td>Continuité retenue, soutien documenté, information suffisante dans l'ETIC</td><td>Opinion sans réserve, éventuellement paragraphe d'observation</td></tr>
          <tr><td>Incertitude significative décrite dans l'annexe</td><td>Paragraphe d'observation sur l'incertitude liée à la continuité, sans réserve</td></tr>
          <tr><td>Incertitude non ou mal décrite</td><td>Réserve pour insuffisance d'information</td></tr>
          <tr><td>Continuité inappropriée alors que les comptes sont établis en continuité</td><td>Opinion défavorable</td></tr>
          <tr><td>Article 86 ou 357 non appliqué</td><td>Point à signaler dans le rapport spécial et aux associés ; alerte du commissaire aux comptes (Code de commerce, art. 546 et 547)</td></tr>
        </tbody></table></div>
    </div>`;

    /* --- synthèse --- */
    const vs = `<div class="card">
      <div class="card-head"><span class="num">7</span><div><h2>Synthèse du dossier</h2>
      <div class="sub">${state.nom || 'Dossier sans nom'} · exercice ${state.exercice || '—'} · montants en ${r.unite}</div></div></div>
      <ul class="plain">
        <li>${r.seuilAtteint ? `<b>Seuil du quart du capital franchi</b> : situation nette ${fmt(r.sn)} ${r.unite} contre un seuil de ${fmt(r.seuil)} ${r.unite}.` : `Situation nette ${fmt(r.sn)} ${r.unite} au-dessus du seuil de ${fmt(r.seuil)} ${r.unite}.`}</li>
        <li>${r.capital.entierementLibere === false ? 'Capital non entièrement libéré : intérêts de comptes courants non déductibles.' : 'Capital entièrement libéré (ou non renseigné).'}</li>
        <li>${r.banque.saisi ? (r.banque.ok ? 'Rapprochement bancaire équilibré.' : `Rapprochement bancaire : écart de ${fmt(r.banque.ecartBanque, 2)}.`) : 'Rapprochement bancaire non renseigné.'}</li>
        <li>${r.tva.saisi ? `Crédit de TVA reconstitué ${fmt(r.tva.creditCalcule)} ${r.unite}, écart de ${fmt(r.tva.ecartTva)} ${r.unite} avec le déclaré.` : 'Crédit de TVA non renseigné.'}</li>
        <li>${r.compteurs.critiques} anomalie(s) bloquante(s) et ${r.compteurs.alertes} point(s) à surveiller sur ${r.checks.length} contrôles de cohérence.</li>
      </ul>
      <div class="btn-row two noprint"><button class="btn primary" data-go="export">Exporter le dossier</button><button class="btn" onclick="window.print()">Imprimer / PDF</button></div>
      <p class="small muted" style="margin-top:10px">Outil d'aide à l'analyse : il applique des règles et des tests, mais ne remplace ni le jugement professionnel, ni la vérification des pièces, ni la signature d'un auditeur.</p>
    </div>`;

    host.innerHTML = kpis + v1 + v1b + v2 + v3 + v4 + vr + vc + vs;
  }

  /* ---------------- export ---------------- */
  function download(name, mime, text) {
    const blob = new Blob([text], { type: mime + ';charset=utf-8' });
    const a = document.createElement('a');
    a.href = URL.createObjectURL(blob);
    a.download = name;
    document.body.appendChild(a); a.click();
    setTimeout(() => { URL.revokeObjectURL(a.href); a.remove(); }, 800);
  }

  const esc = (s) => String(s).replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;').replace(/"/g, '&quot;');

  function buildWorkbook() {
    const r = results();
    const rows = [];
    const add = (o) => rows.push(o);
    add({ t: 'h', v: 'Dossier', v2: state.nom || '' });
    add({ t: 'h', v: 'Forme juridique', v2: state.forme });
    add({ t: 'h', v: 'Exercice', v2: state.exercice });
    add({ t: 'h', v: 'Unité', v2: r.unite });
    const cell = (i) => 'C' + (i + 1);
    const numRow = (label, v) => add({ t: 'v', v: label, v2: num(v) });
    const secRow = (label) => add({ t: 's', v: label });
    const formulaRow = (label, formula, style) => add({ t: 'f', v: label, v2: formula, style });

    secRow('BILAN — ACTIF');
    const actifStart = rows.length;
    numRow('Immobilisations en non-valeurs', state.actif.nonValeurs);
    numRow('Immobilisations incorporelles', state.actif.incorp);
    numRow('Immobilisations corporelles', state.actif.corp);
    numRow('Immobilisations financières', state.actif.fin);
    numRow('Stocks', state.actif.stocks);
    numRow('Clients et comptes rattachés', state.actif.clients);
    numRow('Fournisseurs débiteurs', state.actif.fournDeb);
    numRow('Autres créances', state.actif.autresCreances);
    numRow('Comptes de régularisation — actif', state.actif.comptesRatt);
    numRow('Trésorerie — actif', state.actif.treso);
    const actifEnd = rows.length;
    formulaRow('TOTAL ACTIF', `=SUM(${cell(actifStart)}:${cell(actifEnd - 1)})`, 'total');

    secRow('BILAN — PASSIF');
    const passifStart = rows.length;
    numRow('Capital social', state.passif.capital);
    numRow('Primes', state.passif.primes);
    numRow('Réserves', state.passif.reserves);
    numRow('Report à nouveau', state.passif.ran);
    numRow('Résultat net', state.passif.resultat);
    numRow('Subventions d\'investissement', state.passif.subventions);
    numRow('Provisions réglementées', state.passif.provRegl);
    numRow('Dettes de financement', state.passif.dettesFin);
    numRow('Comptes courants d\'associés', state.passif.ccAssocies);
    numRow('Fournisseurs', state.passif.fournisseurs);
    numRow('Clients créditeurs', state.passif.clientsCred);
    numRow('Dettes fiscales et sociales', state.passif.dettesFisc);
    numRow('Autres dettes', state.passif.autresDettes);
    numRow('Provisions pour risques', state.passif.provRisques);
    numRow('Écarts de conversion — passif', state.passif.ecartsPassif);
    numRow('Trésorerie — passif', state.passif.decouverts);
    const passifEnd = rows.length;
    formulaRow('TOTAL PASSIF', `=SUM(${cell(passifStart)}:${cell(passifEnd - 1)})`, 'total');

    secRow('COMPTE DE PRODUITS ET CHARGES');
    const cpcStart = rows.length;
    ['ventes', 'varStocks', 'immoProduites', 'subvExpl', 'autresProduits', 'reprises'].forEach((k) => numRow('Produit — ' + k, state.cpc[k]));
    const produitsEnd = rows.length;
    formulaRow('TOTAL PRODUITS', `=SUM(${cell(cpcStart)}:${cell(produitsEnd - 1)})`, 'sub');
    const chgStart = rows.length;
    ['achats', 'autresChargesExt', 'impotsTaxes', 'personnel', 'autresCharges', 'dotations', 'chgFin', 'chgNC', 'impot'].forEach((k) => numRow('Charge — ' + k, state.cpc[k]));
    const chgEnd = rows.length;
    formulaRow('TOTAL CHARGES', `=SUM(${cell(chgStart)}:${cell(chgEnd - 1)})`, 'sub');
    formulaRow('RÉSULTAT NET CALCULÉ', `=${cell(produitsEnd)}-${cell(chgEnd)}`, 'total');

    secRow('CONTRÔLES CALCULÉS');
    const actifCell = cell(actifEnd);
    const passifCell = cell(passifEnd);
    formulaRow('Situation nette (actif − non-valeurs − dettes)', `=${actifCell}-${passifCell}+${passifCell}-${passifCell}`, 'sub');
    formulaRow('Seuil du quart du capital', `=0.25*${cell(passifStart)}`, 'sub');
    formulaRow('Écart au seuil', `=${actifCell}-${passifCell}`, 'sub');

    const head = '<?xml version="1.0"?>\n<?mso-application progid="Excel.Sheet"?>\n<Workbook xmlns="urn:schemas-microsoft-com:office:spreadsheet" xmlns:ss="urn:schemas-microsoft-com:office:spreadsheet">';
    const styles = `<Styles>
      <Style ss:ID="h"><Font ss:Bold="1" ss:Size="14"/></Style>
      <Style ss:ID="s"><Font ss:Bold="1"/><Interior ss:Color="#EAF1F8" ss:Pattern="Solid"/></Style>
      <Style ss:ID="total"><Font ss:Bold="1"/><Borders><Border ss:Position="Top" ss:LineStyle="Continuous"/></Borders></Style>
      <Style ss:ID="sub"><Font ss:Italic="1"/></Style>
      <Style ss:ID="num"><NumberFormat ss:Format="#,##0.00"/></Style>
    </Styles>`;
    const body = rows.map((row) => {
      const style = row.t === 'h' ? ' ss:StyleID="h"' : row.t === 's' ? ' ss:StyleID="s"' : row.style ? ` ss:StyleID="${row.style}"` : '';
      if (row.t === 'h') return `<Row><Cell${style}><Data ss:Type="String">${esc(row.v)}</Data></Cell><Cell><Data ss:Type="String">${esc(row.v2)}</Data></Cell></Row>`;
      if (row.t === 's') return `<Row><Cell${style}><Data ss:Type="String">${esc(row.v)}</Data></Cell></Row>`;
      if (row.t === 'f') return `<Row><Cell${style}><Data ss:Type="String">${esc(row.v)}</Data></Cell><Cell ss:StyleID="num"><Data ss:Type="Number" ss:Formula="${esc(row.v2)}">0</Data></Cell></Row>`;
      return `<Row><Cell><Data ss:Type="String">${esc(row.v)}</Data></Cell><Cell ss:StyleID="num"><Data ss:Type="Number">${row.v2}</Data></Cell></Row>`;
    }).join('');

    const resultRows = r.checks.map((c) => `<Row><Cell><Data ss:Type="String">${esc(c.label)}</Data></Cell><Cell><Data ss:Type="String">${esc(c.statut)}</Data></Cell><Cell><Data ss:Type="String">${esc(c.detail)}</Data></Cell><Cell><Data ss:Type="String">${esc(c.ref || '')}</Data></Cell></Row>`).join('');
    const ratioRows = r.ratios.map((x) => `<Row><Cell><Data ss:Type="String">${esc(x.label)}</Data></Cell><Cell><Data ss:Type="String">${esc(x.value == null ? '' : x.value)}</Data></Cell><Cell><Data ss:Type="String">${esc(x.unit)}</Data></Cell><Cell><Data ss:Type="String">${esc(x.seuil)}</Data></Cell><Cell><Data ss:Type="String">${esc(x.formule)}</Data></Cell></Row>`).join('');

    return head + styles +
      `<Worksheet ss:Name="Saisie"><Table>${body}</Table></Worksheet>` +
      `<Worksheet ss:Name="Contrôles"><Table><Row><Cell><Data ss:Type="String">Contrôle</Data></Cell><Cell><Data ss:Type="String">Statut</Data></Cell><Cell><Data ss:Type="String">Détail</Data></Cell><Cell><Data ss:Type="String">Référence</Data></Cell></Row>${resultRows}</Table></Worksheet>` +
      `<Worksheet ss:Name="Ratios"><Table><Row><Cell><Data ss:Type="String">Ratio</Data></Cell><Cell><Data ss:Type="String">Valeur</Data></Cell><Cell><Data ss:Type="String">Unité</Data></Cell><Cell><Data ss:Type="String">Repère</Data></Cell><Cell><Data ss:Type="String">Formule</Data></Cell></Row>${ratioRows}</Table></Worksheet>` +
      `</Workbook>`;
  }

  function exportExcel() {
    const name = (state.nom || 'dossier-audit').replace(/[^\w\-]+/g, '-').toLowerCase();
    download(name + '.xls', 'application/vnd.ms-excel', buildWorkbook());
  }

  function exportCsv() {
    const r = results();
    const lines = [['Volet', 'Contrôle', 'Statut', 'Détail', 'Référence']];
    r.checks.forEach((c) => lines.push(['Cohérence', c.label, c.statut, c.detail, c.ref || '']));
    r.ratios.forEach((x) => lines.push(['Ratio', x.label, x.statut, (x.value == null ? '' : x.value) + ' ' + x.unit + ' (repère ' + x.seuil + ')', x.formule]));
    r.facteurs.forEach((f) => lines.push(['Continuité', f.label, f.nature, f.valeur + ' — ' + f.commentaire, '']));
    lines.push(['Synthèse', 'Situation nette', r.seuilAtteint ? 'ko' : 'ok', fmt(r.sn) + ' ' + r.unite, 'seuil ' + fmt(r.seuil)]);
    const csv = lines.map((l) => l.map((c) => '"' + String(c).replace(/"/g, '""') + '"').join(';')).join('\r\n');
    download('resultats-audit.csv', 'text/csv', '\ufeff' + csv);
  }

  function exportSaisie() {
    const rows = [['poste', 'libelle', 'valeur']];
    SECTIONS.forEach((sec) => sec.fields.forEach((f) => {
      if (f.type === 'seg' || f.type === 'select') return;
      rows.push([f.k, f.label, get(f.k) == null ? '' : get(f.k)]);
    }));
    download('saisie-audit.csv', 'text/csv', '\ufeff' + rows.map((l) => l.map((c) => '"' + String(c).replace(/"/g, '""') + '"').join(';')).join('\r\n'));
  }

  /* ---------------- import ---------------- */
  const LABELS = (() => {
    const m = {};
    const norm = (s) => String(s).toLowerCase().normalize('NFD').replace(/[\u0300-\u036f]/g, '').replace(/[^a-z0-9]/g, '');
    SECTIONS.forEach((sec) => sec.fields.forEach((f) => {
      m[norm(f.k)] = f.k;
      m[norm(f.label)] = f.k;
      if (f.code) m[norm(f.code)] = f.k;
    }));
    return m;
  })();

  function importText(text) {
    const norm = (s) => String(s).toLowerCase().normalize('NFD').replace(/[\u0300-\u036f]/g, '').replace(/[^a-z0-9]/g, '');
    let n = 0, ignored = [];
    text.split(/\r?\n/).forEach((line) => {
      if (!line.trim()) return;
      const parts = line.split(/[;\t,]/).map((s) => s.trim().replace(/^"|"$/g, ''));
      if (parts.length < 2) return;
      const key = LABELS[norm(parts[0])];
      const val = parts[1];
      if (key) { set(key, val); n++; } else ignored.push(parts[0]);
    });
    save(); renderSaisie(); refresh();
    return { n, ignored };
  }

  /* ---------------- export view ---------------- */
  function renderExport() {
    const r = results();
    $('#export-summary').innerHTML = `<div class="kpis">
      <div class="kpi"><div class="lab">Dossier</div><div class="val" style="font-size:.95rem">${esc(state.nom || 'Sans nom')}</div><div class="note">${state.forme} · ${state.exercice || '—'}</div></div>
      <div class="kpi"><div class="lab">Situation nette</div><div class="val">${fmt(r.sn)}</div><div class="note">${r.unite}</div></div>
      <div class="kpi"><div class="lab">Contrôles</div><div class="val">${r.checks.length}</div><div class="note">${r.compteurs.critiques} anomalie(s)</div></div>
      <div class="kpi"><div class="lab">Ratios</div><div class="val">${r.ratios.length}</div><div class="note">${r.ratios.filter((x) => x.statut === 'ko').length} hors norme</div></div>
    </div>`;
  }

  /* ---------------- init ---------------- */
  function loadDemo(forme) {
    const d = window.AUDIT_DEMOS && window.AUDIT_DEMOS.alpha;
    if (!d) return;
    const copy = JSON.parse(JSON.stringify(d));
    copy.forme = forme || 'SARL';
    copy.nom = forme === 'SA' ? 'Cas ALPHA — variante SA (mêmes chiffres)' : 'Cas ALPHA — SARL (dossier 1)';
    state = Object.assign(blank(), copy);
    save(); renderSaisie(); refresh(); go('controles');
  }

  function startNew(forme) {
    state = blank(); state.forme = forme; save(); renderSaisie(); refresh(); go('saisie');
  }

  function init() {
    $$('.tab').forEach((t) => t.addEventListener('click', () => go(t.dataset.view)));
    document.addEventListener('click', (e) => {
      const g = e.target.closest('[data-go]');
      if (g) go(g.dataset.go);
    });
    const wire = (id, fn) => { const el = $(id); if (el) el.addEventListener('click', fn); };
    wire('#btn-new-sarl', () => startNew('SARL'));
    wire('#btn-new-sa', () => startNew('SA'));
    wire('#btn-demo', () => loadDemo('SARL'));
    wire('#btn-demo-sa', () => loadDemo('SA'));
    wire('#btn-resume', () => go('saisie'));
    wire('#btn-export-xls', exportExcel);
    wire('#btn-export-csv', exportCsv);
    wire('#btn-export-saisie', exportSaisie);
    wire('#btn-print', () => window.print());
    wire('#btn-import-text', () => {
      const txt = $('#import-text').value;
      const res = importText(txt);
      $('#import-status').textContent = `${res.n} poste(s) importé(s)${res.ignored.length ? ' — ignoré : ' + res.ignored.slice(0, 6).join(', ') : ''}`;
      if (res.n) go('saisie');
    });
    const file = $('#import-file');
    if (file) file.addEventListener('change', () => {
      const f = file.files && file.files[0]; if (!f) return;
      const fr = new FileReader();
      fr.onload = () => {
        const res = importText(String(fr.result || ''));
        $('#import-status').textContent = `${res.n} poste(s) importé(s) depuis ${f.name}`;
        if (res.n) go('saisie');
      };
      fr.readAsText(f, 'utf-8');
    });
    renderSaisie(); renderAccueil(); refresh();
    go('accueil');
  }
  document.addEventListener('DOMContentLoaded', init);
})();
