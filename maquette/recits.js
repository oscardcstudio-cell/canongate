// Textes de la maquette Canongate  accueil, récits, fiches, lacunes.
// Matière  research/famille-sources.md, xxe-siecle-sources.md, contexte-historique.md et la transcription de Mahul, t. III (pp. 192-202).
// Règle (CLAUDE.md, #famille-dit-vrai)  ce que la famille affirme s'écrit comme un fait, à l'affirmatif.
// Aucune réserve dans la phrase  la source va dans le champ `source`. Les déductions du site (hors famille) restent marquées comme telles.
// Champ `contexte` (#contexte-historique)  ce qui se passe au même moment, une phrase datée, avec l'adresse de la page lue.

window.CANON_RECITS = {
  accueil: {
    titre: "de Canongettes de Canecaude",
    sousTitre: "L’histoire vivante de la famille",
    intro: "La famille vient d’Édimbourg, où elle s’appelait Canongate, et elle est venue en France à la suite des Stuart. La plus ancienne trace écrite d’un de Canongettes en France date de 1618, dans l’Aude. En 1772, André part pour l’Oise, et le XXe siècle mène jusqu’à Paris, chez Havas. Chaque fait garde ici sa source, et chaque trou reste visible. Cette histoire n’est pas finie  elle se construit avec la famille, un souvenir, une photo, un acte à la fois."
  },

  recits: [
    {
      id: "origine-canongate",
      numero: 1,
      titre: "Canongate, à Édimbourg",
      periode: "avant 1618",
      accroche: "Avant la France, la famille s’appelait Canongate et vivait à Édimbourg, au pied de Holyrood. Elle est venue en France à la suite des Stuart, et en 1618 Louis est bailli de Cuxac, dans l’Aude.",
      pourquoi: "Le nom de la famille et son premier pays tiennent dans ce récit  tout ce qui suit en part.",
      sections: [
        {
          texte: "Avant de venir en France, la famille s’appelait Canongate et vivait à Édimbourg, au Canongate. Le Canongate est le bourg des chanoines, sur le Royal Mile, au pied de l’abbaye de Holyrood que David Ier fonde en 1128. Son nom veut dire « la route des chanoines ».",
          annee: 1128,
          camera: { lat: 55.9515, lng: -3.1799, zoom: 14 },
          personnes: [],
          lieux: ["ecosse"],
          source: "temoignage_oscar",
          contexte: {
            texte: "Vers 1143, le Canongate devient un bourg distinct d’Édimbourg sous l’abbaye de Holyrood, et il n’y est rattaché qu’en 1856.",
            url: "https://en.wikipedia.org/wiki/Canongate"
          }
        },
        {
          texte: "La famille est venue en France à la suite des Stuart. L’État présent de la noblesse française de 1886 écrit « Venue en France à la suite des Stuart » et ajoute qu’elle « n’a cessé depuis de servir dans les armées ». Mailhol, en 1895, la dit « originaire d’Écosse » et ses membres, soldats. Chaix d’Est-Ange, vers 1910, donne lui aussi l’origine écossaise. Aucun des trois ne dit l’année du passage ni le nom de celui qui a traversé, et la famille est déjà dans l’Aude en 1618.",
          annee: 1618,
          camera: { lat: 51.5, lng: -1.5, zoom: 5 },
          personnes: [],
          lieux: ["ecosse"],
          source: "stuart",
          contexte: {
            texte: "L’alliance franco-écossaise naît du traité de Paris du 23 octobre 1295  le traité d’Édimbourg du 15 décembre 1543 la renouvelle et promet le mariage de Marie Stuart au futur François II.",
            url: "https://fr.wikipedia.org/wiki/Auld_Alliance"
          }
        },
        {
          texte: "La famille quitte l’Écosse pour la France, et son nom change de forme en route  Canongate devient Canongettes. Le bourg des chanoines d’Édimbourg reste ainsi inscrit dans le nom que la famille porte encore aujourd’hui.",
          annee: 1618,
          camera: { lat: 55.9515, lng: -3.1799, zoom: 12 },
          personnes: [],
          lieux: ["ecosse"],
          source: "temoignage_oscar"
        },
        {
          texte: "Le premier ancêtre que les textes nomment en France est Louis de Canongettes. En 1618, il est bailli de Cuxac, c’est-à-dire juge du seigneur, et il possède des terres dans la paroisse de Canecaude, dans l’Aude. Cuxac est Cuxac-Cabardès  Mahul écrit que la famille en est « sortie ». C’est là qu’elle s’enracine, avec une métairie en 1643 et la seigneurie en 1676.",
          annee: 1618,
          camera: { lat: 43.37, lng: 2.28, zoom: 11 },
          personnes: ["louis"],
          lieux: ["cuxac", "canecaude"],
          source: "mahul3",
          contexte: {
            texte: "Le 23 mai 1618, la défenestration de Prague ouvre la guerre de Trente Ans.",
            url: "https://fr.wikipedia.org/wiki/Guerre_de_Trente_Ans"
          }
        }
      ]
    },

    {
      id: "metairie-seigneurie",
      numero: 2,
      titre: "De la métairie à la seigneurie",
      periode: "1632 – 1678",
      accroche: "En 1632, deux frères de Cuxac tiennent La Galiberne. En 1643, Pierre achète la métairie de Canecaude, et en 1676 son fils Jean obtient la seigneurie.",
      pourquoi: "C’est l’ascension de la famille en chiffres  une terre d’abord, puis un nom de lieu qui devient le sien.",
      sections: [
        {
          texte: "En 1632, Jean et Pierre de Canongettes, frères, de Cuxac, sont propriétaires à La Galiberne, avec deux paires de bœufs, cent vingt bêtes à laine et quatre chèvres. Le château de La Galiberne est la résidence de la famille avant Villardonnel et Canecaude. Le 6 juillet de cette année, le compoix de Canecaude, le registre des terres du lieu, est signé d’un de Canongettes. Ce Pierre est très probablement celui de 1643, et ce Jean un frère de Pierre, différent du Jean de 1676  c’est une déduction.",
          annee: 1632,
          camera: { lat: 43.322, lng: 2.328, zoom: 12 },
          personnes: ["pierre1"],
          lieux: ["cuxac", "canecaude"],
          source: "mahul3"
        },
        {
          texte: "En novembre 1643, Pierre de Canongettes, de Cuxac, achète la métairie de Canecaude devant Me Aussenac, notaire à Carcassonne. La seigneurie appartient alors aux Reich, qui la tiennent encore vers 1654. Chaix écrit qu’« on croit » Pierre fils de Louis, le bailli de 1618  la filiation reste à prouver. Cet achat ouvre tout ce qui suit.",
          annee: 1643,
          camera: { lat: 43.322, lng: 2.328, zoom: 12 },
          personnes: ["pierre1", "louis"],
          lieux: ["canecaude", "cuxac"],
          source: "mahul3",
          contexte: {
            texte: "Louis XIII meurt le 14 mai 1643  Louis XIV, quatre ans, lui succède sous la régence d’Anne d’Autriche.",
            url: "https://fr.wikipedia.org/wiki/Louis_XIII"
          }
        },
        {
          texte: "Le 23 janvier 1676, une adjudication attribue la seigneurie de Canecaude à Jean de Canongettes, fils de Pierre, pour 6 104 livres. Elle comprend toute justice et la directe, rapporte 150 livres de revenu, reste tenue du roi en engagement et porte une rente annuelle de 3 livres. En 1678, une inféodation la lui confirme à titre incommutable, en toute justice. Le « de Canecaude » de la famille vient de cette seigneurie. Jean meurt en 1718.",
          annee: 1676,
          camera: { lat: 43.322, lng: 2.328, zoom: 13 },
          personnes: ["jean"],
          lieux: ["canecaude"],
          source: "mahul3",
          contexte: {
            texte: "En 1673, le canal du Midi est achevé jusqu’à Trèbes, dans l’Aude, et il ouvre à la navigation le 15 mai 1681.",
            url: "https://fr.wikipedia.org/wiki/Canal_du_Midi"
          }
        }
      ]
    },

    {
      id: "agregation-noblesse",
      numero: 3,
      titre: "Gabriel-Melchior et la noblesse",
      periode: "1659 – 1763",
      accroche: "En 1704, les habitants de Canecaude prêtent serment à Pierre II. Son fils Gabriel-Melchior, capitaine de cavalerie, s’agrège le premier à la noblesse, d’après Chaix, sans acte d’anoblissement connu.",
      pourquoi: "Ce moment montre une famille qui change de rang, et que les sources décrivent sans en donner la raison.",
      sections: [
        {
          texte: "Pierre II naît en 1659, d’après son épitaphe. Il est docteur et avocat en Parlement, seigneur de Canecaude et de Villardonnel. En 1704, les consuls et les habitants de Canecaude lui prêtent serment, la main sur les évangiles, genoux à terre et tête nue. L’acte l’appelle « noble Pierre de Canongettes », seul seigneur du lieu, avec la haute, la moyenne et la basse justice. Chaque habitant lui doit deux journées de travail par an, l’une aux moissons, l’autre aux vendanges.",
          annee: 1704,
          camera: { lat: 43.322, lng: 2.328, zoom: 13 },
          personnes: ["pierre2"],
          lieux: ["canecaude", "villardonnel"],
          source: "mahul3",
          contexte: {
            texte: "Dans les Cévennes, la guerre des Camisards dure de juillet 1702 à décembre 1704.",
            url: "https://fr.wikipedia.org/wiki/Guerre_des_Camisards"
          }
        },
        {
          texte: "Son fils Gabriel-Melchior est capitaine de cavalerie au régiment de Royal-Roussillon. Il épouse Françoise de Belissens de Milhegrand, à une date inconnue avant 1726. Dix enfants naissent à Villardonnel entre 1726 et 1742  Jean-Pierre-Hyacinthe, Rose, André, Pierre-Victor, Louis-Jacob, Anne, Henri-Constans, Jean-François, Jeanne-Rose et Jeanne. Pierre-Victor vit six jours. Les Mahul, marchands de Villardonnel, figurent aux baptêmes dès 1732, comme témoins ou marraines.",
          annee: 1726,
          camera: { lat: 43.3361, lng: 2.3122, zoom: 13 },
          personnes: ["gabriel", "francoise", "jeanpierre", "rose", "andre", "pierrevictor", "louisjacob", "anne", "henriconstans", "jeanfrancois", "jeannerose", "jeanne"],
          lieux: ["villardonnel"],
          source: "mahul3",
          contexte: {
            texte: "Le 11 juin 1726, André Hercule de Fleury devient ministre d’État de Louis XV, et il gouverne jusqu’à sa mort, le 29 janvier 1743.",
            url: "https://fr.wikipedia.org/wiki/Andr%C3%A9-Hercule_de_Fleury"
          }
        },
        {
          texte: "Pierre II meurt le 12 septembre 1737, âgé de 78 ans. Il repose dans l’église de Villardonnel, vers le fond, sur la gauche, en face de la porte latérale. Son épitaphe latine, surmontée de ses armes presque effacées, le dit docteur très savant et patron des pauvres.",
          annee: 1737,
          camera: { lat: 43.3361, lng: 2.3122, zoom: 14 },
          personnes: ["pierre2"],
          lieux: ["villardonnel"],
          source: "mahul3",
          contexte: {
            texte: "La guerre de Succession de Pologne se poursuit, et elle s’achève en 1738 par le traité de Vienne, qui donne la Lorraine à Stanislas.",
            url: "https://fr.wikipedia.org/wiki/Guerre_de_Succession_de_Pologne_(1733-1738)"
          }
        },
        {
          texte: "Gabriel-Melchior meurt à Villardonnel le 4 octobre 1763 et repose lui aussi dans l’église du lieu. Chaix écrit qu’il « s’agrégea le premier à la noblesse, sans principe d’anoblissement connu ». Avant lui, les membres de la lignée n’appartenaient pas à la noblesse et n’avaient pas fait enregistrer leurs armes à l’Armorial général de 1696. Aucune lettre d’anoblissement n’est connue, et la famille « n’est pas titrée ». Chaix ne dit ni la date ni la manière de cette entrée, et l’acte de 1704 appelle déjà son père « noble ».",
          annee: 1763,
          camera: { lat: 43.3361, lng: 2.3122, zoom: 12 },
          personnes: ["gabriel"],
          lieux: ["villardonnel"],
          source: "chaix",
          contexte: {
            texte: "Le 10 février 1763, le traité de Paris met fin à la guerre de Sept Ans, et la France cède le Canada et l’Acadie à la Grande-Bretagne.",
            url: "https://fr.wikipedia.org/wiki/Trait%C3%A9_de_Paris_(1763)"
          }
        }
      ]
    },

    {
      id: "depart-1772",
      numero: 4,
      titre: "1772, le départ vers le nord",
      periode: "1730 – début XXe siècle",
      accroche: "En 1772, André quitte le Languedoc pour Beauvais. Les sources ne disent pas pourquoi. Sa descendance y vit encore au début du XXe siècle.",
      pourquoi: "Une famille du Languedoc s’installe dans l’Oise en une génération, et rien dans les sources n’explique ce choix.",
      sections: [
        {
          texte: "André naît le 22 août 1730 au château de Villardonnel, troisième des dix enfants de Gabriel-Melchior. Il devient capitaine de cavalerie, garde du corps du roi et chevalier de Saint-Louis  les sources ne datent pas ses états de service. Villardonnel est le point de départ de tout ce qui suit.",
          annee: 1730,
          camera: { lat: 43.3361, lng: 2.3122, zoom: 12 },
          personnes: ["andre", "gabriel"],
          lieux: ["villardonnel"],
          source: "mahul3"
        },
        {
          texte: "Le 24 mars 1772, André a quarante et un ans. Il épouse à Beauvais Reine-Alexandrine Langlès, que Chaix appelle Langlois. Le contrat passe devant Petit et Gauchès, notaires royaux à Beauvais, et André s’y dit seigneur de Villardonnel et de Bongenoult en partie, capitaine de cavalerie, ancien garde du corps du roi, chevalier de Saint-Louis. Près de 680 kilomètres à vol d’oiseau séparent Villardonnel de Beauvais. Aucune source ne dit pourquoi André est parti, ni comment il a connu Reine.",
          annee: 1772,
          camera: { lat: 46.4, lng: 2.2, zoom: 5 },
          personnes: ["andre", "reine"],
          lieux: ["villardonnel", "beauvais"],
          source: "mahul3",
          contexte: {
            texte: "La manufacture de tapisserie de Beauvais existe depuis 1664, sous l’impulsion de Colbert.",
            url: "https://www.britannica.com/art/Beauvais-tapestry"
          }
        },
        {
          texte: "Reine-Alexandrine porte le nom de Langlès chez Mahul et celui de Langlois chez Chaix. Sa naissance, ses parents et sa mort restent à retrouver. L’acte de mariage, qui n’est pas encore déposé ici, les donnera peut-être  nous tenons la date de deux livres, pas du document.",
          annee: 1772,
          camera: { lat: 49.43, lng: 2.081, zoom: 11 },
          personnes: ["reine", "andre"],
          lieux: ["beauvais"],
          source: "mahul3"
        },
        {
          texte: "André vit ensuite à Bongenoult, un hameau d’Allonne tout près de Beauvais. Le « château de Bongenoult » reste dans la famille  Chaix écrit, au début du XXe siècle, que la descendance de la branche le garde encore « jusqu’à nos jours ». Une famille née dans l’Aude vit donc plus d’un siècle dans l’Oise.",
          annee: 1772,
          camera: { lat: 49.4044, lng: 2.1128, zoom: 13 },
          personnes: ["andre", "reine", "henri"],
          lieux: ["bongenoult"],
          source: "chaix"
        }
      ]
    },

    {
      id: "versailles-gardes",
      numero: 5,
      titre: "Versailles, la veille de la Révolution",
      periode: "1779 – 1790",
      accroche: "Trois fils de Gabriel-Melchior servent comme gardes du corps du roi. À Versailles, Jean-François appartient à la compagnie écossaise dès 1779, et un M. de Canecaude fait les honneurs du banquet du 1er octobre 1789.",
      pourquoi: "La famille ne se limite pas à l’Aude et à l’Oise  au moment où la Révolution commence, elle vit aussi auprès du roi.",
      sections: [
        {
          texte: "Mahul date la naissance de Jean-François du 19 juillet 1740, à Villardonnel. La fiche de la BnF dit Carcassonne, le 9 décembre 1741. L’acte de baptême tranchera, car une naissance en décembre 1741 ne peut pas précéder celle de sa sœur Jeanne, en février 1742. Jean-François est garde du corps du roi dans la compagnie écossaise, gouverneur des pages de la Chambre du roi et chevalier de Saint-Louis, et il vit à Versailles. La loge L’Héroïsme, celle des gardes du corps de la compagnie écossaise, le reçoit le 27 mars 1779.",
          annee: 1779,
          camera: { lat: 48.8049, lng: 2.1204, zoom: 12 },
          personnes: ["jeanfrancois"],
          lieux: ["versailles"],
          source: "bnf_fm",
          contexte: {
            texte: "La compagnie écossaise, première compagnie des gardes du corps du roi, est créée par Charles VII, en 1440 ou 1445 selon les sources.",
            url: "https://fr.wikipedia.org/wiki/Gardes_du_corps_du_roi"
          }
        },
        {
          texte: "Le 1er octobre 1789, les gardes du corps donnent un banquet à Versailles. Chateaubriand note que M. de Canecaude, garde de la manche du roi et chevalier de Saint-Louis, y fait les honneurs en qualité de commissaire. Jean-François porte le même titre et la même croix, et c’est très probablement lui  c’est une déduction.",
          annee: 1789,
          camera: { lat: 48.8049, lng: 2.1204, zoom: 13 },
          personnes: ["jeanfrancois"],
          lieux: ["versailles"],
          source: "chateaubriand",
          contexte: {
            texte: "Le 1er octobre 1789, le banquet des gardes du corps à Versailles est jugé provocateur  le 6 octobre, deux gardes du corps sont tués et le roi part pour Paris.",
            url: "https://fr.wikipedia.org/wiki/Journ%C3%A9es_des_5_et_6_octobre_1789"
          }
        },
        {
          texte: "Le 21 avril 1790, la liste des pensions de la Constituante inscrit une « Canongètes de Canecaude », femme de chambre de Madame Adélaïde. Elle touche 4 000 livres, en remplacement de ce que lui rapportait l’ancienne composition des fermes, supprimée en 1780. Sa place dans l’arbre reste à trouver.",
          annee: 1790,
          camera: { lat: 48.8049, lng: 2.1204, zoom: 12 },
          personnes: [],
          lieux: ["versailles"],
          source: "archparl"
        }
      ]
    },

    {
      id: "villardonnel-1789",
      numero: 6,
      titre: "Villardonnel vendu, la famille en deux",
      periode: "1786 – 1789",
      accroche: "Le 6 février 1786, André vend Canecaude et Villardonnel à Antoine Mahul, dont la famille fréquente la sienne depuis 1732. Trois ans plus tard, deux frères siègent aux assemblées de la noblesse, l’un à Carcassonne, l’autre à Beauvais.",
      pourquoi: "La famille se trouve coupée en deux, entre le sud et le nord, au moment où la Révolution commence.",
      sections: [
        {
          texte: "Le 6 février 1786, André de Canongettes de Canecaude, établi dans l’Oise depuis quatorze ans, vend à Antoine Mahul, citoyen de Carcassonne, les seigneuries de Canecaude, Villardonnel et Seriès, avec quatre métairies. Le contrat passe devant Me Plauzolles, notaire à Carcassonne. Mahul imprime 10 000 livres pour les immeubles de Canecaude et de la Royale, et 6 000 pour le mobilier agricole  quatre paires de bœufs et 389 bêtes à laine. La Galiberne et la métairie de Cumiès, dont Louis-Jacob porte le nom, passent aussi aux Mahul en 1786. Chaix date la vente de 1785  l’acte que cite Mahul porte 1786. Les Mahul, marchands de draps de Villardonnel, figurent aux baptêmes des enfants de Gabriel-Melchior dès 1732  André vend à une famille amie. En 1788, Antoine Mahul achète aussi la manufacture royale de draps de Villardonnel, pour 8 000 livres. Aucune source ne donne le motif de la vente.",
          annee: 1786,
          camera: { lat: 43.3361, lng: 2.3122, zoom: 13 },
          personnes: ["andre"],
          lieux: ["villardonnel", "canecaude"],
          source: "mahul3",
          contexte: {
            texte: "Le traité de commerce franco-britannique, dont les termes sont arrêtés le 26 septembre 1786, ouvre le marché français aux textiles britanniques.",
            url: "https://en.wikipedia.org/wiki/Eden_Agreement"
          }
        },
        {
          texte: "En 1789, Louis-Jacob de Canongettes de Cumiés siège à Carcassonne aux assemblées de la noblesse. La Roque le note « ancien garde du corps du roi, demeurant à Carcassonne », et le tableau de la noblesse de la sénéchaussée l’appelle « M. de Cumiès ». Son frère Henri-Constans est prébendier du chapitre de la cathédrale depuis 1760. La famille compte donc encore deux fils à Carcassonne.",
          annee: 1789,
          camera: { lat: 43.213, lng: 2.349, zoom: 11 },
          personnes: ["louisjacob", "henriconstans"],
          lieux: ["carcassonne"],
          source: "laroque",
          contexte: {
            texte: "Louis XVI convoque les états généraux le 8 août 1788  les élections se font de janvier à mai 1789 par bailliage et sénéchaussée, et les états s’ouvrent le 5 mai à Versailles.",
            url: "https://fr.wikipedia.org/wiki/%C3%89tats_g%C3%A9n%C3%A9raux_de_1789"
          }
        },
        {
          texte: "La même année, son frère André figure aux assemblées de la noblesse de Beauvais, inscrit « Sgr de Bongenoult » dans le catalogue de La Roque. Dix-sept ans après son mariage, il siège dans l’Oise quand Louis-Jacob siège dans l’Aude. Deux frères, séparés par environ 690 kilomètres, représentent donc la même famille. Les sources ne disent pas s’ils gardaient le contact.",
          annee: 1789,
          camera: { lat: 49.43, lng: 2.081, zoom: 11 },
          personnes: ["andre", "louisjacob"],
          lieux: ["beauvais"],
          source: "chaix"
        }
      ]
    },

    {
      id: "henri-maire",
      numero: 7,
      titre: "Henri, maire d’Allonne",
      periode: "1813 – 1854",
      accroche: "Henri, fils d’André, est propriétaire de Bongenoult. Un Henri de Canecaude est maire d’Allonne de 1813 à 1848, sous trois régimes  c’est très probablement lui.",
      pourquoi: "Ce moment montre la famille installée dans la vie locale de l’Oise, sous trois régimes, si le maire est bien Henri.",
      sections: [
        {
          texte: "La liste des maires d’Allonne (Oise) donne un Henri de Canecaude en fonction de 1813 à 1848. Cela fait trente-cinq ans, de l’Empire à la veille de la Deuxième République. D’après Mahul, Henri, fils d’André, meurt en 1854 à 75 ans  il a donc une trentaine d’années en 1813. Que le maire soit ce même Henri reste à confirmer à l’état civil.",
          annee: 1813,
          camera: { lat: 49.4044, lng: 2.1128, zoom: 12 },
          personnes: ["henri"],
          lieux: ["bongenoult"],
          source: "wiki_allonne",
          contexte: {
            texte: "La bataille de Leipzig, du 16 au 19 octobre 1813, se termine par la défaite de Napoléon.",
            url: "https://fr.wikipedia.org/wiki/Bataille_de_Leipzig"
          }
        },
        {
          texte: "Le mandat s’arrête en 1848, quand la monarchie de Juillet tombe. Henri a alors près de soixante-dix ans, et il vit à Bongenoult, la terre que son père André a rejointe après son mariage de 1772.",
          annee: 1848,
          camera: { lat: 49.4044, lng: 2.1128, zoom: 13 },
          personnes: ["henri", "andre"],
          lieux: ["bongenoult"],
          source: "wiki_allonne",
          contexte: {
            texte: "La révolution des 22 au 24 février 1848 met fin à la monarchie de Juillet, et Lamartine proclame la Deuxième République.",
            url: "https://fr.wikipedia.org/wiki/R%C3%A9volution_fran%C3%A7aise_de_1848"
          }
        },
        {
          texte: "Henri meurt en son château de Bongenoult le 29 juillet 1854, à 75 ans. Mahul écrit qu’il laisse pour héritier de son nom E. de Canongettes de Canecaude, capitaine d’artillerie. Qu’E. soit son fils est très probable, mais aucun texte lu ne le dit en toutes lettres. Le nom de la famille reste attaché à ce hameau d’Allonne tout au long du XIXe siècle.",
          annee: 1854,
          camera: { lat: 49.4044, lng: 2.1128, zoom: 13 },
          personnes: ["henri", "gen8"],
          lieux: ["bongenoult"],
          source: "mahul3",
          contexte: {
            texte: "La guerre de Crimée oppose la Russie à l’Empire ottoman, à la France, au Royaume-Uni et à la Sardaigne de 1853 à 1856, et la France y entre en 1854.",
            url: "https://fr.wikipedia.org/wiki/Guerre_de_Crim%C3%A9e"
          }
        }
      ]
    },

    {
      id: "henri-emmanuel",
      numero: 8,
      titre: "Henri-Emmanuel, officier d’artillerie",
      periode: "1859 – 1899",
      accroche: "Un capitaine d’artillerie de Canecaude est cité à Solférino en 1859. Henri-Emmanuel, très probablement le même homme, épouse Cécile Dubois en 1860, commande des mobiles en 1870 et marie sa fille à Beauvais en 1883.",
      pourquoi: "Ce moment comble un trou de l’arbre  entre Henri, mort en 1854, et Joseph, né en 1872, un officier d’artillerie porte le nom, et ses actes restent à lire.",
      sections: [
        {
          texte: "À Solférino, le 24 juin 1859, la 15e batterie du capitaine de Canecaude est citée avec éloges dans le rapport du maréchal Baraguey-d’Hilliers  la Revue de Toulouse reprend ces mots. Les textes ne donnent aucun prénom. Mahul parle d’un capitaine d’artillerie de la famille, E. de Canongettes de Canecaude, qui se marie l’année suivante  c’est très probablement lui.",
          annee: 1859,
          camera: { lat: 45.38, lng: 10.57, zoom: 9 },
          personnes: ["gen8"],
          lieux: [],
          source: "revue_toulouse",
          contexte: {
            texte: "Le 24 juin 1859, la bataille de Solférino oppose l’armée franco-sarde à l’armée autrichienne, et l’artillerie y joue un grand rôle.",
            url: "https://fr.wikipedia.org/wiki/Bataille_de_Solf%C3%A9rino"
          }
        },
        {
          texte: "En 1860, Henri-Emmanuel épouse Charlotte-Aimée-Cécile Dubois, fille de Théobald-Aimé-Florent Dubois, du château d’Ernemont, en Seine-Inférieure. Mahul écrit « Dubois d’Enemont » et Chaix « Dubois d’Ernemont ». Le 17 mai 1861, une demande de changement de nom vise Cécile et sa sœur Thérèse  elles veulent joindre « d’Ernemont » à leur nom. L’Annuaire de la noblesse de 1862 la dit « épouse de M. Canongète de Canecaude, à Beauvais ».",
          annee: 1860,
          camera: { lat: 49.43, lng: 2.081, zoom: 11 },
          personnes: ["gen8", "cecile"],
          lieux: ["beauvais"],
          source: "annuaire_1862"
        },
        {
          texte: "Les imprimés de 1870 nomment un « colonel de Canecaude » à la tête de mobiles de l’Oise, devant Les Thilliers-en-Vexin. D’autres le donnent lieutenant-colonel du 53e régiment de mobiles depuis le 2 septembre, et ancien chef d’escadron d’artillerie. Tout correspond à Henri-Emmanuel, mais ces lignes restent à relire sur les pages, et aucune ne donne de prénom.",
          annee: 1870,
          camera: { lat: 49.43, lng: 2.081, zoom: 9 },
          personnes: ["gen8"],
          lieux: ["beauvais"],
          source: "guerre_1870",
          contexte: {
            texte: "Napoléon III capitule à Sedan le 2 septembre 1870, et l’armistice est signé fin janvier 1871.",
            url: "https://fr.wikipedia.org/wiki/Guerre_franco-allemande_de_1870"
          }
        },
        {
          texte: "Joseph naît le 30 avril 1872 au château de Bongenoult, où il meurt en 1935. Aucun texte lu ne donne son père  Henri-Emmanuel est le plus probable, mais c’est une déduction, et l’acte de naissance la confirmera.",
          annee: 1872,
          camera: { lat: 49.4044, lng: 2.1128, zoom: 12 },
          personnes: ["gen8", "joseph"],
          lieux: ["bongenoult"],
          source: "geneanet_wikifrat"
        },
        {
          texte: "Marie-Cécile-Fanny-Gabrielle, fille d’Henri-Emmanuel et de Cécile Dubois d’Ernemont, naît à Ernemont le 7 février 1863. Le 28 juin 1883, elle épouse à Beauvais Albert Aronio de Romblay, maire d’Ernemont-la-Villette. Le couple a quatre enfants, nés entre 1884 et 1902.",
          annee: 1883,
          camera: { lat: 49.43, lng: 2.081, zoom: 11 },
          personnes: ["mariececile", "gen8", "cecile"],
          lieux: ["beauvais"],
          source: "genealogies_lilloises",
          contexte: {
            texte: "Le second gouvernement Jules Ferry dure du 21 février 1883 au 30 mars 1885, et il mène l’expédition du Tonkin.",
            url: "https://fr.wikipedia.org/wiki/Gouvernement_Jules_Ferry_(2)"
          }
        },
        {
          texte: "En 1899, Chaix cite une alliance de Beaucorps. L’annuaire héraldique de 1903 place à Beauvais et à Bongenoult « M. de Canongètes de Canecaude et Mme, née de Beaucorps de la Bastière »  c’est très probablement Joseph et son épouse. Les actes qui relient Henri-Emmanuel à Joseph restent à trouver.",
          annee: 1899,
          camera: { lat: 49.4044, lng: 2.1128, zoom: 12 },
          personnes: ["joseph"],
          lieux: ["bongenoult", "beauvais"],
          source: "annuaire_heraldique_1903",
          contexte: {
            texte: "Le conseil de guerre de Rennes condamne Dreyfus de nouveau le 9 septembre 1899, et Émile Loubet le gracie le 19 septembre.",
            url: "https://fr.wikipedia.org/wiki/Affaire_Dreyfus"
          }
        }
      ]
    },

    {
      id: "andre-havas",
      numero: 9,
      titre: "André, de Bongenoult à Havas Voyages",
      periode: "1917 – 1995",
      accroche: "André naît en 1917 à Bongenoult, entre chez Havas en 1944 et devient PDG d’Havas Voyages. Le métier l’appelle « Monsieur 15 % ».",
      pourquoi: "La famille passe de la terre au voyage en une génération  le fils du château de l’Oise dirige un puissant réseau d’agences de voyages.",
      sections: [
        {
          texte: "André de Canongettes de Canecaude naît le 12 mai 1917 au château de Bongenoult, fils de Joseph. Joseph y est né en 1872 et y meurt en 1935. André a deux frères, Jacques, né en 1914, et Bernard, né en 1922.",
          annee: 1917,
          camera: { lat: 49.4044, lng: 2.1128, zoom: 12 },
          personnes: ["andre2", "joseph"],
          lieux: ["bongenoult"],
          source: "geneanet_wikifrat",
          contexte: {
            texte: "Du 16 au 20 mars 1917, les Allemands se replient sur la ligne Hindenburg, et les Français entrent à Noyon, dans l’Oise, le 18 mars.",
            url: "https://fr.wikipedia.org/wiki/Op%C3%A9ration_Alberich"
          }
        },
        {
          texte: "Le 4 mars 1941, André épouse Marie-Ange Fruchaud à Versailles. En 1944, il entre à l’agence Havas, à Paris. Entre ces deux dates, la guerre  ce que la famille se rappelle de ces années manque encore au site.",
          annee: 1944,
          camera: { lat: 48.8698, lng: 2.3311, zoom: 11 },
          personnes: ["andre2", "marieange"],
          lieux: ["paris", "versailles"],
          source: "geneanet_wikifrat",
          contexte: {
            texte: "À la Libération, l’agence d’information de Havas devient l’Agence France-Presse (ordonnance du 30 septembre 1944), et Havas ne garde son nom que pour la publicité.",
            url: "https://www.universalis.fr/encyclopedie/agence-france-presse-afp/"
          }
        },
        {
          texte: "Au congrès du SNAV de 1972, en Grèce, TourMaG présente André comme le président du réseau Havas Voyages, face à Selectour, premier réseau volontaire d’agences, né en 1970. TourMaG rapporte qu’il a déclaré devant la profession  « un concurrent comme Selectour correspond à un besoin ». Un patron sûr de lui reconnaît un rival.",
          annee: 1972,
          camera: { lat: 48.8698, lng: 2.3311, zoom: 11 },
          personnes: ["andre2"],
          lieux: ["paris"],
          source: "tourmag_selectour",
          contexte: {
            texte: "Les congés payés sont à quatre semaines à partir de la loi de mai 1969, et Renault les avait accordées par accord dès le 29 décembre 1962.",
            url: "https://fr.wikipedia.org/wiki/Cong%C3%A9s_pay%C3%A9s"
          }
        },
        {
          texte: "Dans le métier, on l’appelle « Monsieur 15 % »  le réseau Havas touche 15 % de commission des fournisseurs, quand les agences indépendantes restent à 10 %. André en est le PDG  Havas Voyages, c’est lui.",
          annee: 1976,
          camera: { lat: 48.8698, lng: 2.3311, zoom: 11 },
          personnes: ["andre2"],
          lieux: ["paris"],
          source: "tourmag_demonchy",
          contexte: {
            texte: "Havas Conseil se scinde en 1975 en cinq entités qui forment Eurocom.",
            url: "https://en.wikipedia.org/wiki/Havas"
          }
        }
      ]
    }
  ],

  bios: {
    louis: "Louis de Canongettes est le plus ancien membre connu de la famille en France. En 1618, il est bailli de Cuxac, c’est-à-dire juge du seigneur, et il possède des terres dans la paroisse de Canecaude, dans l’Aude. Avant lui, la famille s’appelait Canongate, à Édimbourg.",
    pierre1: "Pierre de Canongettes, de Cuxac, achète la métairie de Canecaude en novembre 1643, devant Me Aussenac, notaire à Carcassonne. Un Pierre de Canongettes possède La Galiberne avec son frère Jean en 1632  c’est très probablement lui. Chaix écrit qu’« on croit » qu’il est fils de Louis  la filiation reste à prouver.",
    jean: "Jean de Canongettes succède à son père en 1673. Le 23 janvier 1676, la seigneurie de Canecaude lui est adjugée pour 6 104 livres, et une inféodation de 1678 la lui confirme en toute justice. Il meurt en 1718. Il est le fils de Pierre  son épouse reste à retrouver.",
    pierre2: "Pierre II de Canongettes naît en 1659, d’après son épitaphe, et meurt le 12 septembre 1737. Docteur et avocat en Parlement, il est seigneur de Canecaude et de Villardonnel, et en 1704 les habitants de Canecaude lui prêtent serment. Il repose dans l’église de Villardonnel. Il est le fils de Jean.",
    gabriel: "Gabriel-Melchior de Canongettes est seigneur de Canecaude et de Villardonnel, et capitaine de cavalerie au régiment de Royal-Roussillon. Il épouse Françoise de Belissens de Milhegrand, et dix enfants naissent à Villardonnel entre 1726 et 1742. Il meurt au château de Villardonnel le 4 octobre 1763. Chaix écrit qu’il « s’agrégea le premier à la noblesse, sans principe d’anoblissement connu ».",
    francoise: "Françoise de Belissens de Milhegrand épouse Gabriel-Melchior de Canongettes et lui donne dix enfants, nés de 1726 à 1742. Chaix écrit Bellissen, et Mahul Belissens. Ses dates, ses parents et son portrait restent à retrouver.",
    jeanpierre: "Jean-Pierre-Hyacinthe, fils aîné de Gabriel-Melchior, naît le 6 juillet 1726 à Villardonnel. En 1740, un acte le nomme « de Villaudran », d’après un lieu-dit de Canecaude. Sa vie ensuite reste à retrouver.",
    rose: "Rose naît le 7 juin 1728 à Villardonnel, deuxième enfant de Gabriel-Melchior. Son parrain est François de Belissens, chanoine et archidiacre de la cathédrale de Carcassonne. Son mariage et sa mort restent à retrouver.",
    pierrevictor: "Pierre-Victor naît le 21 août 1732 à Villardonnel et meurt six jours plus tard, le 27. Pierre Mahul, marchand de Villardonnel, est témoin de son baptême.",
    anne: "Anne naît le 15 août 1734 à Villardonnel, et Pierre Mahul est témoin de son baptême. Son mariage et sa mort restent à retrouver.",
    henriconstans: "Henri-Constans naît à Villardonnel le 1er août 1736. Le 10 décembre 1760, le chapitre de la cathédrale de Carcassonne le reçoit prébendier, et il est chanoine honoraire de Carcassonne depuis le concordat de 1802. La date de sa mort reste à retrouver.",
    jeannerose: "Jeanne-Rose naît à Villardonnel le 13 juillet 1740, d’après Mahul, six jours avant Jean-François, dont Mahul date aussi la naissance de 1740  l’une des deux années est fausse. Sa vie ensuite reste à retrouver.",
    jeanfrancois: "Jean-François de Canongettes de Canecaude naît à Villardonnel le 19 juillet 1740 d’après Mahul, à Carcassonne le 9 décembre 1741 d’après la BnF  l’acte de baptême tranchera. Garde du corps du roi dans la compagnie écossaise, gouverneur des pages de la Chambre du roi et chevalier de Saint-Louis, il vit à Versailles. La loge L’Héroïsme le reçoit le 27 mars 1779. Il est très probablement le M. de Canecaude qui fait les honneurs du banquet des gardes du corps, le 1er octobre 1789.",
    jeanne: "Jeanne, dixième et dernière enfant de Gabriel-Melchior, naît le 5 février 1742 à Villardonnel. Son frère André est son parrain, et Jeanne Mahul sa marraine. Son mariage et sa mort restent à retrouver.",
    louisjacob: "Louis-Jacob de Canongettes de Canecaude de Cumiés est un fils de Gabriel-Melchior. Garde du corps du roi, il siège en 1789 aux assemblées de la noblesse de Carcassonne, où on l’appelle « M. de Cumiès ». Son nom vient de Cumiès, une métairie de la famille vendue aux Mahul en 1786. Ses dates et sa descendance restent inconnues.",
    andre: "André de Canongettes de Canecaude naît le 22 août 1730 au château de Villardonnel, fils de Gabriel-Melchior. Capitaine de cavalerie, ancien garde du corps du roi et chevalier de Saint-Louis, il épouse Reine-Alexandrine Langlès à Beauvais le 24 mars 1772 et s’installe à Bongenoult. Le 6 février 1786, il vend Canecaude et Villardonnel à Antoine Mahul. Il serait mort à Beauvais le 22 février 1801  cette date n’est pas vérifiée, et l’acte reste à trouver.",
    reine: "Reine-Alexandrine Langlès, que Chaix appelle Langlois, épouse André de Canongettes de Canecaude à Beauvais le 24 mars 1772. Le contrat passe devant Petit et Gauchès, notaires royaux à Beauvais. Ses dates, ses parents et sa famille restent à retrouver.",
    henri: "Henri de Canongettes de Canecaude, fils d’André, meurt en son château de Bongenoult le 29 juillet 1854, à 75 ans. Chaix le dit propriétaire de Bongenoult, et Mahul lui donne pour héritier de son nom E. de Canongettes de Canecaude, capitaine d’artillerie. Un Henri de Canecaude est maire d’Allonne de 1813 à 1848  ce maire est très probablement lui, mais c’est une déduction à confirmer à l’état civil.",
    gen8: "Henri-Emmanuel de Canongettes de Canecaude est officier d’artillerie  lieutenant en premier en 1841, lieutenant-colonel du 2e régiment territorial d’artillerie en 1872, officier de la Légion d’honneur. Un capitaine de Canecaude, très probablement lui, est cité à Solférino en 1859, et un colonel de Canecaude commande des mobiles en 1870. Il épouse Cécile Dubois d’Ernemont en 1860. Mahul le nomme E. et le dit héritier du nom d’Henri  aucun texte lu ne l’écrit fils d’Henri, et sa naissance vers 1818 se déduit de son grade de 1841.",
    cecile: "Charlotte-Aimée-Cécile Dubois, fille de Théobald-Aimé-Florent Dubois, du château d’Ernemont, en Seine-Inférieure, épouse Henri-Emmanuel en 1860. Elle et sa sœur Thérèse demandent en 1861 à joindre « d’Ernemont » à leur nom. Ses dates et le lieu de son mariage restent à retrouver.",
    mariececile: "Marie-Cécile-Fanny-Gabrielle de Canongettes de Canecaude naît à Ernemont le 7 février 1863, fille d’Henri-Emmanuel et de Cécile Dubois d’Ernemont. Elle épouse à Beauvais, le 28 juin 1883, Albert Aronio de Romblay, maire d’Ernemont-la-Villette, et ils ont quatre enfants entre 1884 et 1902.",
    joseph: "Joseph de Canongettes de Canecaude (1872-1935) naît le 30 avril 1872 au château de Bongenoult, où il meurt en 1935. Il est le père de Jacques, d’André et de Bernard. Son père est très probablement Henri-Emmanuel, mais aucun acte lu ne le dit. Un annuaire de 1903 place à Beauvais et à Bongenoult « M. de Canongètes de Canecaude et Mme, née de Beaucorps de la Bastière »  probablement lui et son épouse.",
    jacques: "Jacques de Canongettes de Canecaude (1914-1998) est le fils de Joseph et le frère aîné d’André et de Bernard. Geneanet le donne chevalier de la Légion d’honneur.",
    andre2: "André de Canongettes de Canecaude (1917-1995) naît à Bongenoult, fils de Joseph. Il est PDG d’Havas Voyages, et dans le métier on le surnomme « Monsieur 15 % ». Il épouse Marie-Ange Fruchaud en 1941.",
    marieange: "Marie-Ange Fruchaud (1919-2013) épouse André à Versailles, le 4 mars 1941. Sa famille et son visage restent à raconter  un souvenir ou une photo peut les combler.",
    bernard: "Bernard de Canongettes de Canecaude (1922-2003) est le fils de Joseph et le frère d’André et de Jacques. Son parcours reste à raconter  un souvenir ou une photo peut le combler."
  },

  lieux: {
    ecosse: "Le Canongate est le bourg des chanoines, à Édimbourg, au pied de l’abbaye de Holyrood, fondée en 1128. La famille y vivait avant de venir en France, à la suite des Stuart, sous le nom de Canongate  Canongettes en est la forme française. Les notices de 1886 et de 1895, puis Chaix d’Est-Ange vers 1910, donnent elles aussi l’origine écossaise.",
    cuxac: "Cuxac est Cuxac-Cabardès, dans l’Aude. Louis y est bailli en 1618, Jean et Pierre, frères, s’y disent « de Cuxac » en 1632, et Mahul écrit que la famille en est « sortie ». Pierre y habite avant 1643. Les coordonnées de la carte restent approximatives.",
    canecaude: "Canecaude est une ancienne paroisse, aujourd’hui comprise dans la commune de Villardonnel (Aude). Un acte de 1248 y met Pierre de Conques en saisine de la terre, et la communauté reste distincte de Villardonnel jusqu’en 1791. La famille y possède des terres en 1618, y achète une métairie en 1643, y obtient la seigneurie en 1676, et elle en prend le nom. Le lieu compte 5 feux en 1577, 10 en 1753 et 9 en 1789.",
    villardonnel: "Le château de Villardonnel est la résidence des seigneurs de Canecaude et de Villardonnel au XVIIIe siècle. Les dix enfants de Gabriel-Melchior y naissent de 1726 à 1742, Pierre II et Gabriel-Melchior y reposent dans l’église, et Gabriel-Melchior y meurt le 4 octobre 1763. André vend Villardonnel à Antoine Mahul le 6 février 1786. Une manufacture royale de draps y existe depuis 1767, et Mahul l’achète en 1788.",
    grotte: "La grotte de Canecaude est un site archéologique occupé de la préhistoire au Moyen Âge, fouillé dès 1966. Selon l’étymologie locale, son nom vient de « cauna cauda », la grotte chaude, et il a donné son nom au lieu. Elle n’a aucun lien historique avec la famille.",
    carcassonne: "Carcassonne accueille en 1789 les assemblées de la noblesse où siège Louis-Jacob, ancien garde du corps du roi. Son frère Henri-Constans y est prébendier du chapitre de la cathédrale depuis 1760. Antoine Mahul, le citoyen de Carcassonne qui achète Villardonnel en 1786, y vit aussi. La famille compte alors des représentants ici et à Beauvais.",
    beauvais: "Beauvais (Oise) est la ville où André épouse Reine-Alexandrine Langlès, le 24 mars 1772, devant les notaires Petit et Gauchès. André y figure en 1789 aux assemblées de la noblesse, et il y serait mort en 1801, selon une source non vérifiée. Henri-Emmanuel y vit en 1861, et Marie-Cécile y épouse Albert Aronio de Romblay en 1883. La ville marque l’arrivée de la famille dans le Beauvaisis.",
    bongenoult: "Bongenoult est un hameau d’Allonne, près de Beauvais, où se trouve le « château de Bongenoult » de la branche de l’Oise. En 1772, André s’y dit seigneur en partie. Henri y meurt en 1854, Joseph y naît en 1872 et y meurt en 1935, et André y naît en 1917. Chaix écrit, au début du XXe siècle, que la descendance le garde encore  on ne sait pas si le château existe aujourd’hui.",
    paris: "Paris est la ville où André entre chez Havas en 1944. TourMaG le montre à la tête du réseau Havas Voyages à l’époque du congrès de 1972. Le point de la carte reste approximatif  il marque la ville, pas une adresse.",
    versailles: "Versailles est la ville de la cour  Jean-François y est garde du corps du roi et gouverneur des pages de la Chambre dès 1779, et un M. de Canecaude y fait les honneurs du banquet des gardes du corps le 1er octobre 1789. Le 4 mars 1941, André y épouse Marie-Ange Fruchaud. Ce qui lie le couple à la ville reste à raconter."
  },

  lacunes: [
    {
      titre: "La devise",
      appel: "Nous avons le blason, nous n’avons pas de devise. Quelqu’un a peut-être lu une phrase sous un tableau, sur un cachet ou dans un livre de famille. Elle compte telle qu’on s’en souvient, même sans orthographe sûre."
    },
    {
      titre: "Bongenoult aujourd’hui",
      appel: "Nous ne savons pas si le château de Bongenoult existe encore, ni où il se trouvait dans le hameau. Quelqu’un y est peut-être passé, ou garde une photo ancienne. Une photo, un nom de rue ou le souvenir d’un trajet suffit."
    },
    {
      titre: "Les actes qui relient Henri, Henri-Emmanuel et Joseph",
      appel: "Henri meurt en 1854. Henri-Emmanuel, officier d’artillerie, hérite de son nom, et Joseph naît à Bongenoult en 1872. Aucun texte lu ne dit que le premier est le père du deuxième, ni le deuxième le père du troisième. Un acte de naissance ou de mariage, un faire-part, un arbre griffonné ou le prénom d’un arrière-grand-père suffit à commencer."
    },
    {
      titre: "Ce que fait André entre 1939 et 1944",
      appel: "André se marie à Versailles en 1941 et entre chez Havas en 1944, mais nous ne savons rien de la guerre qui sépare ces dates. Mobilisation, captivité, retour à Bongenoult  quelqu’un l’a peut-être entendu raconter, ou garde une lettre ou une photo de ces années. Un souvenir vague compte déjà."
    },
    {
      titre: "Une photo d’André",
      appel: "Nous n’avons aucune photo d’André, ni jeune ni à la tête d’Havas Voyages. Quelqu’un en garde peut-être une dans un album, une brochure d’agence ou un faire-part. Même abîmée, même sans date, elle donne un visage à l’homme dont nous parlons."
    },
    {
      titre: "L’acte de mariage de 1772",
      appel: "Mahul et Chaix donnent la date, le 24 mars 1772, mais l’acte lui-même n’est pas déposé. Il dort peut-être dans les registres de Beauvais, ou dans un papier de famille. Il dira si Reine-Alexandrine s’appelait Langlès, comme chez Mahul, ou Langlois, comme chez Chaix, et il éclairera peut-être le départ vers le nord."
    },
    {
      titre: "Le départ d’Édimbourg",
      appel: "La famille vient d’Édimbourg à la suite des Stuart, et le site ne sait pas encore quand elle est partie, ni quels Stuart elle a suivis. Quelqu’un a peut-être entendu l’histoire racontée à table, avec un détail de plus  une date, un port, une rue, le nom de celui qui a traversé. Qui la racontait, et que disait-elle d’autre  Un souvenir enregistré, même vague, vaut mieux qu’un oubli."
    },
    {
      titre: "La vente de Villardonnel en 1786",
      appel: "Mahul donne l’acte du 6 février 1786, devant Me Plauzolles à Carcassonne, mais il ne dit pas pourquoi André vend aux Mahul. Une lettre, un inventaire ou un papier de famille en parle peut-être. Quelqu’un garde-t-il des papiers sur Villardonnel ou sur Canecaude, même abîmés "
    },
    {
      titre: "La femme de chambre de Madame Adélaïde",
      appel: "En 1790, une « Canongètes de Canecaude » touche une pension de 4 000 livres comme femme de chambre de Madame Adélaïde. Nous ne savons pas de qui elle est la fille ou la sœur. Un nom de baptême, un portrait ou une phrase entendue sur une parente à la cour suffit pour la placer dans l’arbre."
    }
  ]
};
