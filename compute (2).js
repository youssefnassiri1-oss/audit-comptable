/* Audit Comptable — moteur de calcul (aucune dépendance) */
(function (root) {
  'use strict';

  const num = (v) => {
    if (v === null || v === undefined || v === '') return 0;
    if (typeof v === 'number') return isFinite(v) ? v : 0;
    let s = String(v).replace(/\s|\u00a0|\u202f/g, '').replace(/[^\d,.\-]/g, '');
    if (s.includes(',') && s.includes('.')) {
      if (s.lastIndexOf(',') > s.lastIndexOf('.')) s = s.replace(/\./g, '').replace(',', '.');
      else s = s.replace(/,/g, '');
    } else if (s.includes(',')) s = s.replace(',', '.');
    const n = parseFloat(s);
    return isFinite(n) ? n : 0;
  };

  const pct = (a, b) => (b ? (a / b) * 100 : null);
  const div = (a, b) => (b ? a / b : null);

  function compute(s) {
    const A = s.actif || {}, P = s.passif || {}, C = s.cpc || {};
    const U = s.unite || 'KDH';
    const forme = s.forme === 'SA' ? 'SA' : 'SARL';

    /* ---------- 1. Totaux ---------- */
    const actifImmobilise = num(A.incorp) + num(A.corp) + num(A.fin);
    const actifCirculant = num(A.stocks) + num(A.clients) + num(A.fournDeb) + num(A.autresCreances);
    const totalActif = num(A.nonValeurs) + actifImmobilise + actifCirculant + num(A.comptesRatt) + num(A.treso);

    const capitauxPropres =
      num(P.capital) - num(s.capital && s.capital.nonAppele) + num(P.primes) + num(P.reserves) +
      num(P.ran) + num(P.resultat) + num(P.subventions) + num(P.provRegl);

    const dettesCT = num(P.fournisseurs) + num(P.clientsCred) + num(P.dettesFisc) + num(P.autresDettes) + num(P.decouverts);
    const dettesDurables = num(P.dettesFin) + num(P.provRisques) + num(P.ecartsPassif) + num(P.ccAssocies);
    const totalDettes = dettesCT + dettesDurables;
    const totalPassif = capitauxPropres + totalDettes;

    const ecartBilan = totalActif - totalPassif;

    /* ---------- 2. Situation nette ---------- */
    const nonValeurs = num(A.nonValeurs);
    const sn = totalActif - nonValeurs - totalDettes;   // définition CGNC
    const snControle = capitauxPropres - nonValeurs;    // identité de contrôle
    const capital = num(P.capital);
    const seuil = capital * 0.25;
    const ecartSeuil = sn - seuil;
    const seuilAtteint = capital > 0 ? sn < seuil : null;
    const montantReduction = Math.max(0, -ecartSeuil);
    const pertesNonImputees = Math.max(0, -sn - Math.max(0, num(P.reserves)));

    const delai = forme === 'SA'
      ? { texte: 'réduction du capital au plus tard à la clôture du deuxième exercice suivant celui où la perte a été constatée', mois: 3, ref: 'loi 17-95, art. 357' }
      : { texte: 'réduction du capital au plus tard à la clôture de l\'exercice suivant celui où la perte a été constatée', mois: 3, ref: 'loi 5-96, art. 86' };

    /* ---------- 3. Capital libéré ---------- */
    const souscrit = num(s.capital && s.capital.souscrit) || capital;
    const verse = num(s.capital && s.capital.verse);
    const nonAppele = num(s.capital && s.capital.nonAppele);
    const pctLibere = souscrit ? (verse / souscrit) * 100 : null;
    const capitalEntierementLibere = pctLibere !== null ? pctLibere >= 99.999 : null;

    /* ---------- 4. Compte courant d'associés ---------- */
    const cc = s.cc || {};
    const ccMontant = num(cc.montant) || num(P.ccAssocies);
    const ccTaux = num(cc.taux);
    const ccInterets = num(cc.interets);
    const ccBloque = !!cc.bloque;
    const tauxMax = num(cc.tauxMax) || 2.15;
    const plafondInterets = Math.min(ccMontant, capital);
    const interetsDeductibles = capitalEntierementLibere === false
      ? 0
      : Math.min(ccInterets, plafondInterets * (tauxMax / 100));
    const interetsNonDeductibles = Math.max(0, ccInterets - interetsDeductibles);
    const tauxIs = num(s.tauxIs) || 20;
    const economieIsPerdue = interetsNonDeductibles * (tauxIs / 100);

    /* ---------- 5. Rapprochement bancaire ---------- */
    const b = s.banque || {};
    const soldeComptable = num(b.soldeComptable);
    const soldeReleve = num(b.soldeReleve);
    const chequesNP = num(b.chequesNonPresentes);
    const virementsTransit = num(b.virementsTransit);
    const fraisNonCompta = num(b.fraisNonCompta);
    const erreurs = num(b.erreursCompta);
    const banqueSaisie = soldeComptable !== 0 || soldeReleve !== 0;
    const comptableAjuste = soldeComptable - fraisNonCompta + erreurs;
    const releveAjuste = soldeReleve - chequesNP + virementsTransit;
    const ecartBanque = comptableAjuste - releveAjuste;
    const tolB = (s.unite === 'DH' ? 1 : 0.02);
    const banqueOk = banqueSaisie ? Math.abs(ecartBanque) < tolB : null;
    const ancienneteCheque = num(b.ancienneteJours);
    const chequePerime = chequesNP > 0 && ancienneteCheque > 20;
    const chequePrescrit = chequesNP > 0 && ancienneteCheque > 180;

    /* ---------- 6. Crédit de TVA ---------- */
    const t = s.tva || {};
    const tvaSaisie = num(t.creditOuverture) !== 0 || num(t.creditDeclare) !== 0 || num(t.tvaFacturee) !== 0;
    const creditOuverture = num(t.creditOuverture);
    const tvaFacturee = num(t.tvaFacturee);
    const tvaRecup = num(t.tvaRecuperable);
    const regularisations = num(t.regularisations);
    const creditCalcule = creditOuverture - tvaFacturee + tvaRecup + regularisations;
    const creditDeclare = num(t.creditDeclare);
    const ecartTva = creditDeclare - creditCalcule;
    const anneesAbsorption = tvaFacturee > 0 ? creditDeclare / tvaFacturee : null;
    const caComptable = num(t.caComptable) || num(C.ventes);
    const caTaxable = num(t.caTaxable);
    const ecartCaPct = caComptable ? ((caComptable - caTaxable) / caComptable) * 100 : null;

    /* ---------- 7. Seuils d'importance ---------- */
    const se = s.seuils || {};
    const baseSeuil = se.base === 'MANUEL' ? num(se.ssManuel)
      : se.base === 'ACTIF' ? totalActif
      : se.base === 'CP' ? Math.abs(capitauxPropres)
      : caComptable;
    const tauxSS = num(se.tauxSS) || 5;
    const ss = se.base === 'MANUEL' ? num(se.ssManuel) : baseSeuil * (tauxSS / 100);
    const et = ss * (num(se.pctET) || 60) / 100;
    const sr = ss * (num(se.pctSR) || 5) / 100;

    /* ---------- 8. CPC recalculé ---------- */
    const produitsExpl = num(C.ventes) + num(C.varStocks) + num(C.immoProduites) + num(C.subvExpl) + num(C.autresProduits) + num(C.reprises);
    const chargesExpl = num(C.achats) + num(C.autresChargesExt) + num(C.impotsTaxes) + num(C.personnel) + num(C.autresCharges) + num(C.dotations);
    const resultatExpl = produitsExpl - chargesExpl;
    const resultatFin = num(C.prodFin) - num(C.chgFin);
    const resultatNC = num(C.prodNC) - num(C.chgNC);
    const resultatAvantImpot = resultatExpl + resultatFin + resultatNC;
    const resultatNetCalcule = resultatAvantImpot - num(C.impot);
    const ecartResultat = num(P.resultat) - resultatNetCalcule;

    /* ---------- 9. Ratios ---------- */
    const bfr = actifCirculant - dettesCT;
    const caf = resultatNetCalcule + num(C.dotations);
    const R = [];
    const push = (label, value, unit, seuil, statut, formule, note) =>
      R.push({ label, value, unit, seuil, statut, formule, note });

    const lg = div(actifCirculant + num(A.treso), dettesCT);
    push('Liquidité générale', lg, 'x', '≥ 1', lg === null ? 'na' : lg >= 1 ? 'ok' : lg >= 0.8 ? 'warn' : 'ko',
      '(stocks + créances + trésorerie) / dettes à court terme',
      'Sous 1, l\'actif circulant ne couvre pas les dettes à court terme.');

    const lr = div(num(A.stocks) + num(A.clients) + num(A.fournDeb) + num(A.autresCreances), dettesCT);
    push('Liquidité réduite', lr, 'x', '≥ 1', lr === null ? 'na' : lr >= 1 ? 'ok' : lr >= 0.7 ? 'warn' : 'ko',
      '(stocks + créances) / dettes à court terme', 'Mesure la couverture hors trésorerie.');

    const li = div(num(A.treso), dettesCT);
    push('Liquidité immédiate', li, 'x', '≥ 0,3', li === null ? 'na' : li >= 0.3 ? 'ok' : li >= 0.1 ? 'warn' : 'ko',
      'trésorerie / dettes à court terme', 'Trésorerie disponible face aux dettes immédiates.');

    const auto = div(capitauxPropres, totalPassif);
    push('Autonomie financière', auto === null ? null : auto * 100, '%', '≥ 30 %', auto === null ? 'na' : auto >= 0.3 ? 'ok' : auto >= 0.15 ? 'warn' : 'ko',
      'capitaux propres / total du passif', 'Part des ressources propres dans le financement.');

    const endet = capitauxPropres > 0 ? div(totalDettes, capitauxPropres) : null;
    push('Endettement (dettes / CP)', endet, 'x', '≤ 1,5', capitauxPropres > 0 ? (endet <= 1.5 ? 'ok' : endet <= 2.5 ? 'warn' : 'ko') : 'na',
      'total des dettes / capitaux propres', capitauxPropres > 0 ? 'Au-delà de 1,5, les dettes pèsent plus que les ressources propres.' : 'Non significatif : capitaux propres négatifs.');

    const margeNette = div(resultatNetCalcule, num(C.ventes));
    push('Marge nette', margeNette === null ? null : margeNette * 100, '%', '> 0', margeNette === null ? 'na' : margeNette > 0 ? 'ok' : 'ko',
      'résultat net / chiffre d\'affaires', 'Rentabilité finale de l\'exercice.');

    const re = div(resultatExpl, actifImmobilise + bfr);
    push('Rentabilité économique', re === null ? null : re * 100, '%', '> 0', re === null ? 'na' : re > 0 ? 'ok' : 'ko',
      'résultat d\'exploitation / (immobilisations + BFR)', 'Performance de l\'actif économique.');

    const rf = capitauxPropres > 0 ? div(resultatNetCalcule, capitauxPropres) : null;
    push('Rentabilité financière', rf === null ? null : rf * 100, '%', '> 0', rf === null ? 'na' : rf > 0 ? 'ok' : 'ko',
      'résultat net / capitaux propres', capitauxPropres > 0 ? 'Rendement des capitaux propres.' : 'Non significatif : capitaux propres négatifs.');

    push('BFR', bfr, U, '≤ 0 ou financé', bfr <= 0 ? 'ok' : 'warn',
      '(stocks + créances) − dettes à court terme', 'Besoin de financement du cycle d\'exploitation.');

    const bfrJours = num(C.ventes) > 0 ? (bfr / num(C.ventes)) * 360 : null;
    push('BFR en jours de CA', bfrJours, 'j', '≤ 90 j', bfrJours === null ? 'na' : bfrJours <= 90 ? 'ok' : bfrJours <= 150 ? 'warn' : 'ko',
      'BFR / chiffre d\'affaires × 360', 'Poids du cycle d\'exploitation.');

    const delaiClients = num(C.ventes) > 0 ? (num(A.clients) / num(C.ventes)) * 360 : null;
    push('Délai clients', delaiClients, 'j', '≤ 90 j', delaiClients === null ? 'na' : delaiClients <= 90 ? 'ok' : delaiClients <= 120 ? 'warn' : 'ko',
      'créances clients / CA × 360', 'Lenteur de recouvrement, risque de créances douteuses.');

    const delaiFourn = num(C.achats) > 0 ? (num(P.fournisseurs) / num(C.achats)) * 360 : null;
    push('Délai fournisseurs', delaiFourn, 'j', '≤ 90 j', delaiFourn === null ? 'na' : delaiFourn <= 90 ? 'ok' : delaiFourn <= 120 ? 'warn' : 'ko',
      'dettes fournisseurs / achats × 360', 'Dépendance aux délais de paiement obtenus.');

    const couvFin = div(num(P.dettesFin), caf);
    push('Capacité de remboursement', couvFin, 'ans', '≤ 4 ans', couvFin === null ? 'na' : couvFin <= 4 ? 'ok' : couvFin <= 7 ? 'warn' : 'ko',
      'dettes de financement / CAF', 'Nombre d\'années de CAF pour rembourser la dette financière.');

    const poidsStocks = div(num(A.stocks), totalActif);
    push('Poids des stocks dans l\'actif', poidsStocks === null ? null : poidsStocks * 100, '%', '≤ 50 %', poidsStocks === null ? 'na' : poidsStocks <= 0.5 ? 'ok' : 'warn',
      'stocks / total actif', 'Concentration de l\'actif sur les stocks : risque de dépréciation.');

    const poidsGroupe = div(num(P.ccAssocies), totalPassif);
    push('Poids des comptes courants d\'associés', poidsGroupe === null ? null : poidsGroupe * 100, '%', '≤ 50 %', poidsGroupe === null ? 'na' : poidsGroupe <= 0.5 ? 'ok' : 'warn',
      'comptes courants d\'associés / total passif', 'Financement dépendant des associés.');

    const tresoSurDettes = div(num(A.treso), dettesCT);
    push('Trésorerie / dettes à court terme', tresoSurDettes === null ? null : tresoSurDettes * 100, '%', '≥ 10 %', tresoSurDettes === null ? 'na' : tresoSurDettes >= 0.1 ? 'ok' : 'ko',
      'trésorerie / dettes à court terme', 'Marge de manœuvre immédiate.');

    /* ---------- 10. Tests de cohérence ---------- */
    const K = [];
    const chk = (id, label, statut, detail, ref) => K.push({ id, label, statut, detail, ref });

    const tolBilan = Math.max(1, totalActif * 0.0005);
    chk('equilibre', 'Équilibre du bilan (actif = passif)',
      Math.abs(ecartBilan) < tolBilan ? 'ok' : 'ko',
      `Total actif ${fmt(totalActif)} ${U} — total passif ${fmt(totalPassif)} ${U} — écart ${fmt(ecartBilan)} ${U}` +
      (Math.abs(ecartBilan) > 0 && Math.abs(ecartBilan) < tolBilan ? ' (écart d\'arrondi, sous la tolérance de ' + fmt(tolBilan) + ' ' + U + ').' : '.'),
      'Bilan : total actif = total passif');

    chk('resultat', 'Résultat du CPC repris au passif',
      Math.abs(ecartResultat) < Math.max(1, Math.abs(resultatNetCalcule) * 0.005) ? 'ok' : 'ko',
      `Résultat au passif ${fmt(num(P.resultat))} ${U} — résultat recalculé ${fmt(resultatNetCalcule)} ${U} — écart ${fmt(ecartResultat)} ${U}.`,
      'CPC : résultat net = résultat net des capitaux propres');

    chk('cp', 'Cohérence des capitaux propres',
      Math.abs((capitauxPropres - (num(P.capital) - num(s.capital && s.capital.nonAppele) + num(P.primes) + num(P.reserves) + num(P.ran) + num(P.resultat) + num(P.subventions) + num(P.provRegl)))) < 0.5 ? 'ok' : 'warn',
      `Capitaux propres ${fmt(capitauxPropres)} ${U} (capital + primes + réserves + report à nouveau + résultat + subventions + provisions réglementées − capital non appelé).`,
      'CGNC : capitaux propres');

    chk('sn', 'Situation nette : deux calculs concordants',
      Math.abs(sn - snControle) < Math.max(1, Math.abs(sn) * 0.005) ? 'ok' : 'warn',
      `Actif − non-valeurs − dettes = ${fmt(sn)} ${U} ; capitaux propres − non-valeurs = ${fmt(snControle)} ${U}.`,
      'CGNC : situation nette');

    if (capitalEntierementLibere !== null) {
      chk('libere', 'Capital souscrit et libéré',
        capitalEntierementLibere ? 'ok' : 'warn',
        `Capital souscrit ${fmt(souscrit)} ${U} — versé ${fmt(verse)} ${U} — ${pctLibere === null ? '—' : fmt(pctLibere, 1) + ' %'} libéré.`,
        forme === 'SA' ? 'loi 17-95, art. 21 (1/4 à la souscription, solde en 3 ans)' : 'loi 5-96, art. 51 (1/4 à la constitution, solde en 5 ans)');
    }

    if (banqueSaisie) {
      chk('banque', 'Rapprochement bancaire',
        banqueOk ? 'ok' : 'ko',
        `Solde comptable ajusté ${fmt(comptableAjuste, 2)} — relevé ajusté ${fmt(releveAjuste, 2)} — écart ${fmt(ecartBanque, 2)}.`,
        'État de rapprochement bancaire');
    }

    if (tvaSaisie) {
      chk('tva', 'Crédit de TVA reconstitué',
        Math.abs(ecartTva) < Math.max(num(s.unite === 'DH' ? 1 : 0.02), sr) ? 'ok' : 'warn',
        `Crédit reconstitué ${fmt(creditCalcule)} ${U} — crédit déclaré ${fmt(creditDeclare)} ${U} — écart ${fmt(ecartTva)} ${U} (seuil de remontée ${fmt(sr)} ${U}).`,
        'CGI art. 101 (report du crédit), art. 103 (remboursement)');
    }

    if (caTaxable > 0 && caComptable > 0) {
      const ec = Math.abs(ecartCaPct);
      chk('ca', 'CA comptable et CA déclaré à la TVA',
        ec < 5 ? 'ok' : ec < 20 ? 'warn' : 'ko',
        `CA comptable ${fmt(caComptable)} ${U} — base taxable déclarée ${fmt(caTaxable)} ${U} — écart ${fmt(caComptable - caTaxable)} ${U} (${fmt(ecartCaPct, 1)} %).`,
        'CGI art. 95 (fait générateur), art. 96 (base imposable)');
    }

    if (num(A.treso) < 0) chk('treso', 'Trésorerie active négative', 'ko', 'Une trésorerie active ne peut pas être négative : elle doit figurer en trésorerie-passif (découverts).', 'CGNC : trésorerie');

    if (num(A.stocks) < 0) chk('stocks', 'Stocks négatifs', 'ko', 'Un stock ne peut pas être négatif : vérifier la variation de stocks et les inventaires.', 'CGNC : stocks');

    if (num(C.ventes) > 0 && resultatExpl < 0 && num(C.dotations) === 0) {
      chk('dot', 'Absence de dotations aux amortissements', 'warn', 'Aucune dotation alors que l\'exploitation est déficitaire : vérifier le plan d\'amortissement et la dépréciation des stocks et créances.', 'CGNC : amortissements et provisions');
    }

    if (num(P.capital) === 0) chk('capital', 'Capital social nul', 'ko', 'Le capital social est vide : la saisie est incomplète, le seuil du quart ne peut pas être calculé.', 'loi 5-96 art. 86 / loi 17-95 art. 357');

    if (num(P.ran) > 0 && num(P.resultat) > 0) chk('ran', 'Report à nouveau créditeur avec résultat bénéficiaire', 'info', 'Vérifier l\'affectation du résultat de l\'exercice précédent et la dotation à la réserve légale.', 'CGNC : affectation du résultat');

    /* ---------- 11. Continuité d'exploitation ---------- */
    const F = [];
    const fac = (label, valeur, nature, commentaire) => F.push({ label, valeur, nature, commentaire });
    fac('Situation nette', `${fmt(sn)} ${U}`, sn < 0 ? 'aggravant' : seuilAtteint ? 'aggravant' : 'neutre',
      sn < 0 ? 'Capitaux propres négatifs : le seuil du quart du capital est franchi.' : seuilAtteint ? 'Sous le quart du capital.' : 'Au-dessus du quart du capital.');
    fac('Seuil légal (1/4 du capital)', `${fmt(seuil)} ${U}`, seuilAtteint ? 'aggravant' : 'atténuant',
      seuilAtteint ? `Écart de ${fmt(ecartSeuil)} ${U} : art. ${forme === 'SA' ? '357 loi 17-95' : '86 loi 5-96'} déclenché.` : 'Seuil respecté.');
    fac('Résultat net de l\'exercice', `${fmt(resultatNetCalcule)} ${U}`, resultatNetCalcule < 0 ? 'aggravant' : 'atténuant',
      resultatNetCalcule < 0 ? 'Perte de l\'exercice.' : 'Exercice bénéficiaire.');
    fac('Résultat d\'exploitation', `${fmt(resultatExpl)} ${U}`, resultatExpl < 0 ? 'aggravant' : 'atténuant',
      resultatExpl < 0 ? 'L\'exploitation elle-même ne couvre pas ses charges.' : 'L\'exploitation dégage un résultat.');
    if (s.n1 && (num(s.n1.resultat) !== 0 || num(s.n1.sn) !== 0)) {
      const pertes = (num(s.n1.resultat) < 0 && resultatNetCalcule < 0);
      fac('Tendance (N-1)', `Résultat N-1 ${fmt(num(s.n1.resultat))} ${U}`, pertes ? 'aggravant' : 'atténuant',
        pertes ? 'Deux exercices déficitaires consécutifs.' : 'Pas de série de pertes.');
      if (num(s.n1.sn) !== 0) fac('Situation nette N-1', `${fmt(num(s.n1.sn))} ${U}`, num(s.n1.sn) < seuil ? 'aggravant' : 'atténuant',
        num(s.n1.sn) < seuil ? 'Le seuil était déjà franchi à la clôture précédente.' : 'Le franchissement est récent.');
    }
    fac('Trésorerie disponible', `${fmt(num(A.treso))} ${U}`, num(A.treso) <= 0 ? 'aggravant' : 'neutre',
      num(A.treso) <= 0 ? 'Aucune trésorerie disponible.' : 'Trésorerie positive.');
    fac('Liquidité générale', lg === null ? '—' : `${fmt(lg, 2)} x`, lg === null ? 'neutre' : lg < 1 ? 'aggravant' : 'atténuant',
      lg !== null && lg < 1 ? 'Actif circulant insuffisant pour les dettes à court terme.' : 'Couverture des dettes à court terme assurée.');
    fac('Dépendance au financement des associés', `${fmt(ccMontant)} ${U}`, poidsGroupe !== null && poidsGroupe > 0.5 ? 'aggravant' : 'neutre',
      'Comptes courants d\'associés : soutien réel, mais fragile s\'il n\'est pas écrit.');
    fac('Dettes financières', `${fmt(num(P.dettesFin))} ${U}`, num(P.dettesFin) > 0 ? 'neutre' : 'atténuant',
      num(P.dettesFin) > 0 ? 'Dette bancaire à rembourser.' : 'Aucune dette bancaire à la clôture.');
    fac('Capital libéré', pctLibere === null ? '—' : `${fmt(pctLibere, 1)} %`, capitalEntierementLibere === false ? 'aggravant' : 'atténuant',
      capitalEntierementLibere === false ? 'Capital non entièrement libéré : les intérêts de comptes courants perdent leur déductibilité.' : 'Capital entièrement libéré.');

    const aggravants = F.filter((f) => f.nature === 'aggravant').length;
    let conclusion;
    if (seuilAtteint && sn < 0) {
      conclusion = {
        niveau: 'critique',
        titre: 'Incertitude significative sur la continuité d\'exploitation',
        texte: `La situation nette (${fmt(sn)} ${U}) est négative et inférieure au quart du capital social (${fmt(seuil)} ${U}). L'article ${forme === 'SA' ? '357 de la loi 17-95' : '86 de la loi 5-96'} est déclenché : l'organe compétent doit être consulté dans les trois mois de l'approbation des comptes, et le capital réduit ou reconstitué selon le calendrier légal. À défaut de soutien écrit des associés et d'informations claires dans l'état des informations complémentaires, le rapport devrait comporter un paragraphe sur l'incertitude significative liée à la continuité d'exploitation.`
      };
    } else if (seuilAtteint) {
      conclusion = {
        niveau: 'alerte',
        titre: 'Seuil du quart du capital franchi',
        texte: `La situation nette (${fmt(sn)} ${U}) est inférieure au quart du capital social (${fmt(seuil)} ${U}) sans être négative. La procédure de l'article ${forme === 'SA' ? '357 de la loi 17-95' : '86 de la loi 5-96'} s'applique : consultation dans les trois mois, puis réduction du capital ou reconstitution.`
      };
    } else {
      conclusion = {
        niveau: 'ok',
        titre: 'Pas d\'alerte légale sur la situation nette',
        texte: `La situation nette (${fmt(sn)} ${U}) reste au-dessus du quart du capital social (${fmt(seuil)} ${U}). Les autres indicateurs de continuité sont à documenter, mais aucun seuil légal n'est franchi.`
      };
    }

    const critiques = K.filter((k) => k.statut === 'ko').length;
    const alertes = K.filter((k) => k.statut === 'warn').length;

    return {
      unite: U, forme,
      totaux: { actifImmobilise, actifCirculant, totalActif, capitauxPropres, dettesCT, dettesDurables, totalDettes, totalPassif, ecartBilan },
      sn, snControle, nonValeurs, capital, seuil, ecartSeuil, seuilAtteint, montantReduction, pertesNonImputees, delai,
      capitalDetail: { souscrit, verse, nonAppele, pctLibere, entierementLibere: capitalEntierementLibere },
      cc: { montant: ccMontant, taux: ccTaux, interets: ccInterets, bloque: ccBloque, tauxMax, plafondInterets, interetsDeductibles, interetsNonDeductibles, economieIsPerdue, tauxIs },
      banque: { saisi: banqueSaisie, soldeComptable, soldeReleve, comptableAjuste, releveAjuste, ecartBanque, ok: banqueOk, chequePerime, chequePrescrit, ancienneteCheque },
      tva: { saisi: tvaSaisie, creditCalcule, creditDeclare, ecartTva, anneesAbsorption, caComptable, caTaxable, ecartCaPct, sr },
      seuils: { baseSeuil, ss, et, sr },
      resultat: { produitsExpl, chargesExpl, resultatExpl, resultatFin, resultatNC, resultatAvantImpot, resultatNetCalcule, ecartResultat, caf, bfr },
      ratios: R, checks: K, facteurs: F, conclusion,
      compteurs: { critiques, alertes, ok: K.filter((k) => k.statut === 'ok').length, aggravants }
    };
  }

  function fmt(n, d) {
    if (n === null || n === undefined || !isFinite(n)) return '—';
    if (Math.abs(n) < 0.005) n = 0;
    const dec = d === undefined ? (Math.abs(n) >= 100 ? 0 : 2) : d;
    return n.toLocaleString('fr-FR', { minimumFractionDigits: dec, maximumFractionDigits: dec });
  }

  const api = { compute, fmt, num };
  if (typeof module !== 'undefined' && module.exports) module.exports = api;
  root.AuditEngine = api;
})(typeof window !== 'undefined' ? window : globalThis);
