(function (global) {
  // Accueil : reprise d'une partie en cours, nouvelle partie, mes parties,
  // règles ; l'objectif de la semaine et la série, « Partager le jeu » ; en bas,
  // l'avertissement, les liens du cabinet, le réglage d'affichage et la signature.
  var R = (typeof require !== "undefined") ? require("./referentiel.js") : global.Referentiel;
  var F = (typeof require !== "undefined") ? require("./format.js") : global.Format;

  var LIENS = [
    { texte: "Prendre rendez-vous", href: "https://maddie.doctor/cabinet/kine/tignes/cabinet-kine-sport", icone: "maddie" },
    { texte: "Instagram du cabinet", href: "https://www.instagram.com/kinesport.tignes/", icone: "instagram" },
    { texte: "Suivi à distance avec Andrew", href: "https://mammoth-rubidium-b20.notion.site/Suivi-distance-avec-Andrew-3750d78836f781be8cfcff1995103c47", icone: "andrew" }
  ];

  // Petits logos des services, redessinés d'une seule couleur (celle du lien) d'après
  // les icônes officielles : Maddie (deux « d » reliés comme des lunettes), Instagram
  // (l'appareil photo arrondi), Andrew (le « A » fait d'une goutte et d'une barre).
  // Décoratifs : le texte du lien suffit aux lecteurs d'écran. Posés par UI.svg.
  function picto(contenu) {
    return '<svg class="picto-lien" width="22" height="22" viewBox="0 0 24 24" aria-hidden="true" focusable="false">' + contenu + '</svg>';
  }
  var ICONES = {
    maddie: picto('<g fill="none" stroke="currentColor" stroke-width="2.2"><circle cx="6.2" cy="15" r="4"/><circle cx="17.6" cy="15" r="4"/>' +
      '<path d="M10.2 3.6v15.6M21.6 3.6v15.6M10.2 15h3.4"/></g>' +
      '<circle cx="6.2" cy="15" r="1.5" fill="currentColor"/><circle cx="17.6" cy="15" r="1.5" fill="currentColor"/>'),
    instagram: picto('<g fill="none" stroke="currentColor" stroke-width="2"><rect x="3" y="3" width="18" height="18" rx="5"/>' +
      '<circle cx="12" cy="12" r="4.2"/></g><circle cx="17.3" cy="6.7" r="1.3" fill="currentColor"/>'),
    andrew: picto('<path d="M12.2 4.6L19.4 19.2" fill="none" stroke="currentColor" stroke-width="4.4" stroke-linecap="round"/>' +
      '<path d="M7 9.8Q10.7 14.1 10.7 16.5A3.7 3.7 0 1 1 3.3 16.5Q3.3 14.1 7 9.8Z" fill="currentColor"/>')
  };
  // L'appli peut circuler hors du cabinet (31/10/2026) : la phrase ne suppose plus qu'on a un kiné.
  var AVERTISSEMENT = "Blessure récente, douleur ou doute : demande l'avis d'un kiné ou d'un médecin avant de jouer.";
  var PARTAGE = picto('<g fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round">' +
    '<path d="M12 3v12M7.5 7.5L12 3l4.5 4.5"/><path d="M8 11H6.5A1.5 1.5 0 0 0 5 12.5v7A1.5 1.5 0 0 0 6.5 21h11a1.5 1.5 0 0 0 1.5-1.5v-7A1.5 1.5 0 0 0 17.5 11H16"/></g>');
  var APPARENCES = [{ cle: "auto", libelle: "Auto" }, { cle: "clair", libelle: "Clair" }, { cle: "sombre", libelle: "Sombre" }];
  var PREFIXE = "Partie en cours";

  // La crête sous le titre : la Grande Motte, son drapeau, et la petite maison. Dessin de la
  // maquette, posé par UI.svg.
  var CRETE = '<svg class="crete" viewBox="0 0 350 36" aria-hidden="true">' +
    '<polyline points="0,34 70,21 106,27 172,4 212,19 244,11 300,34 350,34"/>' +
    '<line x1="172" y1="4" x2="172" y2="-7"/><polyline points="172,-7 182,-3.8 172,-0.6"/>' +
    '<path class="crete-maison" d="M311,34 V25 L321,17 L331,25 V34"/></svg>';

  function propre(o, cle) { return Object.prototype.hasOwnProperty.call(o, cle); }

  // « Partie en cours : Léa, Tom · Ski alpin · tour 6 ». La sauvegarde vient de l'appareil et
  // peut être incomplète : on écrit ce qui est connu (prénoms, thème, tour) et jamais « undefined ».
  // Sans plateau décodé, le thème est lu dans l'identifiant du parcours (« ski_alpin-12-45 »).
  function texteReprise(sauvegarde, plateau) {
    var s = sauvegarde && typeof sauvegarde === "object" ? sauvegarde : {};
    var etat = s.etat && typeof s.etat === "object" ? s.etat : {};
    var noms = (Array.isArray(etat.joueurs) ? etat.joueurs : []).map(function (j) { return j && typeof j.prenom === "string" ? j.prenom : ""; })
      .filter(function (n) { return n; }).join(", ");
    var cle = plateau && typeof plateau.theme === "string" ? plateau.theme : typeof s.plateau === "string" ? s.plateau.split("-")[0] : "";
    var theme = propre(R.THEMES, cle) ? R.THEMES[cle].libelle : "";
    var ou = etat.phase === "echauffement" || etat.tour === 0 ? "échauffement" : etat.tour > 0 ? "tour " + etat.tour : "";
    var morceaux = [noms, theme, ou].filter(function (m) { return m; });
    return PREFIXE + (morceaux.length ? " : " + morceaux.join(" · ") : "");
  }

  // « Partie en cours » en étiquette, puis le détail sur la ligne dessous (maquette).
  function enTexteReprise(texte) {
    var UI = global.UI;
    var t = String(texte == null ? "" : texte), debut = PREFIXE + " : ";
    if (t === PREFIXE) return [UI.el("span", { classe: "etiquette", texte: PREFIXE })];
    if (t.indexOf(debut) !== 0) return [t];
    return [UI.el("span", { classe: "etiquette", texte: PREFIXE }), F.typo(t.slice(debut.length))];
  }

  // L'objectif de la semaine : une pastille par partie visée (pleine quand elle est jouée), la phrase, la série.
  function blocSemaine(s) {
    var UI = global.UI, M = global.Motivation;
    if (!s || !M) return null;
    var pastilles = [];
    for (var i = 0; i < s.objectif; i++) pastilles.push(UI.el("i", { classe: "pastille-semaine" + (i < s.faites ? " faite" : "") }));
    return UI.el("section", { classe: "semaine" + (s.atteint ? " semaine-atteinte" : ""), "aria-label": "Objectif de la semaine" }, [
      UI.el("span", { classe: "pastilles-semaine", "aria-hidden": "true" }, pastilles),
      UI.el("span", { classe: "semaine-textes" }, [
        UI.el("b", { classe: "semaine-texte", texte: F.typo(M.texteSemaine(s)) }),
        s.serie > 0 ? UI.el("span", { classe: "semaine-serie", texte: F.typo(M.texteSerie(s.serie)) }) : null
      ])
    ]);
  }

  // « Affichage : Auto · Clair · Sombre » : trois petits boutons à état enfoncé.
  function reglageAffichage(actuelle, surChoix) {
    var UI = global.UI;
    if (!surChoix) return null;
    return UI.el("div", { classe: "affichage", role: "group", "aria-label": "Affichage" }, [
      UI.el("span", { classe: "affichage-lib", texte: "Affichage" })
    ].concat(APPARENCES.map(function (a) {
      var actif = a.cle === actuelle;
      return UI.el("button", { type: "button", classe: "affichage-choix" + (actif ? " choisi" : ""), "aria-pressed": String(actif),
        "data-cle": "apparence:" + a.cle, texte: a.libelle, onclick: function () { surChoix(a.cle); } });
    })));
  }

  function afficher(racine, o) {
    var UI = global.UI, doc = global.document;
    UI.vider(racine);
    var reprise = o.reprise ? UI.el("section", { classe: "reprise" }, [
      UI.el("p", { classe: "reprise-texte" }, enTexteReprise(o.reprise.texte)),
      UI.el("div", { classe: "reprise-boutons" }, [
        UI.bouton("Reprendre", o.reprise.surReprendre, "bouton-principal"),
        UI.bouton("Abandonner", function () {
          UI.modal("Abandonner la partie ?", "Elle ne sera pas enregistrée dans Mes parties.", [
            { texte: "Annuler" }, { texte: "Abandonner", classe: "bouton-principal", action: o.reprise.surAbandonner }]);
        })
      ])
    ]) : null;
    racine.appendChild(UI.el("section", { classe: "ecran ecran-accueil" }, [
      UI.el("header", { classe: "accueil-tete" }, [
        UI.el("h1", { classe: "titre-jeu" }, ["L'Oie Alpine", doc.createElement("br"), "à la maison"]),
        UI.svg(CRETE),
        UI.el("p", { classe: "accroche", texte: F.typo("De 2 100 m à la Grande Motte, sans matériel. Un dé, un sentier, et chacun grimpe à son niveau.") })
      ]),
      reprise,
      UI.el("nav", { classe: "accueil-actions", "aria-label": "Menu" }, [
        UI.bouton("Nouvelle partie", o.surNouvelle, "bouton-principal bouton-large"),
        UI.bouton("Mes parties", o.surHistorique),
        UI.bouton("Règles du jeu", o.surRegles)
      ]),
      blocSemaine(o.semaine),
      o.surPartager ? UI.el("button", { type: "button", classe: "bouton bouton-discret bouton-partage", onclick: o.surPartager },
        [UI.svg(PARTAGE), UI.el("span", { texte: "Partager le jeu" })]) : null,
      UI.el("footer", { classe: "accueil-pied" }, [
        UI.el("p", { classe: "avertissement", texte: AVERTISSEMENT }),
        // Les deux premiers liens côte à côte, le dernier, plus long, sur sa ligne (maquette).
        UI.el("ul", { classe: "liens-cabinet" }, LIENS.map(function (l, i) {
          return UI.el("li", { classe: i === LIENS.length - 1 ? "lien-long" : "" }, [UI.el("a", { href: l.href, target: "_blank", rel: "noopener" }, [
            l.icone && ICONES[l.icone] ? UI.svg(ICONES[l.icone]) : null, UI.el("span", { texte: l.texte })])]);
        })),
        reglageAffichage(o.apparence || "auto", o.surApparence),
        // Le logo accompagne le nom écrit à côté : décoratif pour les lecteurs d'écran.
        UI.el("p", { classe: "signature" }, [UI.el("img", { src: "./assets/logo-cabinet.png", alt: "", width: "273", height: "280" }), "Kiné Sport Tignes"])
      ])
    ]));
  }

  var EcranAccueil = { afficher: afficher, texteReprise: texteReprise, LIENS: LIENS, ICONES: ICONES, AVERTISSEMENT: AVERTISSEMENT, APPARENCES: APPARENCES };
  if (typeof module !== "undefined" && module.exports) module.exports = EcranAccueil;
  else global.EcranAccueil = EcranAccueil;
})(typeof globalThis !== "undefined" ? globalThis : this);
