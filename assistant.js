/* Audit Comptable — assistant Gemini.
   La clé est fournie par l'utilisateur, conservée dans le stockage local du navigateur
   et envoyée directement à Google. Aucune clé n'est écrite dans la page, aucun serveur
   intermédiaire, aucun calcul de l'outil n'est touché. */
(function () {
  'use strict';
  const KEY_STORE = 'audit-comptable:gemini-key';
  const KEY_PAGE = 'https://aistudio.google.com/app/apikey';
  const API = 'https://generativelanguage.googleapis.com/v1beta/models/';
  const MODELS = ['gemini-helium', 'gemini-3.5-flash-lite', 'gemini-3.8-flash'];

  const $ = (s, r) => (r || document).querySelector(s);
  let busy = false;
  let modelUsed = '';
  let thinkMode = true;   // bascule à false si l'API refuse thinkingConfig

  const getKey = () => { try { return localStorage.getItem(KEY_STORE) || ''; } catch (e) { return ''; } };
  const setKey = (v) => {
    try { if (v) localStorage.setItem(KEY_STORE, v); else localStorage.removeItem(KEY_STORE); } catch (e) {}
  };
  const esc = (s) => String(s == null ? '' : s).replace(/[&<>"]/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' }[c]));

  /* ---------- contexte : le dossier en cours, résumé et chiffré ---------- */
  function dossierContext() {
    const UI = window.AuditUI, E = window.AuditEngine;
    if (!UI || !E) return '';
    const s = UI.state(), r = UI.results();
    const f = (n, d) => E.fmt(n, d);
    const u = r.unite || 'KDH';
    const L = [];
    L.push('DOSSIER : ' + (s.nom || 'sans nom') + ' | forme ' + s.forme + ' | exercice ' + (s.exercice || '—') + ' | montants en ' + u);
    L.push('TOTAUX : actif ' + f(r.totaux.totalActif) + ' | passif ' + f(r.totaux.totalPassif) + ' | écart de bilan ' + f(r.totaux.ecartBilan));
    L.push('SITUATION NETTE : ' + f(r.sn) + ' ' + u + ' | seuil du quart du capital ' + f(r.seuil) + ' ' + u +
      ' | écart au seuil ' + f(r.ecartSeuil) + ' | situation nette sous le seuil du quart : ' +
      (r.seuilAtteint === null ? 'non calculable' : r.seuilAtteint ? 'oui, procédure de réduction du capital déclenchée' : 'non'));
    L.push('CAPITAL : souscrit ' + f(r.capitalDetail.souscrit) + ' | versé ' + f(r.capitalDetail.verse) +
      ' | % libéré ' + f(r.capitalDetail.pctLibere, 0) + ' | entièrement libéré : ' + (r.capitalDetail.entierementLibere ? 'oui' : 'non'));
    if (r.cc && r.cc.saisi) {
      L.push('COMPTES COURANTS : montant ' + f(r.cc.montant) + ' | taux ' + f(r.cc.taux, 2) + ' % | taux maximal déductible ' + f(r.cc.tauxMax, 2) +
        ' % | intérêts ' + f(r.cc.interets) + ' | déductibles ' + f(r.cc.interetsDeductibles) + ' | non déductibles ' + f(r.cc.interetsNonDeductibles));
    }
    if (r.banque && r.banque.saisi) {
      L.push('BANQUE (montants en ' + u + ') : solde comptable ' + f(r.banque.soldeComptable, 2) + ' | relevé ' + f(r.banque.soldeReleve, 2) +
        ' | écart après ajustements ' + f(r.banque.ecartBanque, 2) + ' | chèque non présenté : ' + (r.banque.chequePerime ? 'périmé' : 'valable') +
        (r.banque.ancienneteCheque ? ' (' + f(r.banque.ancienneteCheque, 0) + ' jours)' : ''));
    }
    if (r.tva && r.tva.saisi) {
      L.push('TVA (montants en ' + u + ') : crédit reconstitué ' + f(r.tva.creditCalcule) + ' | crédit déclaré ' + f(r.tva.creditDeclare) +
        ' | écart ' + f(r.tva.ecartTva) + ' | CA comptable ' + f(r.tva.caComptable) + ' | base taxable ' + f(r.tva.caTaxable) +
        ' | écart ' + f(r.tva.ecartCaPct, 0) + ' %');
    }
    L.push('SEUILS : signification ' + f(r.seuils.ss) + ' | erreur tolérable ' + f(r.seuils.et) + ' | seuil de remontée ' + f(r.seuils.sr) +
      ' | base du seuil ' + f(r.seuils.baseSeuil) + ' ' + u);
    L.push('RÉSULTAT : net calculé ' + f(r.resultat.resultatNetCalcule) + ' | écart avec le résultat saisi ' + f(r.resultat.ecartResultat) +
      ' | CAF ' + f(r.resultat.caf) + ' | BFR ' + f(r.resultat.bfr));
    const chk = (r.checks || []).filter((c) => c.statut === 'ko' || c.statut === 'warn').slice(0, 12);
    if (chk.length) {
      L.push('CONTRÔLES EN ANOMALIE : ' + chk.map((c) => c.label + ' [' + c.statut + '] — ' + String(c.detail || '').slice(0, 160)).join(' ; '));
    } else {
      L.push('CONTRÔLES : aucun contrôle en anomalie.');
    }
    L.push('ANOMALIES : ' + r.compteurs.critiques + ' critique(s), ' + r.compteurs.alertes + ' alerte(s), ' + r.compteurs.ok + ' contrôle(s) conforme(s)');
    const rat = (r.ratios || []).filter((x) => x.value !== null && x.value !== undefined).slice(0, 12);
    if (rat.length) L.push('RATIOS : ' + rat.map((x) => x.label + ' ' + f(x.value, 2) + (x.unit === '%' ? ' %' : x.unit === 'x' ? '' : ' ' + x.unit)).join(' | '));
    if (r.conclusion && r.conclusion.texte) L.push('CONTINUITÉ D\'EXPLOITATION : ' + String(r.conclusion.texte).slice(0, 300));
    return L.join('\n');
  }

  const SYSTEM = [
    'Tu es l\'assistant intégré à un logiciel d\'audit comptable marocain qui contrôle les états de synthèse d\'une SARL ou d\'une SA.',
    'Tu réponds en français, en six phrases au maximum, en t\'appuyant uniquement sur les chiffres du dossier fourni.',
    'Tu ne recalcules jamais un montant et tu ne modifies aucun chiffre : si une donnée manque, tu le dis.',
    'Quand c\'est utile, tu rappelles la règle applicable : loi 5-96 art. 86 (SARL), loi 17-95 art. 357 (SA), CGI art. 10-II-A-2° (intérêts de comptes courants), CGI art. 95, 101 et 103 (TVA), Code de commerce art. 268 et 295 (rapprochement bancaire).',
    'Tu termines par ce que l\'auditeur doit vérifier ou documenter dans son dossier.',
    'Tu ne donnes pas de conseil juridique ou fiscal personnalisé et tu ne remplaces pas le jugement professionnel.',
    'Si la question sort du champ comptable du dossier, tu le dis en une phrase.'
  ].join(' ');

  /* ---------- rendu de la fenêtre ---------- */
  function bodyHtml() {
    if (!getKey()) {
      return '' +
        '<div class="asst-setup">' +
        '<h3>Votre clé Gemini, sur cet appareil seulement</h3>' +
        '<ul>' +
        '<li>La clé est enregistrée dans le stockage local de ce navigateur. Elle n\'est écrite nulle part dans le site et ne passe par aucun serveur intermédiaire.</li>' +
        '<li>Chaque question part directement de ce navigateur vers Google, avec le résumé chiffré du dossier en cours.</li>' +
        '<li>Sur un poste partagé, supprimez la clé après la séance. Sans clé, l\'assistant reste fermé : le reste de l\'outil fonctionne normalement.</li>' +
        '</ul>' +
        '<div class="asst-keyrow">' +
        '<input id="asst-key" type="password" placeholder="Collez votre clé Gemini (AIza...)" autocomplete="off" spellcheck="false">' +
        '<button class="btn primary" id="asst-save">Enregistrer la clé</button>' +
        '</div>' +
        '<p class="asst-help">Créer une clé : <a href="' + KEY_PAGE + '" target="_blank" rel="noopener">aistudio.google.com/app/apikey</a> — compte Google, offre gratuite de l\'API Gemini.</p>' +
        '<div id="asst-msg"></div>' +
        '</div>';
    }
    const ctx = dossierContext();
    return '' +
      '<div class="asst-bar">' +
      '<span class="pill ok">clé enregistrée sur cet appareil</span>' +
      '<span class="asst-model" id="asst-model">' + (modelUsed ? 'modèle ' + esc(modelUsed) : '') + '</span>' +
      '<span class="grow"></span>' +
      '<button class="btn small" id="asst-change">Changer la clé</button>' +
      '<button class="btn small" id="asst-forget">Supprimer la clé</button>' +
      '</div>' +
      '<div class="asst-ctx">Contexte joint automatiquement : ' + esc(ctx ? ctx.split('\n')[0].replace('DOSSIER : ', '') + ' · situation nette ' + fmtShort() : 'aucun dossier saisi') + '</div>' +
      '<label class="asst-lab" for="asst-q">Votre question</label>' +
      '<textarea id="asst-q" rows="3" placeholder="Ex. : la situation nette est-elle inférieure au quart du capital, et que faut-il en écrire dans le rapport ?"></textarea>' +
      '<div class="asst-actions">' +
      '<button class="btn primary" id="asst-ask">Demander</button>' +
      '<span class="asst-hint">Réponse générée par Gemini à partir des chiffres saisis. À vérifier : aucun calcul de l\'outil n\'est modifié.</span>' +
      '</div>' +
      '<div id="asst-msg"></div>' +
      '<div class="asst-answer" id="asst-answer" hidden><div class="ah" id="asst-ah"></div><div class="ab" id="asst-ab"></div></div>';
  }

  function fmtShort() {
    const UI = window.AuditUI, E = window.AuditEngine;
    if (!UI || !E) return '—';
    const r = UI.results();
    return E.fmt(r.sn) + ' ' + r.unite + ' (seuil ' + E.fmt(r.seuil) + ')';
  }

  function msg(kind, text) {
    const box = $('#asst-msg');
    if (!box) return;
    box.innerHTML = text ? '<div class="asst-msg ' + kind + '">' + esc(text) + '</div>' : '';
  }

  function wire() {
    const close = $('#asst-close');
    if (close) close.onclick = hide;
    const save = $('#asst-save');
    if (save) save.onclick = () => {
      const v = ($('#asst-key') && $('#asst-key').value || '').trim();
      if (!v) { msg('warn', 'Collez une clé, ou fermez cette fenêtre : le reste de l\'outil fonctionne sans clé.'); return; }
      setKey(v);
      modelUsed = '';
      render();
      msg('ok', 'Clé enregistrée sur cet appareil. Posez votre question.');
    };
    const change = $('#asst-change');
    if (change) change.onclick = () => { setKey(''); modelUsed = ''; render(); };
    const forget = $('#asst-forget');
    if (forget) forget.onclick = () => { setKey(''); modelUsed = ''; render(); msg('ok', 'Clé supprimée de cet appareil.'); };
    const ask = $('#asst-ask');
    if (ask) ask.onclick = askGemini;
    const q = $('#asst-q');
    if (q) q.onkeydown = (e) => { if (e.key === 'Enter' && (e.ctrlKey || e.metaKey)) { e.preventDefault(); askGemini(); } };
  }

  function render() {
    const b = $('#asst-body');
    if (!b) return;
    b.innerHTML = bodyHtml();
    wire();
  }

  /* ---------- appel Gemini ---------- */
  async function callModel(model, key, prompt, withThinking) {
    const body = {
      systemInstruction: { parts: [{ text: SYSTEM }] },
      contents: [{ role: 'user', parts: [{ text: prompt }] }],
      generationConfig: { temperature: 0.2, maxOutputTokens: 4096 }
    };
    if (withThinking) body.generationConfig.thinkingConfig = { thinkingLevel: 'LOW' };
    const res = await fetch(API + model + ':generateContent', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json', 'x-goog-api-key': key },
      body: JSON.stringify(body)
    });
    let data = null;
    try { data = await res.json(); } catch (e) { data = null; }
    return { ok: res.ok, status: res.status, data: data };
  }

  function apiError(data) {
    if (!data) return '';
    if (data.error && data.error.message) return String(data.error.message);
    return '';
  }

  function answerText(data) {
    const c = data && data.candidates && data.candidates[0];
    if (!c) return '';
    const parts = (c.content && c.content.parts) || [];
    return parts.filter((p) => p && typeof p.text === 'string' && !p.thought).map((p) => p.text).join('').trim();
  }

  async function askGemini() {
    if (busy) return;
    const key = getKey();
    if (!key) { render(); msg('warn', 'Aucune clé enregistrée : l\'assistant ne peut pas interroger Gemini.'); return; }
    const qEl = $('#asst-q');
    const q = (qEl && qEl.value || '').trim();
    if (q.length < 3) { msg('warn', 'Écrivez une question (au moins quelques mots).'); return; }
    const ctx = dossierContext();
    const prompt = 'DOSSIER EN COURS (données saisies par l\'auditeur, à prendre telles quelles) :\n' + (ctx || 'aucun dossier saisi') +
      '\n\nQUESTION DE L\'AUDITEUR : ' + q;

    busy = true;
    const btn = $('#asst-ask');
    if (btn) { btn.disabled = true; btn.textContent = 'Interrogation…'; }
    msg('ok', 'Question envoyée à Gemini avec le résumé du dossier.');
    const ans = $('#asst-answer');
    if (ans) ans.hidden = true;

    let lastErr = '';
    let done = false;
    try {
      for (const model of MODELS) {
        for (const withThinking of (thinkMode ? [true, false] : [false])) {
          let r;
          try { r = await callModel(model, key, prompt, withThinking); }
          catch (e) {
            msg('ko', 'Connexion à Google impossible depuis ce navigateur. Vérifiez le réseau, un éventuel blocage ou un mode hors ligne, puis réessayez.');
            return;
          }
          if (r.ok) {
            const txt = answerText(r.data);
            modelUsed = model;
            if (!txt) {
              const pf = r.data && r.data.promptFeedback && r.data.promptFeedback.blockReason;
              msg('warn', pf ? 'Gemini a bloqué la demande (' + pf + '). Reformulez la question.' : 'Gemini n\'a renvoyé aucun texte. Reformulez la question ou réessayez.');
              return;
            }
            const ab = $('#asst-ab'), ah = $('#asst-ah');
            if (ab) ab.textContent = txt;
            if (ah) ah.textContent = 'Réponse de ' + model + ' · ' + new Date().toLocaleTimeString('fr-FR', { hour: '2-digit', minute: '2-digit' });
            if (ans) ans.hidden = false;
            msg('ok', '');
            const m = $('#asst-model'); if (m) m.textContent = 'modèle ' + model;
            done = true;
            return;
          }
          lastErr = apiError(r.data);
          const st = r.status;
          if (st === 401 || st === 403 || (st === 400 && /api key|API_KEY|key not valid|permission/i.test(lastErr))) {
            msg('ko', 'Clé refusée par Google. Vérifiez la clé (elle commence par AIza) ou créez-en une nouvelle, puis enregistrez-la à nouveau.' + (lastErr ? ' Message : ' + lastErr : ''));
            return;
          }
          if (st === 429) {
            msg('warn', 'Quota atteint pour cette clé (limite gratuite). Attendez une minute avant de redemander.');
            return;
          }
          if (st === 404) break;              // modèle absent pour cette clé : on passe au suivant
          if (st === 400 && withThinking) { thinkMode = false; continue; }  // thinkingConfig refusé : on réessaie sans, et on s'en souvient
          msg('ko', 'Gemini a répondu par une erreur (' + st + ').' + (lastErr ? ' Message : ' + lastErr : ''));
          return;
        }
        if (done) break;
      }
      if (!done) msg('ko', 'Aucun modèle Gemini accessible avec cette clé.' + (lastErr ? ' Dernier message : ' + lastErr : ''));
    } finally {
      busy = false;
      const b = $('#asst-ask');
      if (b) { b.disabled = false; b.textContent = 'Demander'; }
    }
  }

  /* ---------- ouverture / fermeture ---------- */
  function show() {
    const m = $('#asst');
    if (!m) return;
    render();
    m.hidden = false;
    const q = $('#asst-q');
    if (q) q.focus();
  }
  function hide() { const m = $('#asst'); if (m) m.hidden = true; }

  document.addEventListener('DOMContentLoaded', function () {
    const m = $('#asst');
    if (m) m.addEventListener('click', (e) => { if (e.target.id === 'asst') hide(); });
    const b = $('#btn-assistant');
    if (b) b.onclick = show;
  });
  document.addEventListener('keydown', function (e) {
    const m = $('#asst');
    if (e.key === 'Escape' && m && !m.hidden) hide();
  });

  window.AuditAssistant = { open: show, close: hide };
})();
