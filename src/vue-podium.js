(function (global) {
  // Podium (maquette du 10/10/2026, vue 12) : marches (ex aequo regroupés), chrono de la
  // partie, « Nouvelle partie » et un lien discret « Retour à l'accueil ». Repris de L'Oie Alpine.
  //
  // Depuis le 31/10/2026 : « Au sommet » seulement quand tout le monde y est. Une partie arrêtée
  // en route s'annonce comme telle ; seul, le titre est l'altitude atteinte. Seul, la marche
  // porte l'altitude, pas de rang (« 1er » sur un podium d'un seul joueur ne veut rien dire).
  function titres(p, F, PO, R) {
    var derniere = global.Regles.derniere(p), seul = p.joueurs.length === 1;
    var tousAuSommet = p.joueurs.every(function (j) { return j.position === derniere; });
    var tours = p.tour + (p.tour > 1 ? " tours" : " tour"), lieu = R.THEMES[p.plateau.theme].libelle + ", niveau " + p.plateau.niveau + ".";
    if (tousAuSommet) {
      return { surtitre: "Grande Motte · " + PO.altitude(p.plateau.altitudes[derniere]), titre: "Au sommet",
        sousTitre: "Partie terminée en " + tours + " · " + lieu };
    }
    return { surtitre: "Partie arrêtée", titre: seul ? PO.altitude(p.plateau.altitudes[p.joueurs[0].position]) : "Le classement",
      sousTitre: "Au tour " + p.tour + " · " + lieu, altitude: seul };
  }

  // Propositions de niveau (progression.js), au-dessus de « Nouvelle partie » : une question par joueur concerné,
  // « Oui » ou « Non merci », puis la réponse en une ligne. Rien quand il n'y a rien à proposer.
  function blocPropositions(env, UI, F) {
    var P = global.Progression, liste = env.propositions ? env.propositions() : [], seul = env.p.joueurs.length === 1;
    if (!P || !liste.length) return null;
    return UI.el("section", { classe: "propositions", "aria-label": "Niveau de la prochaine partie" }, liste.map(function (pr, k) {
      if (pr.reponse === true || pr.reponse === false) {
        return UI.el("p", { classe: "proposition proposition-faite", role: "status", texte: F.typo(P.reponse(pr, pr.reponse, seul)) });
      }
      return UI.el("div", { classe: "proposition" }, [
        UI.el("p", { classe: "proposition-texte", texte: F.typo(P.question(pr, seul)) }),
        UI.el("div", { classe: "proposition-boutons" }, [
          UI.bouton("Oui", function () { env.repondre(k, true); }, "bouton-proposition bouton-oui"),
          UI.bouton("Non merci", function () { env.repondre(k, false); }, "bouton-proposition")
        ])
      ]);
    }));
  }

  function ecran(env) {
    var Regles = global.Regles, PO = global.PartieOutils, E = global.Estimation, R = global.Referentiel, F = global.Format;
    var p = env.p, UI = env.UI, doc = env.doc, O = env.O;
    var groupes = PO.groupesPodium(Regles.classement(p)), seul = p.joueurs.length === 1;
    var meilleur = groupes.reduce(function (min, g) { return Math.min(min, g.rang); }, Infinity);
    var t = titres(p, F, PO, R), propositions = blocPropositions(env, UI, F);
    var marches = groupes.map(function (g) {
      var r = PO.rang(g.rang), taille = g.joueurs.length > 1 ? 60 : (g.rang === 1 ? 80 : 66);
      var bloc = seul
        ? [UI.el("span", { classe: "marche-rang marche-altitude", texte: PO.altitude(p.plateau.altitudes[g.joueurs[0].position]) })]
        : [UI.el("span", { classe: "marche-rang" }, [doc.createTextNode(r.nombre), UI.el("sup", { texte: r.suffixe })]),
          g.joueurs.length > 1 ? UI.el("span", { classe: "marche-note", texte: "ex aequo" }) : null];
      return UI.el("div", { classe: "marche marche-" + Math.min(g.rang, 4) }, [
        UI.el("div", { classe: "marche-grimpeurs" }, [g.rang === meilleur ? O.picto(O.ICO.drapeau, 34, "podium-drapeau") : null].concat(
          g.joueurs.map(function (j) {
            return UI.el("span", { classe: "grimpeur", style: O.styleJoueur(j) + ";--taille:" + taille + "px" }, [
              UI.el("i", { texte: global.RenduPlateau.initiale(j.prenom) }), UI.el("b", { texte: j.prenom })]);
          }))),
        UI.el("div", { classe: "marche-bloc" }, bloc)
      ]);
    });
    if (!p.chrono.fin) p.chrono.fin = Date.now();
    var chrono = E.chronoPartie(p.chrono, p.tour);
    // Avec une proposition de niveau, le pied grandit : les marches se font plus basses (style.css).
    return UI.el("section", { classe: "ecran ecran-podium" + (propositions ? " avec-propositions" : "") }, [
      O.montagne(true),
      UI.el("header", { classe: "podium-tete" }, [
        UI.el("p", { classe: "surtitre", texte: F.typo(t.surtitre) }),
        UI.el("h1", { classe: "titre-podium" + (t.altitude ? " titre-altitude" : ""), texte: F.typo(t.titre) }),
        O.depuisHTML('<svg class="crete" viewBox="0 0 350 36" aria-hidden="true"><polyline points="40,34 96,22 126,28 175,5 208,19 236,12 310,34"/></svg>'),
        UI.el("p", { classe: "sous-titre", texte: F.typo(t.sousTitre) }),
        chrono ? UI.el("p", { classe: "podium-chrono", texte: F.typo(chrono) }) : null
      ]),
      UI.el("main", { classe: "podium podium-" + marches.length }, marches),   // le nombre de marches règle la taille des grimpeurs (style.css)
      UI.el("footer", { classe: "pied pied-podium" }, [
        propositions,
        UI.bouton("Nouvelle partie", env.nouvelle, "bouton-principal bouton-large bouton-bloc"),
        UI.bouton("Retour à l'accueil", env.quitter, "bouton-discret lien-accueil bouton-bloc")
      ])
    ]);
  }

  // Ce que dit la zone d'annonce quand le podium s'affiche : « Partie terminée. 1er Léa, 2e Tom » ;
  // seul : « Partie terminée, au sommet. » ou « Partie arrêtée à 2 150 m. ».
  function annonce(env) {
    var p = env.p, derniere = global.Regles.derniere(p), PO = global.PartieOutils;
    var tousAuSommet = p.joueurs.every(function (j) { return j.position === derniere; });
    if (p.joueurs.length === 1) {
      return tousAuSommet ? "Partie terminée, au sommet." : "Partie arrêtée à " + PO.altitude(p.plateau.altitudes[p.joueurs[0].position]) + ".";
    }
    return (tousAuSommet ? "Partie terminée" : "Partie arrêtée") + ". " + PO.texteClassement(global.Regles.classement(p));
  }

  global.VuePodium = { ecran: ecran, annonce: annonce, titres: titres };
})(typeof globalThis !== "undefined" ? globalThis : this);
