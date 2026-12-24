/* Audit Comptable — application (vanilla JS, sans dépendance) */
(function () {
  'use strict';
  const E = window.AuditEngine;
  const fmt = E.fmt, num = E.num;
  const $ = (s, r) => (r || document).querySelector(s);
  const $$ = (s, r) => Array.from((r || document).querySelectorAll(s));
  const STORE = 'audit-comptable:v2';

  /* ---------------- schéma ---------------- */
  const SECTIONS = {
    soc: { title: 'Société, capital et impôt', sub: 'Identification du dossier et paramètres de calcul',
      fields: [
        { k: 'nom', label: 'Nom ou référence du dossier', type: 'text', wide: true },
        { k: 'exercice', label: 'Exercice', type: 'text' },
        { k: 'forme', label: 'Forme juridique', type: 'seg', options: ['SARL', 'SA'] },
        { k: 'unite', label: 'Unité de saisie', type: 'seg', options: ['KDH', 'DH'] },
        { k: 'capital.souscrit', label: 'Capital souscrit', code: '1111', type: 'num' },
        { k: 'capital.verse', label: 'Capital versé (libéré)', code: '1111 / 1119', type: 'num' },
        { k: 'capital.nonAppele', label: 'Capital souscrit non appelé', code: '1119', type: 'num' },
        { k: 'tauxIs', label: "Taux d'impôt sur les sociétés", type: 'seg', options: ['20', '35'] }
      ]},
    actif: { title: 'Bilan — actif', sub: 'Montants nets, dans l\'unité choisie', total: 'actif',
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
      ]},
    passif: { title: 'Bilan — passif', sub: 'Capitaux propres et dettes', total: 'passif',
      fields: [
        { k: 'passif.capital', label: 'Capital social', code: '1111', type: 'num' },
        { k: 'passif.primes', label: "Primes d'émission, de fusion, d'apport", code: '112', type: 'num' },
        { k: 'passif.reserves', label: 'Réserves', code: '114', type: 'num' },
        { k: 'passif.ran', label: 'Report à nouveau', code: '116', type: 'num' },
        { k: 'passif.resultat', label: "Résultat net de l'exercice", code: '119', type: 'num' },
        { k: 'passif.subventions', label: "Subventions d'investissement", code: '131', type: 'num' },
        { k: 'passif.provRegl', label: 'Provisions réglementées', code: '155', type: 'num' },
        { k: 'passif.dettesFin', label: 'Dettes de financement', code: '14', type: 'num' },
        { k: 'passif.ccAssocies', label: "Comptes courants d'associés (créditeurs)", code: '446', type: 'num' },
        { k: 'passif.fournisseurs', label: 'Fournisseurs et comptes rattachés', code: '4411', type: 'num' },
        { k: 'passif.clientsCred', label: 'Clients créditeurs, avances et acomptes', code: '4421', type: 'num' },
        { k: 'passif.dettesFisc', label: 'Dettes fiscales, sociales et autres dettes', code: '45', type: 'num' },
        { k: 'passif.autresDettes', label: 'Autres dettes', code: '448', type: 'num' },
        { k: 'passif.provRisques', label: 'Provisions durables pour risques et charges', code: '151', type: 'num' },
        { k: 'passif.ecartsPassif', label: 'Écarts de conversion — passif', code: '17', type: 'num' },
        { k: 'passif.decouverts', label: 'Trésorerie — passif (découverts)', code: '554', type: 'num' }
      ]},
    cpc: { title: 'Compte de produits et charges', sub: 'Produits, charges et résultat', total: 'cpc',
      fields: [
        { k: 'cpc.ventes', label: 'Ventes de biens et services', code: '711 à 718', type: 'num' },
        { k: 'cpc.varStocks', label: 'Variation des stocks de produits', code: '713', type: 'num' },
        { k: 'cpc.immoProduites', label: "Immobilisations produites par l'entreprise", code: '72', type: 'num' },
        { k: 'cpc.subvExpl', label: "Subventions d'exploitation", code: '716', type: 'num' },
        { k: 'cpc.autresProduits', label: "Autres produits d'exploitation", code: '718', type: 'num' },
        { k: 'cpc.reprises', label: "Reprises d'exploitation, transferts de charges", code: '719', type: 'num' },
        { k: 'cpc.achats', label: 'Achats revendus de marchandises et matières', code: '611/612', type: 'num' },
        { k: 'cpc.autresChargesExt', label: 'Autres charges externes', code: '613/614', type: 'num' },
        { k: 'cpc.impotsTaxes', label: 'Impôts et taxes', code: '616', type: 'num' },
        { k: 'cpc.personnel', label: 'Charges de personnel', code: '617', type: 'num' },
        { k: 'cpc.autresCharges', label: "Autres charges d'exploitation", code: '618', type: 'num' },
        { k: 'cpc.dotations', label: "Dotations d'exploitation", code: '619', type: 'num' },
        { k: 'cpc.prodFin', label: 'Produits financiers', code: '73', type: 'num' },
        { k: 'cpc.chgFin', label: 'Charges financières', code: '63', type: 'num' },
        { k: 'cpc.prodNC', label: 'Produits non courants', code: '75', type: 'num' },
        { k: 'cpc.chgNC', label: 'Charges non courantes', code: '65', type: 'num' },
        { k: 'cpc.impot', label: 'Impôt sur les résultats', code: '67', type: 'num' }
      ]},
    cc: { title: "Comptes courants d'associés", sub: 'Avances, intérêts et plafond fiscal', fields: [
        { k: 'cc.montant', label: 'Montant des avances en compte courant', type: 'num' },
        { k: 'cc.taux', label: "Taux d'intérêt servi (%)", type: 'num' },
        { k: 'cc.interets', label: "Intérêts comptabilisés dans l'exercice", type: 'num' },
        { k: 'cc.tauxMax', label: 'Taux maximum déductible (%)', type: 'num' },
        { k: 'cc.bloque', label: 'Compte courant bloqué (quasi-capital)', type: 'seg', options: ['non', 'oui'] }
      ]},
    banque: { title: 'Rapprochement bancaire', sub: 'Soldes comptable et bancaire au 31 décembre', fields: [
        { k: 'banque.soldeComptable', label: 'Solde comptable au 31/12 (grand livre)', type: 'num' },
        { k: 'banque.soldeReleve', label: 'Solde du relevé bancaire au 31/12', type: 'num' },
        { k: 'banque.chequesNonPresentes', label: 'Chèques émis non présentés', type: 'num' },
        { k: 'banque.virementsTransit', label: 'Virements en transit (relevé seulement)', type: 'num' },
        { k: 'banque.fraisNonCompta', label: 'Frais bancaires non comptabilisés', type: 'num' },
        { k: 'banque.erreursCompta', label: 'Erreurs de comptabilisation (+/−)', type: 'num' },
        { k: 'banque.ancienneteJours', label: 'Ancienneté du plus ancien chèque (jours)', type: 'num' }
      ]},
    tva: { title: 'Crédit de TVA', sub: 'Reconstitution du crédit et rapprochement du chiffre d\'affaires', fields: [
        { k: 'tva.creditOuverture', label: "Crédit de TVA à l'ouverture", type: 'num' },
        { k: 'tva.tvaFacturee', label: "TVA facturée au titre de l'exercice", type: 'num' },
        { k: 'tva.tvaRecuperable', label: "TVA récupérable de l'exercice", type: 'num' },
        { k: 'tva.regularisations', label: 'Régularisations (+/−)', type: 'num' },
        { k: 'tva.creditDeclare', label: 'Crédit de TVA à la clôture (déclaré / bilan)', type: 'num' },
        { k: 'tva.caComptable', label: "Chiffre d'affaires comptable", type: 'num' },
        { k: 'tva.caTaxable', label: 'Base taxable déclarée à la TVA', type: 'num' }
      ]},
    seuils: { title: "Seuils d'importance", sub: 'SS, ET et SR', fields: [
        { k: 'seuils.base', label: 'Base du seuil de signification', type: 'select', options: [['CA', "Chiffre d'affaires"], ['ACTIF', 'Total actif'], ['CP', 'Capitaux propres'], ['MANUEL', 'Montant saisi']] },
        { k: 'seuils.tauxSS', label: 'Seuil de signification (% de la base)', type: 'num' },
        { k: 'seuils.pctET', label: 'Erreur tolérable (% du SS)', type: 'num' },
        { k: 'seuils.pctSR', label: 'Seuil de remontée (% du SS)', type: 'num' },
        { k: 'seuils.ssManuel', label: 'Seuil de signification saisi', type: 'num' }
      ]},
    n1: { title: 'Comparatif N-1', sub: 'Trois agrégats pour la tendance (facultatif)', fields: [
        { k: 'n1.resultat', label: 'Résultat net N-1', type: 'num' },
        { k: 'n1.sn', label: 'Situation nette N-1', type: 'num' },
        { k: 'n1.ca', label: "Chiffre d'affaires N-1", type: 'num' }
      ]}
  };

  /* ---------------- navigation ---------------- */
  const SCREENS = [
    { id: 'dossier', group: 'Dossier', label: 'Dossier', title: 'Dossier', sub: 'Identification, forme juridique et unité de saisie' },
    { id: 'soc', group: 'Saisie', label: 'Société et capital', num: '1', section: 'soc' },
    { id: 'actif', group: 'Saisie', label: 'Bilan — actif', num: '2', section: 'actif' },
    { id: 'passif', group: 'Saisie', label: 'Bilan — passif', num: '3', section: 'passif' },
    { id: 'cpc', group: 'Saisie', label: 'Compte de produits et charges', num: '4', section: 'cpc' },
    { id: 'cc', group: 'Saisie', label: "Comptes courants d'associés", num: '5', section: 'cc' },
    { id: 'banque', group: 'Saisie', label: 'Rapprochement bancaire', num: '6', section: 'banque' },
    { id: 'tva', group: 'Saisie', label: 'Crédit de TVA', num: '7', section: 'tva' },
    { id: 'seuils', group: 'Saisie', label: "Seuils d'importance", num: '8', section: 'seuils' },
    { id: 'n1', group: 'Saisie', label: 'Comparatif N-1', num: '9', section: 'n1' },
    { id: 'c1', group: 'Contrôles', label: 'Situation nette et seuil', num: '1', title: 'Situation nette et seuil du quart du capital' },
    { id: 'c1b', group: 'Contrôles', label: 'Capital et comptes courants', num: '1b', title: "Capital libéré et comptes courants d'associés" },
    { id: 'c2', group: 'Contrôles', label: 'Rapprochement bancaire', num: '2', title: 'Rapprochement bancaire' },
    { id: 'c3', group: 'Contrôles', label: 'Crédit de TVA', num: '3', title: 'Crédit de TVA' },
    { id: 'c4', group: 'Contrôles', label: 'Cohérence et seuils', num: '4', title: "Cohérence des états et seuils d'importance" },
    { id: 'ratios', group: 'Analyse', label: 'Ratios', title: 'Ratios et indicateurs' },
    { id: 'continuite', group: 'Analyse', label: "Continuité d'exploitation", title: "Continuité d'exploitation" },
    { id: 'synthese', group: 'Analyse', label: 'Synthèse', title: 'Synthèse du dossier' },
    { id: 'export', group: 'Sortie', label: 'Export et impression', title: 'Export et impression' }
  ];

  const MENUS = {
    fichier: [['Nouveau dossier', () => newDossier('SARL')], ['Nouveau dossier (SA)', () => newDossier('SA')], ['sep'],
      ['Charger le cas ALPHA (SARL)', () => loadDemo('SARL')], ['Variante SA du cas ALPHA', () => loadDemo('SA')], ['sep'],
      ['Importer un fichier CSV', () => go('export')], ['Exporter le classeur Excel', () => exportExcel()], ['Imprimer', () => window.print()]],
    saisie: [['Société et capital', () => go('soc')], ['Bilan — actif', () => go('actif')], ['Bilan — passif', () => go('passif')],
      ['Compte de produits et charges', () => go('cpc')], ['Comptes courants d\'associés', () => go('cc')],
      ['Rapprochement bancaire', () => go('banque')], ['Crédit de TVA', () => go('tva')], ['Seuils d\'importance', () => go('seuils')], ['Comparatif N-1', () => go('n1')]],
    controles: [['1 — Situation nette et seuil', () => go('c1')], ['1b — Capital et comptes courants', () => go('c1b')],
      ['2 — Rapprochement bancaire', () => go('c2')], ['3 — Crédit de TVA', () => go('c3')], ['4 — Cohérence et seuils', () => go('c4')]],
    analyse: [['Ratios', () => go('ratios')], ['Continuité d\'exploitation', () => go('continuite')], ['Synthèse', () => go('synthese')]],
    sortie: [['Export et impression', () => go('export')], ['Classeur Excel', () => exportExcel()], ['Résultats CSV', () => exportCsv()], ['Saisie CSV', () => exportSaisie()]],
    aide: [['Méthode et références', () => openMethode()], ['Assistant (Gemini)', () => { if (window.AuditAssistant) window.AuditAssistant.open(); }], ['À propos de l\'outil', () => openAbout()]]
  };

  /* ---------------- état ---------------- */
  const blank = () => ({
    nom: '', exercice: String(new Date().getFullYear()), forme: 'SARL', unite: 'KDH', tauxIs: '20',
    capital: { souscrit: '', verse: '', nonAppele: '' },
    actif: {}, passif: {}, cpc: {},
    cc: { montant: '', taux: '', interets: '', tauxMax: '2.15', bloque: 'non' },
    banque: {}, tva: {},
    seuils: { base: 'CA', tauxSS: '5', pctET: '60', pctSR: '5', ssManuel: '' },
    n1: {}
  });
  let state = load();
  let current = 'dossier';

  function load() {
    try {
      const raw = localStorage.getItem(STORE) || localStorage.getItem('audit-comptable:v1');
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
  const save = () => { clearTimeout(saveTimer); saveTimer = setTimeout(() => { try { localStorage.setItem(STORE, JSON.stringify(state)); } catch (e) {} }, 200); };
  const get = (p) => p.split('.').reduce((o, k) => (o == null ? undefined : o[k]), state);
  function set(p, v) {
    const parts = p.split('.'), last = parts.pop(); let o = state;
    parts.forEach((x) => { if (o[x] == null || typeof o[x] !== 'object') o[x] = {}; o = o[x]; });
    o[last] = v;
  }
  const results = () => E.compute(state);
  const U = () => state.unite || 'KDH';
  const hasData = () => !!(num(state.passif.capital) || num(state.actif.stocks) || num(state.actif.clients) || num(state.cpc.ventes) || num(state.passif.dettesFisc));

  /* ---------------- coquille ---------------- */
  function renderShell() {
    const groups = [];
    SCREENS.forEach((s) => {
      let g = groups.find((x) => x.name === s.group);
      if (!g) { g = { name: s.group, items: [] }; groups.push(g); }
      g.items.push(s);
    });
    const r = results();
    $('#sidebar').innerHTML = groups.map((g) => `
      <div class="sb-group">${g.name}</div>
      ${g.items.map((s) => {
        let tag = '';
        if (s.id === 'c1') tag = `<span class="tag ${r.seuilAtteint ? 'ko' : 'ok'}">${r.seuilAtteint ? 'alerte' : 'ok'}</span>`;
        if (s.id === 'c4') tag = r.compteurs.critiques ? `<span class="tag ko">${r.compteurs.critiques}</span>` : '';
        return `<button class="sb-item${s.id === current ? ' active' : ''}" data-screen="${s.id}">
          <span class="num">${s.num || '·'}</span><span>${s.label}</span>${tag}</button>`;
      }).join('')}`).join('');
  }

  function go(id) {
    current = id;
    const sc = SCREENS.find((s) => s.id === id) || SCREENS[0];
    $('#screen-title').textContent = sc.title || sc.label;
    $('#screen-sub').textContent = sc.sub || (sc.section ? SECTIONS[sc.section].sub : '');
    renderShell();
    const host = $('#screen');
    const r = results();
    $('#screen-actions').innerHTML = '';
    if (sc.section) renderForm(host, sc.section);
    else if (id === 'dossier') renderDossier(host);
    else if (id === 'c1') renderC1(host, r);
    else if (id === 'c1b') renderC1b(host, r);
    else if (id === 'c2') renderC2(host, r);
    else if (id === 'c3') renderC3(host, r);
    else if (id === 'c4') renderC4(host, r);
    else if (id === 'ratios') renderRatios(host, r);
    else if (id === 'continuite') renderContinuite(host, r);
    else if (id === 'synthese') renderSynthese(host, r);
    else if (id === 'export') renderExport(host, r);
    updateStatus();
    host.scrollTop = 0;
  }

  function updateStatus() {
    const r = results();
    $('#dossier-label').textContent = state.nom ? state.nom : 'Aucun dossier ouvert';
    $('#badge-forme').textContent = state.forme;
    $('#badge-sn').textContent = 'SN ' + fmt(r.sn) + ' ' + r.unite;
    $('#st-actif').textContent = fmt(r.totaux.totalActif) + ' ' + r.unite;
    $('#st-passif').textContent = fmt(r.totaux.totalPassif) + ' ' + r.unite;
    $('#st-sn').textContent = fmt(r.sn) + ' ' + r.unite;
    $('#st-seuil').textContent = fmt(r.seuil) + ' ' + r.unite;
    $('#status-unite').textContent = r.unite;
    $('#status-dossier').textContent = state.forme + ' · exercice ' + (state.exercice || '—');
    $('#status-anomalies').innerHTML = r.compteurs.critiques
      ? `<span class="pill ko">${r.compteurs.critiques} anomalie(s)</span> <span class="pill warn">${r.compteurs.alertes} alerte(s)</span>`
      : `<span class="pill ok">contrôles cohérents</span>`;
  }

  /* ---------------- formulaires ---------------- */
  function fieldRow(f) {
    const v = get(f.k);
    let ctrl;
    if (f.type === 'seg') {
      ctrl = `<div class="seg" style="display:flex;gap:6px">${f.options.map((o) =>
        `<button class="btn small${String(v) === o ? ' primary' : ''}" data-seg="${f.k}" data-val="${o}">${o}</button>`).join('')}</div>`;
    } else if (f.type === 'select') {
      ctrl = `<select data-in="${f.k}">${f.options.map(([val, lab]) =>
        `<option value="${val}"${v === val ? ' selected' : ''}>${lab}</option>`).join('')}</select>`;
    } else {
      const im = f.type === 'num' ? ' inputmode="decimal" autocomplete="off"' : '';
      ctrl = `<input type="text"${im} data-in="${f.k}" value="${v == null ? '' : String(v).replace(/"/g, '&quot;')}">`;
    }
    return `<div class="flabel"><span>${f.label}</span>${f.code ? `<span class="code">${f.code}</span>` : ''}</div>
      <div class="finput">${ctrl}</div>`;
  }

  function sectionTotal(secId) {
    const r = results(), s = SECTIONS[secId];
    if (s.total === 'actif') return fmt(r.totaux.totalActif) + ' ' + r.unite;
    if (s.total === 'passif') return fmt(r.totaux.totalPassif) + ' ' + r.unite;
    if (s.total === 'cpc') return fmt(r.resultat.resultatNetCalcule) + ' ' + r.unite;
    return '';
  }

  function renderForm(host, secId) {
    const s = SECTIONS[secId];
    host.innerHTML = `<div class="panel">
      <div class="panel-head"><span class="sub">${s.sub}</span><span style="margin-left:auto;font-size:11px;color:var(--muted)">${state.forme} · ${state.unite}</span></div>
      <div class="panel-body flush"><div class="fgrid">${s.fields.map(fieldRow).join('')}</div>
      ${s.total ? `<div class="ftotal"><span>${s.total === 'cpc' ? 'Résultat net calculé' : 'Total ' + s.total}</span><b>${sectionTotal(secId)}</b></div>` : ''}
      </div></div>
      <div class="panel"><div class="panel-body" style="display:flex;gap:8px;flex-wrap:wrap">
        <button class="btn" data-screen="dossier">Retour au dossier</button>
        <button class="btn" data-screen="${secId === 'actif' ? 'passif' : secId === 'passif' ? 'cpc' : 'c1'}">Écran suivant</button>
        <button class="btn" onclick="window.print()">Imprimer cet écran</button>
      </div></div>`;
  }

  function onSeg(e) {
    const b = e.target.closest('[data-seg]');
    if (!b) return;
    set(b.dataset.seg, b.dataset.val);
    save(); go(current);
  }
  function onInput(e) {
    const el = e.target.closest('[data-in]');
    if (!el) return;
    set(el.dataset.in, el.value);
    save(); updateStatus();
    const s = SECTIONS[current];
    if (s && s.total) {
      const b = $('.ftotal b');
      if (b) b.textContent = sectionTotal(current);
    }
    renderShell();
  }

  /* ---------------- dossier ---------------- */
  function renderDossier(host) {
    const r = results();
    const rows = [
      ['Nom du dossier', state.nom || '—'],
      ['Forme juridique', state.forme + (state.forme === 'SARL' ? ' — loi 5-96' : ' — loi 17-95')],
      ['Exercice', state.exercice || '—'],
      ['Unité de saisie', r.unite],
      ['Capital social', fmt(r.capital) + ' ' + r.unite],
      ['Situation nette', fmt(r.sn) + ' ' + r.unite],
      ['Seuil du quart du capital', fmt(r.seuil) + ' ' + r.unite],
      ['Écart au seuil', fmt(r.ecartSeuil) + ' ' + r.unite]
    ];
    const filled = Object.keys(SECTIONS).map((k) => {
      const s = SECTIONS[k];
      const any = s.fields.some((f) => {
        const v = get(f.k);
        return v !== '' && v != null && (f.type === 'text' || f.type === 'seg' || f.type === 'select' || num(v) !== 0);
      });
      return `<tr><td>${s.title}</td><td class="n">${any ? '<span class="pill ok">renseigné</span>' : '<span class="pill na">vide</span>'}</td>
        <td class="n"><button class="btn small" data-screen="${k}">Ouvrir</button></td></tr>`;
    }).join('');

    host.innerHTML = `
      <div class="kpis">
        <div class="kpi ${r.sn < 0 ? 'neg' : ''}"><div class="lab">Situation nette</div><div class="val">${fmt(r.sn)}</div><div class="note">${r.unite}</div></div>
        <div class="kpi"><div class="lab">Seuil légal</div><div class="val">${fmt(r.seuil)}</div><div class="note">un quart du capital</div></div>
        <div class="kpi ${r.seuilAtteint ? 'neg' : 'pos'}"><div class="lab">Écart au seuil</div><div class="val">${fmt(r.ecartSeuil)}</div><div class="note">${r.seuilAtteint ? 'seuil franchi' : 'seuil respecté'}</div></div>
        <div class="kpi"><div class="lab">Contrôles</div><div class="val">${r.compteurs.critiques} / ${r.compteurs.alertes}</div><div class="note">anomalies / alertes</div></div>
      </div>
      <div class="panel"><div class="panel-head"><h2>Dossier ouvert</h2><span class="sub">${hasData() ? 'données enregistrées sur cet appareil' : 'aucune donnée'}</span></div>
        <div class="panel-body flush"><table class="grid"><tbody>
          ${rows.map(([k, v]) => `<tr><td style="width:45%">${k}</td><td class="n">${v}</td></tr>`).join('')}
        </tbody></table></div></div>
      <div class="panel"><div class="panel-head"><h2>Actions</h2></div><div class="panel-body" style="display:flex;gap:8px;flex-wrap:wrap">
        <button class="btn primary" id="d-sarl">Nouveau dossier SARL</button>
        <button class="btn primary" id="d-sa">Nouveau dossier SA</button>
        <button class="btn" id="d-demo">Charger le cas ALPHA</button>
        <button class="btn" id="d-demo-sa">Variante SA du cas ALPHA</button>
        <button class="btn" data-screen="export">Importer / exporter</button>
      </div></div>
      <div class="panel"><div class="panel-head"><h2>Avancement de la saisie</h2></div>
        <div class="panel-body flush"><table class="grid"><thead><tr><th>Écran</th><th class="n">État</th><th class="n"></th></tr></thead><tbody>${filled}</tbody></table></div></div>`;
    $('#d-sarl').onclick = () => newDossier('SARL');
    $('#d-sa').onclick = () => newDossier('SA');
    $('#d-demo').onclick = () => loadDemo('SARL');
    $('#d-demo-sa').onclick = () => loadDemo('SA');
  }

  function newDossier(forme) {
    state = blank(); state.forme = forme; save(); go('soc');
  }
  function loadDemo(forme) {
    const d = window.AUDIT_DEMOS && window.AUDIT_DEMOS.alpha;
    if (!d) return;
    const copy = JSON.parse(JSON.stringify(d));
    copy.forme = forme || 'SARL';
    copy.nom = forme === 'SA' ? 'Cas ALPHA — variante SA' : 'Cas ALPHA — SARL (dossier 1)';
    state = Object.assign(blank(), copy);
    save(); go('c1');
  }

  /* ---------------- contrôles ---------------- */
  const pill = (st, txt) => {
    const map = { ok: ['ok', 'Conforme'], warn: ['warn', 'À surveiller'], ko: ['ko', 'Anomalie'], info: ['info', 'Information'], na: ['na', 'Non calculé'] };
    const [c, l] = map[st] || map.na;
    return `<span class="pill ${c}">${txt || l}</span>`;
  };

  function renderC1(host, r) {
    host.innerHTML = `
      <div class="kpis">
        <div class="kpi ${r.sn < 0 ? 'neg' : ''}"><div class="lab">Situation nette</div><div class="val">${fmt(r.sn)}</div><div class="note">actif − non-valeurs − dettes</div></div>
        <div class="kpi"><div class="lab">Seuil (¼ du capital)</div><div class="val">${fmt(r.seuil)}</div><div class="note">capital ${fmt(r.capital)}</div></div>
        <div class="kpi ${r.seuilAtteint ? 'neg' : 'pos'}"><div class="lab">Écart au seuil</div><div class="val">${fmt(r.ecartSeuil)}</div><div class="note">${r.seuilAtteint ? 'seuil franchi' : 'seuil respecté'}</div></div>
        <div class="kpi"><div class="lab">Réduction minimale</div><div class="val">${fmt(r.montantReduction)}</div><div class="note">pertes non imputées</div></div>
      </div>
      <div class="panel"><div class="panel-head"><h2>Calcul de la situation nette</h2>
        <span class="sub">${r.forme === 'SA' ? 'loi 17-95, art. 357' : 'loi 5-96, art. 86'}</span>
        <span style="margin-left:auto">${pill(r.seuilAtteint ? 'ko' : 'ok')}</span></div>
        <div class="panel-body flush"><table class="grid">
          <thead><tr><th>Calcul</th><th class="n">Montant (${r.unite})</th></tr></thead><tbody>
          <tr><td>Total de l'actif</td><td class="n">${fmt(r.totaux.totalActif)}</td></tr>
          <tr><td>(−) Immobilisations en non-valeurs</td><td class="n">${fmt(-r.nonValeurs)}</td></tr>
          <tr><td>(−) Total des dettes</td><td class="n">${fmt(-r.totaux.totalDettes)}</td></tr>
          <tr class="total"><td>Situation nette</td><td class="n">${fmt(r.sn)}</td></tr>
          <tr><td>Contrôle : capitaux propres − non-valeurs</td><td class="n">${fmt(r.snControle)}</td></tr>
          <tr><td>Capital social</td><td class="n">${fmt(r.capital)}</td></tr>
          <tr><td>Seuil : un quart du capital</td><td class="n">${fmt(r.seuil)}</td></tr>
          <tr class="total"><td>Écart situation nette − seuil</td><td class="n">${fmt(r.ecartSeuil)}</td></tr>
          </tbody></table></div></div>
      <div class="msg ${r.seuilAtteint ? 'ko' : 'ok'}"><div><b>${r.conclusion.titre}</b>${r.conclusion.texte}</div></div>
      <div class="panel"><div class="panel-head"><h2>Suite du contrôle</h2></div><div class="panel-body" style="display:flex;gap:8px;flex-wrap:wrap">
        <button class="btn" id="c1-proc">Procédure légale</button>
        <button class="btn" id="c1-dil">Diligences à documenter</button>
        <button class="btn" data-screen="c1b">Capital et comptes courants</button>
        <button class="btn" data-screen="continuite">Continuité d'exploitation</button>
      </div></div>`;
    $('#c1-proc').onclick = () => openModal('Procédure légale — ' + (r.forme === 'SA' ? 'loi 17-95, art. 357' : 'loi 5-96, art. 86'), `
      <p>Lorsque la situation nette devient inférieure au quart du capital social du fait de pertes constatées dans les états de synthèse :</p>
      <ul>
        <li>l'organe compétent est consulté dans les <b>trois mois</b> suivant l'approbation des comptes qui font apparaître la perte, pour décider de la dissolution anticipée ou de la poursuite ;</li>
        <li>si la dissolution n'est pas prononcée, la société réduit son capital d'un montant au moins égal aux pertes non imputées sur les réserves, ${r.forme === 'SA' ? 'au plus tard à la clôture du deuxième exercice suivant' : "au plus tard à la clôture de l'exercice suivant"}, sauf reconstitution des capitaux propres à hauteur du quart du capital ;</li>
        <li>la décision est publiée dans un journal d'annonces légales, déposée au greffe et inscrite au registre du commerce${r.forme === 'SA' ? ', et publiée au Bulletin officiel' : ''} ;</li>
        <li>à défaut, tout intéressé peut demander la dissolution au tribunal.</li>
      </ul>
      <h3>Montants du dossier</h3>
      <ul><li>Réduction minimale : <b>${fmt(r.montantReduction)} ${r.unite}</b></li>
      <li>Pour revenir au seuil, il faut reconstituer <b>${fmt(r.montantReduction)} ${r.unite}</b> de capitaux propres.</li></ul>
      <h3>Point de méthode</h3>
      <p>Le texte de l'article 86 de la loi 5-96 retient la clôture de l'exercice suivant. Certains corrigés appliquent à la SARL le délai de la société anonyme, soit le deuxième exercice suivant (art. 357 de la loi 17-95). L'outil retient le texte de la loi ; en soutenance, citer l'article 86 et signaler la divergence.</p>`);
    $('#c1-dil').onclick = () => openModal('Diligences à documenter', `
      <ul>
        <li>Procès-verbal de la décision et preuves de publication, de dépôt au greffe et d'inscription au registre de commerce.</li>
        <li>Procès-verbal de l'exercice précédent : le seuil était-il déjà franchi ?</li>
        <li>Lettre de soutien ou engagement écrit de financement des associés, avec montant et durée.</li>
        <li>Plan de trésorerie et prévisions d'exploitation sur douze mois.</li>
        <li>Information sur la continuité d'exploitation dans l'état des informations complémentaires.</li>
        <li>Alerte du commissaire aux comptes (Code de commerce, art. 546 et 547).</li>
      </ul>`);
  }

  function renderC1b(host, r) {
    const cc = r.cc;
    host.innerHTML = `
      <div class="panel"><div class="panel-head"><h2>Capital libéré</h2>
        <span class="sub">${r.forme === 'SA' ? 'loi 17-95, art. 21' : 'loi 5-96, art. 51'}</span>
        <span style="margin-left:auto">${pill(r.capitalDetail.entierementLibere === false ? 'warn' : 'ok')}</span></div>
        <div class="panel-body flush"><table class="grid"><tbody>
          <tr><td>Capital souscrit</td><td class="n">${fmt(r.capitalDetail.souscrit)} ${r.unite}</td></tr>
          <tr><td>Capital versé</td><td class="n">${fmt(r.capitalDetail.verse)} ${r.unite}</td></tr>
          <tr><td>Part libérée</td><td class="n">${r.capitalDetail.pctLibere == null ? '—' : fmt(r.capitalDetail.pctLibere, 1) + ' %'}</td></tr>
          <tr><td>Capital non appelé</td><td class="n">${fmt(r.capitalDetail.nonAppele)} ${r.unite}</td></tr>
        </tbody></table></div></div>
      <div class="panel"><div class="panel-head"><h2>Comptes courants d'associés</h2><span class="sub">CGI art. 10-II-A-2° · taux maximum 2026 : 2,15 %</span>
        <span style="margin-left:auto">${pill(cc.interetsNonDeductibles > 0 ? 'warn' : 'ok')}</span></div>
        <div class="panel-body flush"><table class="grid"><tbody>
          <tr><td>Avances en compte courant</td><td class="n">${fmt(cc.montant)} ${r.unite}</td></tr>
          <tr><td>Plafond des sommes portant intérêts (capital social)</td><td class="n">${fmt(cc.plafondInterets)} ${r.unite}</td></tr>
          <tr><td>Intérêts comptabilisés</td><td class="n">${fmt(cc.interets)} ${r.unite}</td></tr>
          <tr><td>Intérêts déductibles</td><td class="n">${fmt(cc.interetsDeductibles)} ${r.unite}</td></tr>
          <tr class="total"><td>Réintégration fiscale</td><td class="n">${fmt(cc.interetsNonDeductibles)} ${r.unite}</td></tr>
          <tr><td>Coût en impôt sur les sociétés (${fmt(cc.tauxIs, 0)} %)</td><td class="n">${fmt(cc.economieIsPerdue)} ${r.unite}</td></tr>
        </tbody></table></div></div>
      <div class="msg ${cc.interetsNonDeductibles > 0 ? 'warn' : 'ok'}"><div><b>${cc.interetsNonDeductibles > 0 ? 'Intérêts non déductibles' : 'Pas de réintégration détectée'}</b>
        ${cc.interetsNonDeductibles > 0
          ? "Les intérêts servis aux associés ne sont déductibles que si le capital est entièrement libéré, si les sommes portant intérêts ne dépassent pas le capital et si le taux respecte l'arrêté annuel."
          : "Les conditions du CGI art. 10-II-A-2° sont réunies sur les montants saisis. Vérifier que les intérêts sont facturés et encaissés par l'associé."}</div></div>
      ${r.capitalDetail.entierementLibere === false ? `<div class="msg warn"><div><b>Capital non entièrement libéré</b>Libération minimale : un quart à la constitution, le solde dans les ${r.forme === 'SA' ? 'trois' : 'cinq'} ans de l'immatriculation. Aucun intérêt de compte courant n'est déductible tant que le capital n'est pas entièrement libéré.</div></div>` : ''}`;
  }

  function renderC2(host, r) {
    const b = r.banque;
    if (!b.saisi) { host.innerHTML = `<div class="panel"><div class="panel-body empty"><h2>Rapprochement non renseigné</h2><p>Saisissez les soldes comptable et bancaire dans l'écran de saisie.</p><button class="btn primary" data-screen="banque">Ouvrir la saisie</button></div></div>`; return; }
    host.innerHTML = `
      <div class="panel"><div class="panel-head"><h2>État de rapprochement au 31/12</h2>
        <span class="sub">Code de commerce, art. 268 et 295</span><span style="margin-left:auto">${pill(b.ok ? 'ok' : 'ko')}</span></div>
        <div class="panel-body flush"><table class="grid">
          <thead><tr><th>Élément</th><th class="n">Montant</th></tr></thead><tbody>
          <tr><td>Solde comptable (grand livre)</td><td class="n">${fmt(b.soldeComptable, 2)}</td></tr>
          <tr><td>(−) Frais bancaires non comptabilisés</td><td class="n">${fmt(-num(state.banque.fraisNonCompta), 2)}</td></tr>
          <tr><td>(+/−) Erreurs de comptabilisation</td><td class="n">${fmt(num(state.banque.erreursCompta), 2)}</td></tr>
          <tr class="total"><td>Solde comptable ajusté</td><td class="n">${fmt(b.comptableAjuste, 2)}</td></tr>
          <tr><td>Solde du relevé</td><td class="n">${fmt(b.soldeReleve, 2)}</td></tr>
          <tr><td>(−) Chèques non présentés</td><td class="n">${fmt(-num(state.banque.chequesNonPresentes), 2)}</td></tr>
          <tr><td>(+) Virements en transit</td><td class="n">${fmt(num(state.banque.virementsTransit), 2)}</td></tr>
          <tr class="total"><td>Solde du relevé ajusté</td><td class="n">${fmt(b.releveAjuste, 2)}</td></tr>
          <tr class="total"><td>Écart résiduel</td><td class="n">${fmt(b.ecartBanque, 2)}</td></tr>
          </tbody></table></div></div>
      <div class="msg ${b.ok ? 'ok' : 'ko'}"><div><b>${b.ok ? 'Comptes rapprochés' : 'Écart non justifié'}</b>
        ${b.ok ? 'Les éléments en suspens expliquent la différence entre la comptabilité et la banque.'
        : `Un écart de ${fmt(b.ecartBanque, 2)} subsiste : rechercher une écriture non comptabilisée, un chèque non enregistré ou une erreur de relevé.`}</div></div>
      ${b.chequePerime ? `<div class="msg warn"><div><b>Chèque ancien non présenté</b>Le plus ancien chèque a ${fmt(b.ancienneteCheque)} jours : au-delà des vingt jours de présentation (art. 268)${b.chequePrescrit ? ' et des six mois de prescription du recours du porteur (art. 295)' : ''}. Vérifier l'existence de la dette et l'opposition éventuelle.</div></div>` : ''}
      <div class="panel"><div class="panel-head"><h2>Points à documenter</h2></div><div class="panel-body"><ul style="margin:0 0 0 18px;padding:0">
        <li>Confirmation bancaire directe : soldes, chèques en circulation, engagements et oppositions.</li>
        <li>Examen des souches de chéquier et de la séquence des numéros.</li>
        <li>Relevés du mois suivant la clôture : les chèques en suspens ont-ils été débités ?</li>
        <li>Justification des virements reçus des associés.</li>
      </ul></div></div>`;
  }

  function renderC3(host, r) {
    const t = r.tva;
    if (!t.saisi) { host.innerHTML = `<div class="panel"><div class="panel-body empty"><h2>Crédit de TVA non renseigné</h2><p>Saisissez le crédit d'ouverture, la TVA facturée et la TVA récupérable.</p><button class="btn primary" data-screen="tva">Ouvrir la saisie</button></div></div>`; return; }
    const okTva = Math.abs(t.ecartTva) < Math.max(num(r.unite === 'DH' ? 1 : 0.02), t.sr);
    host.innerHTML = `
      <div class="panel"><div class="panel-head"><h2>Reconstitution du crédit</h2><span class="sub">CGI art. 101 (report) et 103 (remboursement)</span>
        <span style="margin-left:auto">${pill(okTva ? 'ok' : 'warn')}</span></div>
        <div class="panel-body flush"><table class="grid"><tbody>
          <tr><td>Crédit de TVA à l'ouverture</td><td class="n">${fmt(num(state.tva.creditOuverture))}</td></tr>
          <tr><td>(−) TVA facturée</td><td class="n">${fmt(-num(state.tva.tvaFacturee))}</td></tr>
          <tr><td>(+) TVA récupérable</td><td class="n">${fmt(num(state.tva.tvaRecuperable))}</td></tr>
          <tr><td>(+/−) Régularisations</td><td class="n">${fmt(num(state.tva.regularisations))}</td></tr>
          <tr class="total"><td>Crédit reconstitué</td><td class="n">${fmt(t.creditCalcule)}</td></tr>
          <tr><td>Crédit déclaré / au bilan</td><td class="n">${fmt(t.creditDeclare)}</td></tr>
          <tr class="total"><td>Écart</td><td class="n">${fmt(t.ecartTva)}</td></tr>
          <tr><td>Années de TVA facturée pour absorber le crédit</td><td class="n">${t.anneesAbsorption == null ? '—' : fmt(t.anneesAbsorption, 1)}</td></tr>
        </tbody></table></div></div>
      <div class="msg ${okTva ? 'ok' : 'warn'}"><div><b>${okTva ? 'Crédit reconstitué cohérent' : 'Écart à expliquer'}</b>
        Le crédit se reporte sur la TVA des déclarations suivantes ; son remboursement reste limité aux cas de l'article 103. Un crédit de ${fmt(t.creditDeclare)} ${r.unite} représente ${t.anneesAbsorption == null ? '—' : fmt(t.anneesAbsorption, 1)} année(s) de TVA facturée : actif à évaluer en recouvrabilité.</div></div>
      ${t.caComptable > 0 && t.caTaxable > 0 ? `<div class="msg ${Math.abs(t.ecartCaPct) < 5 ? 'ok' : 'warn'}"><div><b>Chiffre d'affaires et base taxable</b>
        CA comptable ${fmt(t.caComptable)} ${r.unite} — base taxable ${fmt(t.caTaxable)} ${r.unite} — écart ${fmt(t.caComptable - t.caTaxable)} (${fmt(t.ecartCaPct, 1)} %). Causes à tester : fait générateur à l'encaissement (art. 95), exonérations (art. 92-I-28°), taux réduits, avoirs, décalage de période, omission.</div></div>` : ''}`;
  }

  function renderC4(host, r) {
    host.innerHTML = `
      <div class="kpis">
        <div class="kpi"><div class="lab">Seuil de signification</div><div class="val">${fmt(r.seuils.ss)}</div><div class="note">${r.unite} — base ${state.seuils.base}</div></div>
        <div class="kpi"><div class="lab">Erreur tolérable</div><div class="val">${fmt(r.seuils.et)}</div><div class="note">${r.unite}</div></div>
        <div class="kpi"><div class="lab">Seuil de remontée</div><div class="val">${fmt(r.seuils.sr)}</div><div class="note">${r.unite}</div></div>
        <div class="kpi"><div class="lab">Anomalies</div><div class="val">${r.compteurs.critiques}</div><div class="note">sur ${r.checks.length} contrôles</div></div>
      </div>
      <div class="panel"><div class="panel-head"><h2>Contrôles de cohérence</h2><span class="sub">cliquez une ligne pour le détail et la référence</span>
        <span style="margin-left:auto">${pill(r.compteurs.critiques ? 'ko' : r.compteurs.alertes ? 'warn' : 'ok')}</span></div>
        <div class="panel-body flush"><table class="grid"><thead><tr><th>Contrôle</th><th>Résultat</th><th class="n">Statut</th></tr></thead><tbody>
        ${r.checks.map((c) => `<tr class="clickable" data-check="${c.id}"><td>${c.label}</td><td class="muted" style="font-size:11.5px">${c.detail.length > 90 ? c.detail.slice(0, 90) + '…' : c.detail}</td><td class="n">${pill(c.statut)}</td></tr>`).join('')}
        </tbody></table></div></div>
      <div class="panel"><div class="panel-head"><h2>Paramètres des seuils</h2></div><div class="panel-body" style="display:flex;gap:8px;flex-wrap:wrap">
        <button class="btn" data-screen="seuils">Modifier les seuils</button>
        <button class="btn" id="c4-meth">Méthode des seuils</button></div></div>`;

    const m = $('#c4-meth');
    if (m) m.onclick = () => openModal('Méthode des seuils', `<p>Les seuils suivent la démarche des normes d'audit : importance relative, appréciation du risque et sondage.</p>
      <ul><li><b>Seuil de signification (SS)</b> : pourcentage appliqué à une base (chiffre d'affaires, total actif, capitaux propres) ou montant saisi.</li>
      <li><b>Erreur tolérable (ET)</b> : fraction du SS, par défaut 60 %.</li>
      <li><b>Seuil de remontée (SR)</b> : fraction du SS, par défaut 5 %, en dessous de laquelle une anomalie n'est pas remontée.</li></ul>
      <p>Ces pourcentages sont ceux de la pratique du cabinet ou du cours et restent modifiables.</p>`);
  }

  function renderRatios(host, r) {
    host.innerHTML = `<div class="panel"><div class="panel-head"><h2>Ratios</h2><span class="sub">${r.ratios.filter((x) => x.statut === 'ko').length} hors norme sur ${r.ratios.length}</span></div>
      <div class="panel-body flush"><table class="grid">
        <thead><tr><th>Ratio</th><th class="n">Valeur</th><th>Repère</th><th class="n">Statut</th></tr></thead><tbody>
        ${r.ratios.map((x) => `<tr><td>${x.label}<span class="note">${x.formule}</span></td>
          <td class="n">${x.value == null ? '—' : fmt(x.value, Math.abs(x.value) >= 100 ? 0 : 2) + ' ' + x.unit}</td>
          <td>${x.seuil}</td><td class="n">${pill(x.statut)}</td></tr>`).join('')}
      </tbody></table></div></div>`;
  }

  function renderContinuite(host, r) {
    const color = r.conclusion.niveau === 'critique' ? 'ko' : r.conclusion.niveau === 'alerte' ? 'warn' : 'ok';
    host.innerHTML = `
      <div class="panel"><div class="panel-head"><h2>Facteurs de continuité</h2><span class="sub">${r.compteurs.aggravants} facteur(s) aggravant(s)</span>
        <span style="margin-left:auto">${pill(color)}</span></div>
        <div class="panel-body flush"><table class="grid">
          <thead><tr><th>Facteur</th><th class="n">Valeur</th><th class="n">Nature</th></tr></thead><tbody>
          ${r.facteurs.map((f) => `<tr><td>${f.label}<span class="note">${f.commentaire}</span></td><td class="n">${f.valeur}</td>
            <td class="n">${f.nature === 'aggravant' ? '<span class="pill ko">Aggravant</span>' : f.nature === 'atténuant' ? '<span class="pill ok">Atténuant</span>' : '<span class="pill na">Neutre</span>'}</td></tr>`).join('')}
        </tbody></table></div></div>
      <div class="msg ${color}"><div><b>${r.conclusion.titre}</b>${r.conclusion.texte}</div></div>
      <div class="panel"><div class="panel-head"><h2>Incidence sur le rapport</h2></div><div class="panel-body">
        <button class="btn" id="cont-inc">Voir les incidences possibles</button></div></div>`;
    $('#cont-inc').onclick = () => openModal('Incidence possible sur le rapport', `<table class="grid"><tbody>
      <tr><td>Continuité retenue, soutien documenté, information suffisante</td><td>Opinion sans réserve, éventuellement paragraphe d'observation</td></tr>
      <tr><td>Incertitude significative décrite dans l'annexe</td><td>Paragraphe d'observation sur l'incertitude, sans réserve</td></tr>
      <tr><td>Incertitude non ou mal décrite</td><td>Réserve pour insuffisance d'information</td></tr>
      <tr><td>Continuité inappropriée alors que les comptes sont établis en continuité</td><td>Opinion défavorable</td></tr>
      <tr><td>Article 86 ou 357 non appliqué</td><td>Point à signaler dans le rapport spécial et aux associés ; alerte du commissaire aux comptes (art. 546 et 547)</td></tr>
    </tbody></table>`);
  }

  function renderSynthese(host, r) {
    host.innerHTML = `
      <div class="panel"><div class="panel-head"><h2>Synthèse du dossier</h2><span class="sub">${state.nom || 'dossier sans nom'} · exercice ${state.exercice || '—'} · montants en ${r.unite}</span></div>
        <div class="panel-body flush"><table class="grid"><tbody>
          <tr><td style="width:40%">Situation nette / seuil</td><td class="n">${fmt(r.sn)} / ${fmt(r.seuil)} ${r.unite} — ${r.seuilAtteint ? '<span class="pill ko">seuil franchi</span>' : '<span class="pill ok">seuil respecté</span>'}</td></tr>
          <tr><td>Capital libéré</td><td class="n">${r.capitalDetail.pctLibere == null ? '—' : fmt(r.capitalDetail.pctLibere, 1) + ' %'}</td></tr>
          <tr><td>Rapprochement bancaire</td><td class="n">${r.banque.saisi ? (r.banque.ok ? '<span class="pill ok">équilibré</span>' : '<span class="pill ko">écart ' + fmt(r.banque.ecartBanque, 2) + '</span>') : '<span class="pill na">non renseigné</span>'}</td></tr>
          <tr><td>Crédit de TVA</td><td class="n">${r.tva.saisi ? fmt(r.tva.creditCalcule) + ' contre ' + fmt(r.tva.creditDeclare) + ' déclarés' : '<span class="pill na">non renseigné</span>'}</td></tr>
          <tr><td>Contrôles de cohérence</td><td class="n">${r.compteurs.critiques} anomalie(s), ${r.compteurs.alertes} alerte(s)</td></tr>
          <tr><td>Conclusion de continuité</td><td class="n">${r.conclusion.titre}</td></tr>
        </tbody></table></div></div>
      <div class="panel"><div class="panel-head"><h2>Anomalies et alertes</h2></div><div class="panel-body flush"><table class="grid"><tbody>
        ${r.checks.filter((c) => c.statut === 'ko' || c.statut === 'warn').map((c) => `<tr><td>${c.label}<span class="note">${c.detail}</span></td><td class="n">${pill(c.statut)}</td></tr>`).join('') || '<tr><td colspan="2" class="muted">Aucune anomalie détectée.</td></tr>'}
      </tbody></table></div></div>
      <div class="panel"><div class="panel-head"><h2>Suite</h2></div><div class="panel-body" style="display:flex;gap:8px;flex-wrap:wrap">
        <button class="btn primary" data-screen="export">Exporter le dossier</button>
        <button class="btn" onclick="window.print()">Imprimer la synthèse</button>
        <button class="btn" id="syn-meth">Méthode et limites</button>
      </div></div>`;
    $('#syn-meth').onclick = openMethode;
  }

  /* ---------------- export ---------------- */
  function download(name, mime, text) {
    const blob = new Blob([text], { type: mime + ';charset=utf-8' });
    const a = document.createElement('a');
    a.href = URL.createObjectURL(blob); a.download = name;
    document.body.appendChild(a); a.click();
    setTimeout(() => { URL.revokeObjectURL(a.href); a.remove(); }, 800);
  }
  const esc = (s) => String(s).replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;').replace(/"/g, '&quot;');

  function buildWorkbook() {
    const r = results();
    const rows = [];
    const add = (o) => rows.push(o);
    const cell = (i) => 'C' + (i + 1);
    add({ t: 'h', v: 'Dossier', v2: state.nom || '' });
    add({ t: 'h', v: 'Forme juridique', v2: state.forme });
    add({ t: 'h', v: 'Exercice', v2: state.exercice });
    add({ t: 'h', v: 'Unité', v2: r.unite });
    const sec = (label) => add({ t: 's', v: label });
    const val = (label, v) => add({ t: 'v', v: label, v2: num(v) });
    const form = (label, f, style) => add({ t: 'f', v: label, v2: f, style });

    sec('BILAN — ACTIF');
    const a0 = rows.length;
    val('Immobilisations en non-valeurs', state.actif.nonValeurs);
    val('Immobilisations incorporelles', state.actif.incorp);
    val('Immobilisations corporelles', state.actif.corp);
    val('Immobilisations financières', state.actif.fin);
    val('Stocks', state.actif.stocks);
    val('Clients et comptes rattachés', state.actif.clients);
    val('Fournisseurs débiteurs', state.actif.fournDeb);
    val('Autres créances', state.actif.autresCreances);
    val('Comptes de régularisation — actif', state.actif.comptesRatt);
    val('Trésorerie — actif', state.actif.treso);
    const a1 = rows.length;
    form('TOTAL ACTIF', `=SUM(${cell(a0)}:${cell(a1 - 1)})`, 'total');

    sec('BILAN — PASSIF');
    const p0 = rows.length;
    val('Capital social', state.passif.capital);
    val('Primes', state.passif.primes);
    val('Réserves', state.passif.reserves);
    val('Report à nouveau', state.passif.ran);
    val('Résultat net', state.passif.resultat);
    val("Subventions d'investissement", state.passif.subventions);
    val('Provisions réglementées', state.passif.provRegl);
    val('Dettes de financement', state.passif.dettesFin);
    val("Comptes courants d'associés", state.passif.ccAssocies);
    val('Fournisseurs', state.passif.fournisseurs);
    val('Clients créditeurs', state.passif.clientsCred);
    val('Dettes fiscales et sociales', state.passif.dettesFisc);
    val('Autres dettes', state.passif.autresDettes);
    val('Provisions pour risques', state.passif.provRisques);
    val('Écarts de conversion — passif', state.passif.ecartsPassif);
    val('Trésorerie — passif', state.passif.decouverts);
    const p1 = rows.length;
    form('TOTAL PASSIF', `=SUM(${cell(p0)}:${cell(p1 - 1)})`, 'total');

    sec('COMPTE DE PRODUITS ET CHARGES');
    const c0 = rows.length;
    ['ventes', 'varStocks', 'immoProduites', 'subvExpl', 'autresProduits', 'reprises'].forEach((k) => val('Produit — ' + k, state.cpc[k]));
    const c1 = rows.length;
    form('TOTAL PRODUITS', `=SUM(${cell(c0)}:${cell(c1 - 1)})`, 'sub');
    const c2 = rows.length;
    ['achats', 'autresChargesExt', 'impotsTaxes', 'personnel', 'autresCharges', 'dotations', 'chgFin', 'chgNC', 'impot'].forEach((k) => val('Charge — ' + k, state.cpc[k]));
    const c3 = rows.length;
    form('TOTAL CHARGES', `=SUM(${cell(c2)}:${cell(c3 - 1)})`, 'sub');
    form('RÉSULTAT NET CALCULÉ', `=${cell(c1)}-${cell(c3)}`, 'total');

    sec('CONTRÔLES CALCULÉS');
    const cpStart = cell(p0), cpEnd = cell(p0 + 6);
    form('Capitaux propres', `=SUM(${cpStart}:${cpEnd})`, 'sub');
    const cpCell = cell(rows.length - 1);
    form('Total des dettes', `=${cell(p1)}-${cpCell}`, 'sub');
    const dettesCell = cell(rows.length - 1);
    form('Situation nette', `=${cell(a1)}-${cell(a0)}-${dettesCell}`, 'total');
    form('Seuil du quart du capital', `=0.25*${cell(p0)}`, 'sub');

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

    const checks = r.checks.map((c) => `<Row><Cell><Data ss:Type="String">${esc(c.label)}</Data></Cell><Cell><Data ss:Type="String">${esc(c.statut)}</Data></Cell><Cell><Data ss:Type="String">${esc(c.detail)}</Data></Cell><Cell><Data ss:Type="String">${esc(c.ref || '')}</Data></Cell></Row>`).join('');
    const ratios = r.ratios.map((x) => `<Row><Cell><Data ss:Type="String">${esc(x.label)}</Data></Cell><Cell><Data ss:Type="String">${esc(x.value == null ? '' : x.value)}</Data></Cell><Cell><Data ss:Type="String">${esc(x.unit)}</Data></Cell><Cell><Data ss:Type="String">${esc(x.seuil)}</Data></Cell><Cell><Data ss:Type="String">${esc(x.formule)}</Data></Cell></Row>`).join('');

    return head + styles +
      `<Worksheet ss:Name="Saisie"><Table>${body}</Table></Worksheet>` +
      `<Worksheet ss:Name="Contrôles"><Table><Row><Cell><Data ss:Type="String">Contrôle</Data></Cell><Cell><Data ss:Type="String">Statut</Data></Cell><Cell><Data ss:Type="String">Détail</Data></Cell><Cell><Data ss:Type="String">Référence</Data></Cell></Row>${checks}</Table></Worksheet>` +
      `<Worksheet ss:Name="Ratios"><Table><Row><Cell><Data ss:Type="String">Ratio</Data></Cell><Cell><Data ss:Type="String">Valeur</Data></Cell><Cell><Data ss:Type="String">Unité</Data></Cell><Cell><Data ss:Type="String">Repère</Data></Cell><Cell><Data ss:Type="String">Formule</Data></Cell></Row>${ratios}</Table></Worksheet>` +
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
    download('resultats-audit.csv', 'text/csv', '\ufeff' + lines.map((l) => l.map((c) => '"' + String(c).replace(/"/g, '""') + '"').join(';')).join('\r\n'));
  }
  function exportSaisie() {
    const rows = [['poste', 'libelle', 'valeur']];
    Object.keys(SECTIONS).forEach((k) => SECTIONS[k].fields.forEach((f) => {
      if (f.type === 'seg' || f.type === 'select') return;
      rows.push([f.k, f.label, get(f.k) == null ? '' : get(f.k)]);
    }));
    download('saisie-audit.csv', 'text/csv', '\ufeff' + rows.map((l) => l.map((c) => '"' + String(c).replace(/"/g, '""') + '"').join(';')).join('\r\n'));
  }

  const LABELS = (() => {
    const m = {};
    const norm = (s) => String(s).toLowerCase().normalize('NFD').replace(/[\u0300-\u036f]/g, '').replace(/[^a-z0-9]/g, '');
    Object.keys(SECTIONS).forEach((k) => SECTIONS[k].fields.forEach((f) => {
      m[norm(f.k)] = f.k; m[norm(f.label)] = f.k;
      if (f.code) m[norm(f.code)] = f.k;
    }));
    return m;
  })();
  function importText(text) {
    const norm = (s) => String(s).toLowerCase().normalize('NFD').replace(/[\u0300-\u036f]/g, '').replace(/[^a-z0-9]/g, '');
    let n = 0; const ignored = [];
    text.split(/\r?\n/).forEach((line) => {
      if (!line.trim()) return;
      const parts = line.split(/[;\t,]/).map((s) => s.trim().replace(/^"|"$/g, ''));
      if (parts.length < 2) return;
      const key = LABELS[norm(parts[0])];
      if (key) { set(key, parts[1]); n++; } else ignored.push(parts[0]);
    });
    save();
    return { n, ignored };
  }

  function renderExport(host, r) {
    host.innerHTML = `
      <div class="panel"><div class="panel-head"><h2>Exporter</h2><span class="sub">${state.nom || 'dossier sans nom'} · ${r.checks.length} contrôles · ${r.ratios.length} ratios</span></div>
        <div class="panel-body" style="display:flex;gap:8px;flex-wrap:wrap">
          <button class="btn primary" id="x-xls">Classeur Excel (.xls)</button>
          <button class="btn" id="x-csv">Résultats (.csv)</button>
          <button class="btn" id="x-saisie">Saisie (.csv)</button>
          <button class="btn" onclick="window.print()">Imprimer / PDF</button>
        </div></div>
      <div class="panel"><div class="panel-head"><h2>Importer</h2><span class="sub">un poste par ligne : <code>poste;valeur</code></span></div>
        <div class="panel-body">
          <p class="muted" style="margin-top:0">Le premier champ accepte l'intitulé du poste ou son identifiant (<code>actif.stocks</code>, <code>passif.capital</code>, <code>cpc.ventes</code>). Séparateur : point-virgule, virgule ou tabulation.</p>
          <input type="file" id="x-file" accept=".csv,.txt,text/csv,text/plain" style="font-size:12px">
          <p style="margin:10px 0 4px" class="muted">ou collez les lignes :</p>
          <textarea id="x-text" style="width:100%;min-height:110px;font-family:ui-monospace,Menlo,monospace;font-size:12px;padding:8px;border:1px solid var(--line);border-radius:3px" placeholder="actif.stocks;88790&#10;passif.capital;1000&#10;cpc.ventes;27271"></textarea>
          <div style="margin-top:8px"><button class="btn" id="x-import">Importer le texte collé</button></div>
          <p id="x-status" style="font-size:12px"></p>
        </div></div>`;
    $('#x-xls').onclick = exportExcel;
    $('#x-csv').onclick = exportCsv;
    $('#x-saisie').onclick = exportSaisie;
    $('#x-import').onclick = () => {
      const res = importText($('#x-text').value);
      $('#x-status').textContent = `${res.n} poste(s) importé(s)${res.ignored.length ? ' — ignoré : ' + res.ignored.slice(0, 6).join(', ') : ''}`;
      if (res.n) { renderShell(); updateStatus(); }
    };
    $('#x-file').onchange = (e) => {
      const f = e.target.files && e.target.files[0]; if (!f) return;
      const fr = new FileReader();
      fr.onload = () => {
        const res = importText(String(fr.result || ''));
        $('#x-status').textContent = `${res.n} poste(s) importé(s) depuis ${f.name}`;
        if (res.n) { renderShell(); updateStatus(); }
      };
      fr.readAsText(f, 'utf-8');
    };
  }

  /* ---------------- fenêtres ---------------- */
  function openModal(title, html) {
    $('#modal-title').textContent = title;
    $('#modal-body').innerHTML = html;
    $('#modal').hidden = false;
  }
  function closeModal() { $('#modal').hidden = true; }

  function openMethode() {
    openModal('Méthode et références', `
      <h3>Ce que fait l'outil</h3>
      <ul><li>Il calcule la situation nette selon le CGNC (total actif − immobilisations en non-valeurs − dettes) et la compare au quart du capital social.</li>
      <li>Il applique la procédure de l'article 86 de la loi 5-96 pour la SARL et de l'article 357 de la loi 17-95 pour la SA.</li>
      <li>Il contrôle le capital libéré (loi 5-96 art. 51, loi 17-95 art. 21) et la déductibilité des intérêts de comptes courants (CGI art. 10-II-A-2°, taux 2026 de 2,15 %).</li>
      <li>Il rapproche la comptabilité de la banque (Code de commerce art. 268 et 295) et reconstitue le crédit de TVA (CGI art. 95, 101, 103).</li>
      <li>Il teste la cohérence des états, calcule seize ratios, qualifie les facteurs de continuité d'exploitation et propose l'incidence sur le rapport.</li></ul>
      <h3>Références</h3>
      <ul><li>Loi n° 5-96 relative à la SARL, articles 51 et 86.</li>
      <li>Loi n° 17-95 relative aux sociétés anonymes, articles 21 et 357.</li>
      <li>Code général des impôts, article 10-II-A-2° ; articles 92, 95, 101, 103.</li>
      <li>Arrêté n° 231-26 du 6 février 2026 (Bulletin officiel n° 7488) : 2,15 % pour 2026.</li>
      <li>Code de commerce, articles 268, 295, 546 et 547.</li>
      <li>Manuel des normes d'audit de l'OEC : importance relative, appréciation du risque, sondage, continuité d'exploitation.</li></ul>
      <h3>Limites</h3>
      <ul><li>La saisie est manuelle ou par fichier CSV ; l'outil ne lit pas une liasse scannée.</li>
      <li>Il applique des règles et des tests arithmétiques : il ne remplace ni la vérification des pièces, ni le jugement professionnel, ni la signature d'un auditeur.</li>
      <li>Les pourcentages des seuils SS, ET et SR sont des paramètres de travail, modifiables.</li></ul>`);
  }
  function openAbout() {
    openModal('À propos', `<p><b>Audit Comptable</b> — outil de contrôle des états de synthèse d'une SARL et d'une SA, sous les règles marocaines.</p>
      <p>Site statique, sans serveur : les données du dossier restent dans le navigateur de l'appareil. Aucune donnée n'est envoyée à l'éditeur de l'outil.</p>
      <p>L'assistant (menu Aide ou bouton Assistant) interroge Gemini : si vous enregistrez votre propre clé, la question et le résumé chiffré du dossier en cours partent directement de votre navigateur vers Google. Sans clé, l'assistant reste fermé et rien ne sort de l'appareil.</p>
      <p>Version de décembre 2026. Auteur : Youssef Nassiri.</p>
      <p class="muted">Adresse : audit.quantumfinai.me</p>`);
  }

  /* ---------------- menus et démarrage ---------------- */
  function buildMenus() {
    const bar = $('#menubar');
    bar.addEventListener('click', (e) => {
      const btn = e.target.closest('[data-menu]');
      if (btn) {
        const open = $('.dropdown');
        const wasOpen = open && open.dataset.menu === btn.dataset.menu;
        if (open) open.remove();
        $$('.menubar>button').forEach((b) => b.classList.remove('open'));
        if (wasOpen) return;
        btn.classList.add('open');
        const items = MENUS[btn.dataset.menu] || [];
        const dd = document.createElement('div');
        dd.className = 'dropdown';
        dd.dataset.menu = btn.dataset.menu;
        dd.innerHTML = items.map((it) => it[0] === 'sep' ? '<div class="sep"></div>' : `<button data-mi="${items.indexOf(it)}">${it[0]}</button>`).join('');
        dd.style.left = btn.getBoundingClientRect().left + 'px';
        bar.appendChild(dd);
        dd.addEventListener('click', (ev) => {
          const b = ev.target.closest('[data-mi]');
          if (!b) return;
          const item = items[Number(b.dataset.mi)];
          dd.remove(); $$('.menubar>button').forEach((x) => x.classList.remove('open'));
          if (item && typeof item[1] === 'function') item[1]();
        });
        return;
      }
      if (!e.target.closest('.dropdown')) { const dd = $('.dropdown'); if (dd) dd.remove(); $$('.menubar>button').forEach((b) => b.classList.remove('open')); }
    });
    $('#btn-methode').onclick = openMethode;
  }

  function init() {
    buildMenus();
    document.addEventListener('click', (e) => {
      const s = e.target.closest('[data-screen]');
      if (s && !e.target.closest('#screen')) go(s.dataset.screen);
    });
    const screen = $('#screen');
    screen.addEventListener('input', onInput);
    screen.addEventListener('change', onInput);
    screen.addEventListener('click', (e) => {
      const seg = e.target.closest('[data-seg]');
      if (seg) { onSeg(e); return; }
      const tr = e.target.closest('[data-check]');
      if (tr) {
        const c = results().checks.find((x) => x.id === tr.dataset.check);
        if (c) openModal(c.label, `<p>${c.detail}</p>${c.ref ? `<h3>Référence</h3><p>${c.ref}</p>` : ''}<h3>Statut</h3><p>${pill(c.statut)}</p>`);
        return;
      }
      const s = e.target.closest('[data-screen]');
      if (s) go(s.dataset.screen);
    });
    $('#modal-close').onclick = closeModal;
    $('#modal').addEventListener('click', (e) => { if (e.target.id === 'modal') closeModal(); });
    document.addEventListener('keydown', (e) => { if (e.key === 'Escape') closeModal(); });
    go('dossier');
  }
  /* accès lecture seule pour les modules annexes (assistant) : état et résultats, sans toucher aux calculs */
  window.AuditUI = { state: () => state, results: () => results() };
  document.addEventListener('DOMContentLoaded', init);
})();
