(function (global) {
  // Proposer de changer de niveau, au podium (décision de Romain du 31/10/2026). L'appli est un outil
  // d'entretien sur plusieurs mois, sans kiné : le niveau doit pouvoir bouger. Jamais automatique, le joueur
  // accepte ou non. Le joueur est reconnu par son prénom (« Joueur 1 » sans prénom), sur cet appareil.
  //   - monter d'un niveau après 3 parties de suite à ce niveau, sommet atteint, sans toucher « Trop dur » ;
  //     proposé de nouveau toutes les 3 parties tant que la série continue (un refus ne revient pas à chaque partie) ;
  //   - descendre d'un niveau quand « Trop dur » a été touché 3 fois ou plus dans la partie.
  // Les parties d'avant le 31/10/2026 ne gardent pas le nombre de « Trop dur » : elles ne comptent pas.
  var SERIE = 3, TROP_DUR_MAX = 3, NIVEAU_MAX = 20;

  function entier(n) { return typeof n === "number" && n % 1 === 0; }

  function joueurDe(entree, prenom) {
    var liste = entree && Array.isArray(entree.joueurs) ? entree.joueurs : [];
    for (var i = 0; i < liste.length; i++) if (liste[i] && liste[i].prenom === prenom) return liste[i];
    return null;
  }

  // Parties de suite, de la plus récente à la plus ancienne, où ce joueur, à ce niveau, a atteint le sommet sans
  // toucher « Trop dur ». Une partie jouée sans lui ne compte pas et ne casse pas sa série.
  function serie(historique, prenom, niveau) {
    var n = 0, liste = Array.isArray(historique) ? historique : [];
    for (var i = 0; i < liste.length; i++) {
      var j = joueurDe(liste[i], prenom);
      if (!j) continue;
      if (j.niveau === niveau && j.sommet === true && j.tropDur === 0) n++;
      else break;
    }
    return n;
  }

  // Propositions pour la partie qui vient de finir (historique[0], la plus récente) :
  // [{ id, prenom, niveau, vers, sens: "monter" | "descendre", tropDur, serie }].
  function propositions(historique) {
    var e = Array.isArray(historique) ? historique[0] : null;
    if (!e || !Array.isArray(e.joueurs)) return [];
    return e.joueurs.map(function (j) {
      if (!j || typeof j.prenom !== "string" || !entier(j.niveau) || !entier(j.tropDur)) return null;
      if (j.tropDur >= TROP_DUR_MAX && j.niveau > 1) {
        return { id: j.id, prenom: j.prenom, niveau: j.niveau, vers: j.niveau - 1, sens: "descendre", tropDur: j.tropDur, serie: 0 };
      }
      if (j.niveau < NIVEAU_MAX && j.sommet === true && j.tropDur === 0) {
        var s = serie(historique, j.prenom, j.niveau);
        if (s >= SERIE && s % SERIE === 0) return { id: j.id, prenom: j.prenom, niveau: j.niveau, vers: j.niveau + 1, sens: "monter", tropDur: 0, serie: s };
      }
      return null;
    }).filter(function (x) { return x; });
  }

  // Ce que dit le podium. seul : pas de prénom devant (il n'y a que lui).
  function question(pr, seul) {
    var qui = seul ? "" : pr.prenom + " : ";
    var pourquoi = pr.sens === "monter"
      ? pr.serie + " parties de suite au sommet, sans « Trop dur »."
      : "« Trop dur » touché " + pr.tropDur + " fois.";
    return qui + pourquoi + " Niveau " + pr.vers + " la prochaine fois ?";
  }

  function reponse(pr, oui, seul) {
    if (oui) return seul ? "C'est noté : niveau " + pr.vers + " la prochaine fois." : "C'est noté : " + pr.prenom + " passe au niveau " + pr.vers + ".";
    return seul ? "D'accord, tu restes au niveau " + pr.niveau + "." : "D'accord, " + pr.prenom + " reste au niveau " + pr.niveau + ".";
  }

  // Réglages enregistrés mis à jour quand la proposition est acceptée : le niveau du joueur (même place dans la
  // liste que dans la partie) et, seul, le niveau du parcours, qui est alors aussi son niveau d'exercice.
  // Rend les nouveaux réglages, ou null s'il n'y a rien à mettre à jour.
  function appliquer(reglages, pr) {
    if (!reglages || !Array.isArray(reglages.joueurs) || !entier(pr.id) || !reglages.joueurs[pr.id]) return null;
    var r = JSON.parse(JSON.stringify(reglages));
    r.joueurs[pr.id].niveau = pr.vers;
    if (r.joueurs.length === 1) r.niveau = pr.vers;
    return r;
  }

  var Progression = { propositions: propositions, serie: serie, question: question, reponse: reponse, appliquer: appliquer,
    SERIE: SERIE, TROP_DUR_MAX: TROP_DUR_MAX };
  if (typeof module !== "undefined" && module.exports) module.exports = Progression;
  else global.Progression = Progression;
})(typeof globalThis !== "undefined" ? globalThis : this);
