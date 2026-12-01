// Calcul du programme de départ + affichage du document programme.
(function () {
  const U = () => window.HP_UTIL;
  const DAYS = ['Lundi', 'Mardi', 'Mercredi', 'Jeudi', 'Vendredi', 'Samedi', 'Dimanche'];
  const MEALS = [['matin', 'Petit-déjeuner'], ['c1', 'Collation'], ['midi', 'Déjeuner'], ['c2', 'Collation'], ['soir', 'Dîner']];
  const ACT = { sedentaire: 1.35, leger: 1.5, modere: 1.65, intense: 1.8, athlete: 1.95 };

  // Modèle de repas (base marocaine), à adapter par le coach
  const BASE = [
    { matin: 'Flocons d’avoine + lait + 1 banane + amandes', c1: '1 yaourt nature + 1 fruit', midi: 'Poulet grillé + riz complet + salade marocaine', c2: '1 poignée de noix + 1 pomme', soir: 'Omelette 3 œufs + légumes + pain complet' },
    { matin: '2 œufs + pain complet + fromage frais + thé sans sucre', c1: 'Lben + 2 dattes', midi: 'Tajine de poisson + légumes + 1 tranche de pain', c2: 'Fruit de saison', soir: 'Soupe de légumes + thon + salade' },
    { matin: 'Msemen complet (1) + œufs + olives', c1: 'Yaourt grec + fruits rouges', midi: 'Kefta grillée + lentilles + salade', c2: 'Amandes + orange', soir: 'Poulet + patate douce + légumes vapeur' },
    { matin: 'Bissara + pain complet + huile d’olive', c1: '1 fruit + 5 amandes', midi: 'Couscous aux légumes + poulet (portion contrôlée)', c2: 'Lben', soir: 'Omelette légumes + fromage frais' },
    { matin: 'Flocons d’avoine + lait + dattes', c1: 'Yaourt nature', midi: 'Saumon/sardines + riz + légumes', c2: 'Noix + banane', soir: 'Harira légère + œufs durs' },
    { matin: 'Œufs + avocat + pain complet', c1: 'Fruit de saison', midi: 'Tajine poulet olives + légumes + pain (1 tranche)', c2: 'Yaourt + flocons', soir: 'Salade composée thon + œufs' },
    { matin: 'Pancakes avoine-banane + miel (1 c.)', c1: 'Lben + dattes', midi: 'Viande hachée maigre + pâtes complètes + salade', c2: 'Amandes', soir: 'Soupe + poulet + légumes' }
  ];

  function compute(c) {
    const w = +c.weight || 70, h = +c.height || 170, a = +c.age || 30;
    const male = c.sex !== 'F';
    const bmr = 10 * w + 6.25 * h - 5 * a + (male ? 5 : -161);
    let kcal = bmr * (ACT[c.activity] || 1.5);
    if (c.goal === 'perte') kcal -= 450;
    if (c.goal === 'prise') kcal += 300;
    kcal = Math.round(kcal / 50) * 50;
    const p = Math.round(w * (c.goal === 'perte' ? 2 : 1.8));
    const f = Math.round(w * 0.9);
    const carbs = Math.max(80, Math.round((kcal - p * 4 - f * 9) / 4));
    const water = Math.round(w * 0.035 * 10) / 10;
    return { kcal, p, c: carbs, f, water };
  }

  function draft(client) {
    const m = compute(client);
    return {
      ...m,
      days: DAYS.map((d, i) => ({ day: d, ...BASE[i] })),
      rules: [
        'Boire ' + m.water + ' L d’eau par jour, réparties sur la journée.',
        'Protéine à chaque repas (œufs, poulet, poisson, légumineuses, yaourt).',
        'Limiter sucre, sodas, fritures et pâtisseries ; thé sans sucre ou peu sucré.',
        'Peser les portions la première semaine pour apprendre les quantités.',
        'Dormir 7 à 8 h ; marcher au moins 8 000 pas par jour.',
        'Envoyer poids + photo chaque semaine pour ajuster le programme.'
      ],
      note: ''
    };
  }

  function render(plan, info) {
    const e = U().esc;
    const goal = { perte: 'Perte de poids', prise: 'Prise de masse', maintien: 'Forme & maintien', perf: 'Performance sportive' }[info.goal] || '';
    return `
    <section class="pg cover">
      <img src="../media/emblem.png" alt="" style="width:120px">
      <div class="who">Programme nutritionnel<br><span>${e(info.name || '')}</span></div>
      <div class="meta"><span>${e(info.code || '')}</span>${goal ? `<span>${e(goal)}</span>` : ''}<span>${e(U().date(info.date || new Date().toISOString()))}</span></div>
    </section>
    <section class="pg">
      <h3>Vos objectifs journaliers</h3>
      <div class="kpis">
        <div class="kpi"><small>Calories</small><b class="num">${e(plan.kcal)}<em>kcal</em></b></div>
        <div class="kpi"><small>Protéines</small><b class="num">${e(plan.p)}<em>g</em></b></div>
        <div class="kpi"><small>Glucides</small><b class="num">${e(plan.c)}<em>g</em></b></div>
        <div class="kpi"><small>Lipides</small><b class="num">${e(plan.f)}<em>g</em></b></div>
      </div>
      <p class="disc">Eau : ${e(plan.water)} L / jour.</p>
    </section>
    <section class="pg">
      <h3>Plan alimentaire · 7 jours</h3>
      <div class="days">${(plan.days || []).map(d => `
        <div class="day"><b>${e(d.day)}</b>${MEALS.map(([k, l]) => d[k] ? `<div class="meal"><em>${l}</em><span>${e(d[k])}</span></div>` : '').join('')}</div>`).join('')}
      </div>
    </section>
    <section class="pg">
      <h3>Règles à suivre</h3>
      <ol class="rules">${(plan.rules || []).filter(Boolean).map(r => `<li>${e(r)}</li>`).join('')}</ol>
      ${plan.note ? `<p style="margin-top:14px"><b>Mot du coach :</b> ${e(plan.note)}</p>` : ''}
      <div class="sig"><b>${e(window.HP_CONFIG.COACH_NAME)}</b>Préparateur physique & kinésithérapeute · Oujda</div>
      <p class="disc">Ce programme est personnel. En cas de maladie, grossesse ou traitement médical, demandez l’avis de votre médecin.</p>
    </section>`;
  }

  window.HP_PLAN = { compute, draft, render, DAYS, MEALS };
})();
