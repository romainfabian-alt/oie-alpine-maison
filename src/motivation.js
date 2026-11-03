(function (global) {
  // Motivation, pour un usage sur plusieurs mois (décision de Romain du 31/10/2026) : un seul suivi par appareil.
  //   - objectif de la semaine : 1 à 5 parties (2 par défaut), semaine du lundi au dimanche ;
  //   - série : semaines d'affilée où l'objectif est tenu (la semaine en cours compte dès qu'il est tenu ;
  //     tant qu'elle ne l'est pas, la série s'arrête à la semaine d'avant, sans être perdue) ;
  //   - carnet des sommets : les 11 thèmes, chacun coché à la première partie arrivée au sommet.
  // Compte pour l'objectif : toute partie de l'historique (arrivée au sommet ou arrêtée avec « Terminer » ; une
  // partie abandonnée n'y entre pas). Fonctions pures : le stockage est dans sauvegarde.js.
  var OBJECTIF_MIN = 1, OBJECTIF_MAX = 5, OBJECTIF_DEFAUT = 2;

  function objectifValide(n) { return typeof n === "number" && n % 1 === 0 && n >= OBJECTIF_MIN && n <= OBJECTIF_MAX; }

  // Lundi 0 h (heure de l'appareil) de la semaine de ms.
  function debutSemaine(ms) {
    var d = new Date(ms);
    d.setHours(0, 0, 0, 0);
    d.setDate(d.getDate() - (d.getDay() + 6) % 7);
    return d.getTime();
  }
  // Lundi 0 h de la semaine d'avant ou d'après (setDate garde l'heure juste aux changements d'heure).
  function decaler(debut, semaines) {
    var d = new Date(debut);
    d.setDate(d.getDate() + 7 * semaines);
    return d.getTime();
  }

  function dates(historique) {
    return (Array.isArray(historique) ? historique : []).map(function (e) { return e && e.date; })
      .filter(function (t) { return typeof t === "number" && isFinite(t); });
  }

  function partiesEntre(liste, debut, fin) { return liste.filter(function (t) { return t >= debut && t < fin; }).length; }

  // Parties jouées depuis lundi.
  function cetteSemaine(historique, maintenant) {
    var debut = debutSemaine(maintenant);
    return partiesEntre(dates(historique), debut, decaler(debut, 1));
  }

  function serie(historique, objectif, maintenant) {
    var liste = dates(historique), but = objectifValide(objectif) ? objectif : OBJECTIF_DEFAUT;
    if (!liste.length) return 0;
    var plusAncienne = Math.min.apply(null, liste), debut = debutSemaine(maintenant), fin = decaler(debut, 1), n = 0;
    // La semaine en cours : comptée si l'objectif est déjà tenu, sinon on part de la semaine d'avant.
    if (partiesEntre(liste, debut, fin) >= but) n++;
    fin = debut; debut = decaler(debut, -1);
    while (fin > plusAncienne && partiesEntre(liste, debut, fin) >= but) { n++; fin = debut; debut = decaler(debut, -1); }
    return n;
  }

  // Ce que montre l'accueil : { faites, objectif, atteint, serie }.
  function resume(historique, objectif, maintenant) {
    var but = objectifValide(objectif) ? objectif : OBJECTIF_DEFAUT, faites = cetteSemaine(historique, maintenant);
    return { faites: faites, objectif: but, atteint: faites >= but, serie: serie(historique, but, maintenant) };
  }

  function pluriel(n, mot) { return n + " " + mot + (n > 1 ? "s" : ""); }
  function texteSemaine(r) {
    return r.atteint ? "Objectif de la semaine atteint : " + r.faites + " sur " + r.objectif + "."
      : "Cette semaine : " + pluriel(r.faites, "partie") + " sur " + r.objectif + ".";
  }
  function texteSerie(n) { return n > 0 ? "Série : " + pluriel(n, "semaine") + " d'affilée." : ""; }

  // Carnet : { theme: date de la première arrivée au sommet }. Une partie compte quand au moins un joueur
  // a atteint le sommet. Rend un nouveau carnet, ou le même s'il n'y a rien à cocher.
  function cocher(carnet, entree) {
    var c = carnet && typeof carnet === "object" ? carnet : {};
    if (!entree || typeof entree.theme !== "string" || !Array.isArray(entree.joueurs)) return c;
    var auSommet = entree.complete === true || entree.joueurs.some(function (j) { return j && j.sommet === true; });
    if (!auSommet || typeof c[entree.theme] === "number") return c;
    var nouveau = {};
    Object.keys(c).forEach(function (k) { nouveau[k] = c[k]; });
    nouveau[entree.theme] = typeof entree.date === "number" ? entree.date : Date.now();
    return nouveau;
  }

  var Motivation = { debutSemaine: debutSemaine, cetteSemaine: cetteSemaine, serie: serie, resume: resume,
    texteSemaine: texteSemaine, texteSerie: texteSerie, cocher: cocher, objectifValide: objectifValide,
    OBJECTIF_MIN: OBJECTIF_MIN, OBJECTIF_MAX: OBJECTIF_MAX, OBJECTIF_DEFAUT: OBJECTIF_DEFAUT };
  if (typeof module !== "undefined" && module.exports) module.exports = Motivation;
  else global.Motivation = Motivation;
})(typeof globalThis !== "undefined" ? globalThis : this);
