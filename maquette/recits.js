// Textes de la maquette Canongate : accueil, récits, fiches, lacunes.
// Matière : research/famille-sources.md (source principale : Chaix d'Est-Ange, t. 8, p. 202-203).
// Les statuts se lisent dans le texte : légende dite légende, déduction dite hypothèse, non vérifié signalé.

window.CANON_RECITS = {
  accueil: {
    titre: "de Canongettes de Canecaude",
    sousTitre: "L’histoire vivante de la famille",
    intro: "La plus ancienne trace connue de cette famille date de 1618, dans l’Aude. En 1772, une branche part pour l’Oise. Un témoignage de famille parle d’Édimbourg, et le XXe siècle mène jusqu’à Paris, chez Havas. Chaque fait garde ici sa source, et chaque trou reste visible. Cette histoire n’est pas finie : elle se construit avec la famille, un souvenir, une photo, un acte à la fois."
  },

  recits: [
    {
      id: "legende-ecosse",
      numero: 1,
      titre: "« On s’appelait Canongate à Édimbourg »",
      periode: "avant 1618",
      accroche: "Oscar rapporte une phrase qu’on dit dans la famille : elle s’appelait Canongate, à Édimbourg. Aucun acte ne le prouve encore.",
      pourquoi: "Une mémoire de famille se raconte comme telle, à côté de ce que les documents permettent de vérifier.",
      sections: [
        {
          texte: "« On s’appelait Canongate à Édimbourg. » Oscar rapporte cette phrase le 3 décembre 2026, comme un témoignage de famille. Canongate est d’abord un lieu : la route des chanoines, sur le Royal Mile, au pied de l’abbaye de Holyrood fondée en 1128. Vers 1143, une charte de l’abbaye y autorise un bourg à part, qui n’entre dans Édimbourg qu’en 1856.",
          annee: 1128,
          camera: { lat: 55.9515, lng: -3.1799, zoom: 14 },
          personnes: [],
          lieux: ["ecosse"],
          source: "temoignage_oscar"
        },
        {
          texte: "Le dictionnaire de Chaix d’Est-Ange, publié vers 1910, rapporte que la famille serait originaire d’Écosse. Il ne donne ni date, ni lieu, ni nom écossais, et il n’apporte aucune preuve. La phrase d’Oscar nomme ce que Chaix laisse dans le flou : une ville et un nom. Les deux disent pourtant la même chose, et ni l’un ni l’autre ne s’appuie, pour l’instant, sur un acte.",
          annee: 1618,
          camera: { lat: 56.0, lng: -3.2, zoom: 8 },
          personnes: [],
          lieux: ["ecosse"],
          source: "chaix"
        },
        {
          texte: "Aucun acte ne prouve pour l’instant ce nom, ni un départ d’Écosse. Dans ce que nous avons pu consulter, Canongate apparaît toujours comme un lieu, jamais comme le nom d’une personne, mais nous n’avons pas pu ouvrir les registres du bourg : cette absence ne prouve rien. Rien non plus ne relie un Canongate d’Édimbourg à l’Aude. Ces registres diraient peut-être si quelqu’un portait ce nom avant 1618.",
          annee: 1618,
          camera: { lat: 55.9515, lng: -3.1799, zoom: 12 },
          personnes: [],
          lieux: ["ecosse"],
          source: "temoignage_oscar"
        },
        {
          texte: "Le premier ancêtre que Chaix nomme est Louis de Canongettes. En 1618, il est bailli de Cuxac et possède des terres dans la paroisse de Canecaude, dans l’Aude. Nous ignorons d’où il vient, quand il est né et qui était son épouse. Entre Édimbourg et ce Louis de 1618, aucun document ne fait le pont.",
          annee: 1618,
          camera: { lat: 43.37, lng: 2.28, zoom: 11 },
          personnes: ["louis"],
          lieux: ["cuxac", "canecaude"],
          source: "chaix"
        }
      ]
    },

    {
      id: "metairie-seigneurie",
      numero: 2,
      titre: "De la métairie à la seigneurie",
      periode: "1643 – 1676",
      accroche: "En 1643, un de Canongettes achète une métairie à Canecaude. Trente-trois ans plus tard, un autre en achète la seigneurie.",
      pourquoi: "C’est l’ascension de la famille en chiffres : une terre d’abord, puis un nom de lieu qui devient le sien.",
      sections: [
        {
          texte: "En novembre 1643, Pierre de Canongettes achète la métairie de Canecaude. Jusque-là, il est domicilié à Cuxac. Chaix écrit qu’« on croit » Pierre fils de Louis, le bailli de 1618, mais il ne le prouve pas : le lien reste incertain. C’est le premier achat que Chaix date, et il ouvre tout ce qui suit.",
          annee: 1643,
          camera: { lat: 43.322, lng: 2.328, zoom: 12 },
          personnes: ["pierre1", "louis"],
          lieux: ["canecaude", "cuxac"],
          source: "chaix"
        },
        {
          texte: "En janvier 1676, Jean de Canongettes, fils de Pierre, achète la seigneurie de Canecaude pour 6 104 livres. Elle comprend « toute justice » et la directe, rapporte 150 livres de revenu, relève du roi en engagement et porte une rente de 3 livres. Le « de Canecaude » de la famille vient de cette seigneurie.",
          annee: 1676,
          camera: { lat: 43.322, lng: 2.328, zoom: 13 },
          personnes: ["jean"],
          lieux: ["canecaude"],
          source: "chaix"
        }
      ]
    },

    {
      id: "agregation-noblesse",
      numero: 3,
      titre: "Gabriel-Melchior et la noblesse",
      periode: "1737 – 1763",
      accroche: "Selon Chaix, Gabriel-Melchior, capitaine de cavalerie, s’agrège le premier de la famille à la noblesse. Aucun acte d’anoblissement n’est connu.",
      pourquoi: "Ce moment montre une famille qui change de rang, et que les sources décrivent sans en donner la raison.",
      sections: [
        {
          texte: "Pierre de Canongettes, fils de Jean, meurt en 1737. Chaix le dit seigneur de Canecaude et de Villardonnel, docteur et avocat en Parlement : la famille tient maintenant deux lieux. Son année de naissance, 1650, vient de Geneanet et n’est pas vérifiée.",
          annee: 1737,
          camera: { lat: 43.3361, lng: 2.3122, zoom: 12 },
          personnes: ["pierre2"],
          lieux: ["villardonnel", "canecaude"],
          source: "chaix"
        },
        {
          texte: "Son fils Gabriel-Melchior est capitaine de cavalerie au régiment de Royal-Roussillon. Il épouse Françoise de Bellissen de Milhegrand, et la date du mariage reste inconnue. Il meurt en 1763 au château de Villardonnel, où son fils André est né en 1730.",
          annee: 1763,
          camera: { lat: 43.3361, lng: 2.3122, zoom: 13 },
          personnes: ["gabriel", "francoise", "andre"],
          lieux: ["villardonnel"],
          source: "chaix"
        },
        {
          texte: "Chaix écrit que Gabriel-Melchior « s’agrégea le premier à la noblesse, sans principe d’anoblissement connu ». Avant lui, les membres de la lignée n’appartenaient pas à la noblesse et n’avaient pas fait enregistrer leurs armes à l’Armorial général de 1696. Aucune lettre d’anoblissement n’est connue, et la famille « n’est pas titrée ». Comment cette entrée s’est faite, le texte ne le dit pas.",
          annee: 1763,
          camera: { lat: 43.3361, lng: 2.3122, zoom: 12 },
          personnes: ["gabriel"],
          lieux: ["villardonnel"],
          source: "chaix"
        }
      ]
    },

    {
      id: "depart-1772",
      numero: 4,
      titre: "1772, le départ vers le nord",
      periode: "1730 – début XXe siècle",
      accroche: "En 1772, André quitte le Languedoc pour Beauvais. On ne sait pas pourquoi. Sa descendance y vit encore au début du XXe siècle.",
      pourquoi: "Une famille du Languedoc s’installe dans l’Oise en une génération, et rien dans les sources n’explique ce choix.",
      sections: [
        {
          texte: "André naît en 1730 au château de Villardonnel, dans l’Aude. Il est fils de Gabriel-Melchior, seigneur du lieu, et il devient capitaine de cavalerie et chevalier de Saint-Louis. Chaix ne date pas ses états de service. Villardonnel est le point de départ de tout ce qui suit.",
          annee: 1730,
          camera: { lat: 43.3361, lng: 2.3122, zoom: 12 },
          personnes: ["andre", "gabriel"],
          lieux: ["villardonnel"],
          source: "chaix"
        },
        {
          texte: "Le 24 mars 1772, André a une quarantaine d’années. Il épouse à Beauvais Reine Langlois, et il quitte le Languedoc pour le Beauvaisis. Près de 680 kilomètres à vol d’oiseau séparent Villardonnel de Beauvais. Chaix ne donne aucun motif : on ne sait pas pourquoi André est parti, ni comment il a connu Reine.",
          annee: 1772,
          camera: { lat: 46.4, lng: 2.2, zoom: 5 },
          personnes: ["andre", "reine"],
          lieux: ["villardonnel", "beauvais"],
          source: "chaix"
        },
        {
          texte: "À Beauvais, André épouse Reine Langlois. L’acte de mariage n’a pas encore été déposé : nous tenons la date de Chaix, pas du document. On ignore qui était Reine, et si sa famille vivait à Beauvais, comme le lieu du mariage le suggère. Cette piste n’est qu’une hypothèse.",
          annee: 1772,
          camera: { lat: 49.43, lng: 2.081, zoom: 11 },
          personnes: ["reine", "andre"],
          lieux: ["beauvais"],
          source: "chaix"
        },
        {
          texte: "André s’installe ensuite à Bongenoult, un hameau d’Allonne, tout près de Beauvais. Le « château de Bongenoult » reste dans la famille : Chaix écrit, au début du XXe siècle, que la descendance de la branche le garde encore « jusqu’à nos jours ». Une famille née dans l’Aude vit donc plus d’un siècle dans l’Oise.",
          annee: 1772,
          camera: { lat: 49.4044, lng: 2.1128, zoom: 13 },
          personnes: ["andre", "reine", "henri"],
          lieux: ["bongenoult"],
          source: "chaix"
        }
      ]
    },

    {
      id: "villardonnel-1789",
      numero: 5,
      titre: "Villardonnel vendu, la famille en deux",
      periode: "1785 – 1789",
      accroche: "En 1785, Villardonnel passe aux Mahul. Quatre ans plus tard, deux frères siègent aux assemblées de la noblesse, l’un à Carcassonne, l’autre à Beauvais.",
      pourquoi: "La famille se trouve coupée en deux, entre le sud et le nord, au moment où la Révolution commence.",
      sections: [
        {
          texte: "En 1785, la famille vend Villardonnel à la famille Mahul. Chaix ne donne pas le motif. Les de Canongettes tenaient Canecaude depuis 1643 et Villardonnel depuis le début du siècle environ. Les Mahul y ont ensuite gardé un château du XIXe siècle ; on ne sait pas s’il s’agit du même bâtiment que celui des de Canongettes.",
          annee: 1785,
          camera: { lat: 43.3361, lng: 2.3122, zoom: 13 },
          personnes: [],
          lieux: ["villardonnel"],
          source: "chaix"
        },
        {
          texte: "En 1789, Louis-Jacob de Canongettes de Cumiés est présent à Carcassonne aux assemblées de la noblesse. Chaix le dit ancien garde du corps du Roi. Il est l’un des fils de Gabriel-Melchior. On ne connaît ni sa date de naissance ni sa descendance.",
          annee: 1789,
          camera: { lat: 43.213, lng: 2.349, zoom: 11 },
          personnes: ["louisjacob"],
          lieux: ["carcassonne"],
          source: "chaix"
        },
        {
          texte: "La même année, son frère André figure aux assemblées de la noblesse de Beauvais. Dix-sept ans après son mariage, il siège dans l’Oise quand Louis-Jacob siège dans l’Aude. Deux frères, séparés par environ 690 kilomètres, représentent donc la même famille. Les sources ne disent pas s’ils gardaient le contact.",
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
      numero: 6,
      titre: "Henri, maire d’Allonne",
      periode: "1813 – 1872",
      accroche: "Un Henri de Canecaude est maire d’Allonne de 1813 à 1848, sous trois régimes. Est-ce le fils d’André ?",
      pourquoi: "Ce moment montre la famille installée dans la vie locale de l’Oise, sous trois régimes, si le maire est bien Henri.",
      sections: [
        {
          texte: "La liste des maires d’Allonne (Oise) donne un Henri de Canecaude en fonction de 1813 à 1848. Cela fait trente-cinq ans, de l’Empire à la veille de la Deuxième République. Chaix cite un Henri de Canongettes de Canecaude, fils d’André, propriétaire de Bongenoult, mort en 1854. Que ce soit le même homme est une déduction, à confirmer à l’état civil.",
          annee: 1813,
          camera: { lat: 49.4044, lng: 2.1128, zoom: 12 },
          personnes: ["henri"],
          lieux: ["bongenoult"],
          source: "wiki_allonne"
        },
        {
          texte: "Chaix date la mort d’Henri de 1854. Il était propriétaire de Bongenoult, la terre que son père André avait rejointe après son mariage de 1772. Le nom de la famille reste attaché à ce hameau d’Allonne tout au long du XIXe siècle.",
          annee: 1854,
          camera: { lat: 49.4044, lng: 2.1128, zoom: 13 },
          personnes: ["henri", "andre"],
          lieux: ["bongenoult"],
          source: "chaix"
        },
        {
          texte: "Après Henri, les noms se perdent un temps. Chaix cite des alliances, Dubois d’Ernemont en 1860, Aronio de Romblay en 1883 et de Beaucorps en 1899, mais pas les personnes. Un arbre en ligne, sur Geneanet, donne ensuite Joseph, né à Bongenoult en 1872 : cette date n’est pas vérifiée. Qui relie Henri à Joseph, nous l’ignorons encore.",
          annee: 1872,
          camera: { lat: 49.4044, lng: 2.1128, zoom: 11 },
          personnes: ["gen8", "joseph"],
          lieux: ["bongenoult"],
          source: "geneanet_wikifrat"
        }
      ]
    },

    {
      id: "andre-havas",
      numero: 7,
      titre: "André, de Bongenoult à Havas Voyages",
      periode: "1917 – 1995",
      accroche: "André naît en 1917 à Bongenoult, entre chez Havas en 1944 et dirige Havas Voyages. Le métier l’appelle « Monsieur 15 % ».",
      pourquoi: "La famille passe de la terre au voyage en une génération : le fils du château de l’Oise dirige un puissant réseau d’agences de voyages.",
      sections: [
        {
          texte: "Selon un arbre en ligne, André de Canongettes de Canecaude naît le 12 mai 1917 au château de Bongenoult, fils de Joseph. Joseph y est né en 1872 et y meurt en 1935, d’après la même source. Ces dates viennent de Geneanet, dont la page n’a pu être lue qu’en extrait : elles restent à vérifier à l’état civil.",
          annee: 1917,
          camera: { lat: 49.4044, lng: 2.1128, zoom: 12 },
          personnes: ["andre2", "joseph"],
          lieux: ["bongenoult"],
          source: "geneanet_wikifrat"
        },
        {
          texte: "Le 4 mars 1941, toujours selon Geneanet, André épouse Marie-Ange Fruchaud à Versailles. En 1944, il entre à l’agence Havas, à Paris. Entre ces deux dates, la guerre est là, et nous ne savons rien de ce qu’il fait : mobilisation, captivité ou autre chose, aucun document ne le dit. Seule la famille peut répondre.",
          annee: 1944,
          camera: { lat: 48.8698, lng: 2.3311, zoom: 11 },
          personnes: ["andre2", "marieange"],
          lieux: ["paris", "versailles"],
          source: "geneanet_wikifrat"
        },
        {
          texte: "Au congrès du SNAV de 1972, en Grèce, TourMaG présente André comme le président du réseau Havas Voyages, face à Selectour, premier réseau volontaire d’agences, né en 1970. TourMaG rapporte qu’il a déclaré devant la profession : « un concurrent comme Selectour correspond à un besoin ». On peut y lire un patron sûr de lui qui reconnaît un rival, mais c’est une lecture, pas un fait.",
          annee: 1972,
          camera: { lat: 48.8698, lng: 2.3311, zoom: 11 },
          personnes: ["andre2"],
          lieux: ["paris"],
          source: "tourmag_selectour"
        },
        {
          texte: "Dans le métier, on l’appelle « Monsieur 15 % » : selon des propos rapportés par TourMaG, le réseau Havas touche 15 % de commission des fournisseurs, quand les agences indépendantes restent à 10 %. Oscar dit « PDG », TourMaG écrit « président du réseau Havas Voyages », et Geneanet donne « président du directoire d’Havas Tourisme » de 1976 à 1979. Le titre exact reste à confirmer.",
          annee: 1976,
          camera: { lat: 48.8698, lng: 2.3311, zoom: 11 },
          personnes: ["andre2"],
          lieux: ["paris"],
          source: "tourmag_selectour"
        }
      ]
    }
  ],

  bios: {
    louis: "Louis de Canongettes est le plus ancien membre connu de la famille. En 1618, il est bailli de Cuxac et possède des terres dans la paroisse de Canecaude. Sa naissance, sa mort et son épouse ne sont pas documentées.",
    pierre1: "Pierre de Canongettes achète la métairie de Canecaude en novembre 1643. Avant l’achat, il est domicilié à Cuxac. Chaix écrit qu’« on croit » qu’il est fils de Louis : la filiation reste incertaine.",
    jean: "Jean de Canongettes achète la seigneurie de Canecaude en janvier 1676, pour 6 104 livres. Il est le fils de Pierre. Ses dates et son épouse restent à retrouver.",
    pierre2: "Pierre de Canongettes, fils de Jean, est seigneur de Canecaude et de Villardonnel, docteur et avocat en Parlement. Il meurt en 1737. Sa naissance en 1650, donnée par Geneanet, n’est pas vérifiée.",
    gabriel: "Gabriel-Melchior de Canongettes est seigneur de Canecaude et de Villardonnel, et capitaine de cavalerie au régiment de Royal-Roussillon. Il épouse Françoise de Bellissen de Milhegrand, et il meurt en 1763 au château de Villardonnel. Chaix écrit qu’il « s’agrégea le premier à la noblesse, sans principe d’anoblissement connu ».",
    francoise: "Françoise de Bellissen de Milhegrand épouse Gabriel-Melchior de Canongettes. Nous ne connaissons d’elle que son nom et ce mariage. Ses dates, ses parents et son portrait restent à retrouver.",
    louisjacob: "Louis-Jacob de Canongettes de Cumiés est un fils de Gabriel-Melchior. Ancien garde du corps du Roi, il est présent en 1789 aux assemblées de la noblesse de Carcassonne. Ses dates et sa descendance restent inconnues.",
    andre: "André de Canongettes de Canecaude naît en 1730 au château de Villardonnel, fils de Gabriel-Melchior. Capitaine de cavalerie et chevalier de Saint-Louis, il épouse Reine Langlois à Beauvais le 24 mars 1772, puis s’installe à Bongenoult. Il serait mort à Beauvais le 22 février 1801 : cette date n’est pas vérifiée, et l’acte reste à trouver.",
    reine: "Reine Langlois épouse André de Canongettes de Canecaude à Beauvais, le 24 mars 1772. Le mariage a lieu à Beauvais, ce qui laisse penser qu’elle en est originaire : c’est une hypothèse. Ses dates et ses parents restent inconnus.",
    henri: "Henri de Canongettes de Canecaude, fils d’André, est propriétaire de Bongenoult. Il meurt en 1854 selon Chaix. Un Henri de Canecaude est maire d’Allonne de 1813 à 1848 : ce maire est très probablement lui, mais c’est une déduction à confirmer à l’état civil.",
    joseph: "Joseph de Canongettes de Canecaude naît le 30 avril 1872 au château de Bongenoult et y meurt en 1935, selon un arbre en ligne : ces dates ne sont pas vérifiées. Le même arbre lui donne pour épouse Marie-Thérèse du Passage. Ses parents restent inconnus, et c’est le maillon qui manque entre Henri et lui.",
    jacques: "Jacques de Canongettes de Canecaude naît en 1914 et meurt en 1998, selon un arbre en ligne qui le dit chevalier de la Légion d’honneur. Ni les dates ni la décoration ne sont vérifiées. Il serait le fils de Joseph et le frère aîné d’André, d’après le même arbre.",
    andre2: "André de Canongettes de Canecaude (1917-1995) naît à Bongenoult et fait carrière chez Havas, où TourMaG le présente comme président du réseau Havas Voyages. Dans le métier, on le surnomme « Monsieur 15 % ». Ses dates viennent d’un arbre en ligne et ne sont pas vérifiées, et ce qu’il fait entre 1939 et 1944 reste inconnu.",
    marieange: "Marie-Ange Fruchaud naît en 1919 et meurt en 2013, selon un arbre en ligne ; ces dates ne sont pas vérifiées. Elle épouse André à Versailles, le 4 mars 1941. Nous ne savons rien de sa famille et nous n’avons pas de photo d’elle.",
    bernard: "Bernard de Canongettes de Canecaude naît en 1922 et meurt en 2003, selon un arbre en ligne qui le donne pour fils de Joseph. Ces dates ne sont pas vérifiées. Son parcours reste inconnu : un souvenir ou une photo peut le combler."
  },

  lieux: {
    ecosse: "Le Canongate est le bourg des chanoines, à Édimbourg, au pied de l’abbaye de Holyrood, fondée en 1128. Dans la famille, on dit qu’on s’y appelait Canongate avant de venir en France, et Chaix rapporte une tradition d’origine écossaise. Aucun acte trouvé ne le prouve pour l’instant : ce point marque un témoignage, pas un fait.",
    cuxac: "Cuxac est le bourg où Louis est bailli en 1618 et où Pierre habite avant 1643. Chaix ne précise pas la commune : Cuxac est probablement Cuxac-Cabardès, dans l’Aude, mais c’est une déduction. Les coordonnées de la carte restent approximatives.",
    canecaude: "Canecaude est une ancienne paroisse, aujourd’hui comprise dans la commune de Villardonnel (Aude). La famille y possède des terres en 1618, y achète une métairie en 1643 puis la seigneurie en 1676, et elle en prend le nom. Un acte de 1218 citerait déjà le lieu, mais cette date, lue sur une transcription numérisée, reste à vérifier.",
    villardonnel: "Le château de Villardonnel est la résidence des seigneurs de Canecaude et de Villardonnel au XVIIIe siècle. André y naît en 1730 et Gabriel-Melchior y meurt en 1763. La famille le vend aux Mahul en 1785.",
    grotte: "La grotte de Canecaude est un site archéologique occupé de la préhistoire au Moyen Âge, fouillé dès 1966. Selon l’étymologie locale, son nom vient de « cauna cauda », la grotte chaude, et il a donné son nom au lieu. Elle n’a aucun lien historique avec la famille.",
    carcassonne: "Carcassonne accueille en 1789 les assemblées de la noblesse où Louis-Jacob se présente. Il y est cité comme ancien garde du corps du Roi. La famille compte alors des représentants ici et à Beauvais.",
    beauvais: "Beauvais (Oise) est la ville où André épouse Reine Langlois, le 24 mars 1772. André y figure en 1789 aux assemblées de la noblesse, et il y serait mort en 1801, selon une source non vérifiée. La ville marque l’arrivée de la famille dans le Beauvaisis.",
    bongenoult: "Bongenoult est un hameau d’Allonne, près de Beauvais, où se trouve le « château de Bongenoult » de la branche de l’Oise. La famille s’y installe après 1772, et Henri y est propriétaire jusqu’à sa mort en 1854. Chaix écrit, au début du XXe siècle, que la descendance le garde encore ; on ne sait pas si le château existe aujourd’hui. Selon un arbre en ligne, Joseph y naît en 1872 et y meurt en 1935, et André y naît en 1917.",
    paris: "Paris est la ville où André entre chez Havas en 1944, selon un arbre en ligne. TourMaG le montre à la tête du réseau Havas Voyages à l’époque du congrès de 1972. Le point de la carte reste approximatif : il marque la ville, pas une adresse.",
    versailles: "Versailles est la ville où André épouse Marie-Ange Fruchaud, le 4 mars 1941, selon un arbre en ligne. Nous n’avons pas lu l’acte : la date et le lieu restent à vérifier. Nous ne savons pas ce qui lie le couple à la ville."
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
      titre: "Qui relie Henri à Joseph",
      appel: "Henri meurt en 1854, et Joseph naît en 1872 à Bongenoult, selon un arbre en ligne. Entre les deux, les personnes manquent : Chaix cite seulement des alliances, Dubois d’Ernemont en 1860, Aronio de Romblay en 1883. Un acte de mariage, un faire-part, un arbre griffonné ou le prénom d’un arrière-grand-père suffit à commencer."
    },
    {
      titre: "Ce que fait André entre 1939 et 1944",
      appel: "André se marie à Versailles en 1941 et entre chez Havas en 1944, mais nous ne savons rien de la guerre qui sépare ces dates. Mobilisation, captivité, retour à Bongenoult : quelqu’un l’a peut-être entendu raconter, ou garde une lettre ou une photo de ces années. Un souvenir vague compte déjà."
    },
    {
      titre: "Une photo d’André",
      appel: "Nous n’avons aucune photo d’André, ni jeune ni à la tête d’Havas Voyages. Quelqu’un en garde peut-être une dans un album, une brochure d’agence ou un faire-part. Même abîmée, même sans date, elle donne un visage à l’homme dont nous parlons."
    },
    {
      titre: "L’acte de mariage de 1772",
      appel: "Chaix donne la date, le 24 mars 1772, mais l’acte lui-même n’est pas déposé. Il dort peut-être dans les registres de Beauvais, ou dans un papier de famille. Il peut aussi livrer un indice sur le départ vers le nord, dont la raison reste inconnue."
    },
    {
      titre: "Le nom Canongate",
      appel: "Oscar rapporte que la famille s’appelait Canongate à Édimbourg, et aucun acte ne le dit. Quelqu’un a peut-être entendu l’histoire racontée à table, avec un détail de plus : un nom, une date, une rue. Qui la racontait, et que disait-elle d’autre ? Un souvenir enregistré, même vague, vaut mieux qu’un oubli."
    },
    {
      titre: "La vente de Villardonnel en 1785",
      appel: "Chaix ne donne pas le motif de la vente aux Mahul. Un acte de vente, une lettre ou un inventaire en parle peut-être. Quelqu’un garde-t-il des papiers sur Villardonnel ou sur Canecaude, même abîmés ?"
    }
  ]
};
