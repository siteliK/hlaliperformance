// ============================================================
// Réglages de l'espace HLALI PERFORMANCE
// Remplir SUPABASE_URL et SUPABASE_ANON_KEY (Supabase → Project Settings → API).
// Tant qu'ils sont vides, l'espace tourne en MODE DÉMO (données gardées dans ce navigateur uniquement).
// ============================================================
window.HP_CONFIG = {
  SUPABASE_URL: 'https://efbvfqqfmdsuubnpomnf.supabase.co',
  SUPABASE_ANON_KEY: 'sb_publishable_GdSVGYPWykQpmYE-Ilqzng_K6bIopW4',

  WHATSAPP: '212637806789',          // numéro WhatsApp du coach (format international, sans +)
  COACH_NAME: 'Coach Yassine Hlali',

  // Moyens de paiement affichés au client
  PAYMENT: {
    virement: { label: 'Virement bancaire', details: 'Banque : CIH Bank\nTitulaire : Yassine Hlali\nRIB : 230 570 4797267211016100 14\nIBAN : MA64 2305 7047 9726 7211 0161 0014\nSWIFT : CIHMMAMC' },
    cashplus: { label: 'CashPlus / Wafacash', details: 'Bénéficiaire : Yassine Hlali\nTéléphone : 06 37 80 67 89' },
    centre:   { label: 'Sur place au centre (Oujda)', details: 'Paiement en espèces au centre avant le démarrage.' }
  },

  SERVICES: [
    { id: 'nutri',   name: 'Évaluation & suivi nutritionnel', desc: 'Bilan complet + programme alimentaire 7 jours + suivi 4 semaines', price: 499, active: true },
    { id: 'coach',   name: 'Coaching en ligne',               desc: 'Programme d’entraînement + nutrition + suivi', price: null, active: false },
    { id: 'prep',    name: 'Préparation physique',            desc: 'Force, PPG et HIIT', price: null, active: false },
    { id: 'reeduc',  name: 'Rééducation & prévention',        desc: 'Protocoles après blessure', price: null, active: false }
  ]
};
