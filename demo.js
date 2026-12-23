/* Jeu de démonstration : cas ALPHA (dossier 1), chiffres du sujet — montants en KDH */
window.AUDIT_DEMOS = {
  alpha: {
    nom: 'Cas ALPHA — SARL (dossier 1)',
    exercice: '2026',
    forme: 'SARL',
    unite: 'KDH',
    tauxIs: '20',
    capital: { souscrit: '1000', verse: '1000', nonAppele: '', dateImmo: '' },
    actif: {
      nonValeurs: '', incorp: '', corp: '', fin: '',
      stocks: '88790', clients: '8923', fournDeb: '7', autresCreances: '22889',
      comptesRatt: '172', treso: '738'
    },
    passif: {
      capital: '1000', primes: '', reserves: '', ran: '-18251', resultat: '-7129',
      subventions: '', provRegl: '', dettesFin: '', ccAssocies: '',
      fournisseurs: '43332', clientsCred: '2262', dettesFisc: '100303',
      autresDettes: '', provRisques: '', ecartsPassif: '', decouverts: ''
    },
    cpc: {
      ventes: '27271', varStocks: '-30697', immoProduites: '', subvExpl: '', autresProduits: '', reprises: '1010',
      achats: '', autresChargesExt: '2420', impotsTaxes: '', personnel: '', autresCharges: '', dotations: '',
      prodFin: '', chgFin: '', prodNC: '164', chgNC: '2293', impot: '165'
    },
    cc: { montant: '91327', taux: '3', interets: '', tauxMax: '2.15', bloque: 'non' },
    banque: {
      soldeComptable: '689.63', soldeReleve: '716.91',
      chequesNonPresentes: '27.28', virementsTransit: '', fraisNonCompta: '', erreursCompta: '',
      ancienneteJours: '352'
    },
    tva: {
      creditOuverture: '3903', tvaFacturee: '2761', tvaRecuperable: '667',
      regularisations: '83', creditDeclare: '4053', caComptable: '27271', caTaxable: '13807'
    },
    seuils: { base: 'MANUEL', tauxSS: '5', pctET: '60', pctSR: '5', ssManuel: '1215' },
    n1: { resultat: '-5376', sn: '-17250', ca: '23440' }
  }
};
