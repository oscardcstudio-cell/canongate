// Textes de la maquette Canongate : accueil, récits, fiches, lacunes.
// Matière : research/famille-sources.md, xxe-siecle-sources.md, contexte-historique.md et la transcription de Mahul, t. III (pp. 192-202) et les écrits de la famille.
// Règle (CLAUDE.md, #famille-dit-vrai) : ce que la famille affirme s'écrit comme un fait, à l'affirmatif.
// Aucune réserve dans la phrase : la source va dans le champ `source`. Les déductions du site (hors famille) restent marquées comme telles.
// Champ `contexte` (#contexte-historique) : ce qui se passe au même moment, une phrase datée, avec l'adresse de la page lue.

window.CANON_RECITS = {
  accueil: {
    titre: "de Canongettes de Canecaude",
    sousTitre: "L’histoire vivante de la famille",
    intro: "La famille vient d’Édimbourg, où elle s’appelait Canongate. Des forgerons devenus tailleurs de pierre quittent l’Écosse vers 1600, et la plus ancienne trace écrite d’un de Canongettes en France date de 1618, dans l’Aude. Elle y achète une métairie, puis une seigneurie, et elle y plaide souvent. En 1772, André part pour l’Oise, et le XXe siècle mène jusqu’à Paris, chez Havas. Chaque fait garde ici sa source, et chaque trou reste visible. Cette histoire n’est pas finie, et elle se construit avec la famille, un souvenir, une photo, un acte à la fois."
  },

  recits: [
    {
      id: "origine-canongate",
      numero: 1,
      titre: "Canongate, à Édimbourg",
      periode: "1300 – 1966",
      accroche: "Avant la France, la famille s’appelait Canongate et vivait à Édimbourg, au pied de Holyrood. Des forgerons devenus tailleurs de pierre quittent l’Écosse vers 1600, et en 1618 Louis est bailli de Cuxac, dans l’Aude.",
      pourquoi: "Le nom de la famille, son métier et son premier pays tiennent dans ce récit, et tout ce qui suit en part.",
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
          texte: "Vers 1300, des Norvégiens débarquent au nord de la Grande-Bretagne, et l’ancêtre Smith est forgeron. Il habite Édimbourg, dans le quartier du Canongate, et il s’adapte au marché local, la construction d’églises, de monastères et de cathédrales. Smith est un nom trop courant en Écosse : la famille s’y distingue en devenant Smith-Canongate, du nom du lieu où elle habite.",
          annee: 1300,
          camera: { lat: 55.9515, lng: -3.1799, zoom: 13 },
          personnes: [],
          lieux: ["ecosse"],
          reperes: [{ nom: "Norvège", lat: 61.0, lng: 8.5 }],
          source: "depot_emmanuel_20261206",
          contexte: {
            texte: "Le 11 septembre 1297, les Écossais battent les Anglais à la bataille du pont de Stirling.",
            url: "https://fr.wikipedia.org/wiki/Bataille_du_pont_de_Stirling"
          }
        },
        {
          texte: "Les gens de métier du Canongate se réunissent à l’église du bourg, puis à la Mary Chapel. Les Smith y sont forgerons, puis tailleurs de pierre, et ils travaillent aux sculptures de l’abbaye de Melrose jusqu’à la fin du chantier, vers 1600. Sans chantier, la famille part pour Carcassonne, où les murailles donnent du travail aux tailleurs de pierre. Elle reste ensuite aux alentours de la ville jusque vers 1780.",
          annee: 1600,
          camera: { lat: 43.213, lng: 2.349, zoom: 8 },
          personnes: [],
          lieux: ["ecosse", "carcassonne"],
          trajet: ["ecosse", "carcassonne"],
          source: "ecrits_emmanuel",
          contexte: {
            texte: "En 1590, le dernier moine de Melrose meurt, et l’abbaye, gravement endommagée en 1544 par les armées anglaises, ne sera jamais entièrement restaurée.",
            url: "https://fr.wikipedia.org/wiki/Abbaye_de_Melrose"
          }
        },
        {
          texte: "Les cousins Smith restés en Écosse s’enrichissent, les liens avec Carcassonne se coupent, et la branche de Carcassonne reste la pauvre de la famille Smith. La première devise, « Sic itur ad astra », vient des maçons, qui regardent en l’air, et elle veut dire « c’est ainsi qu’on va aux étoiles ». Vers 1850, la famille adopte une devise française, « Droit et fidèle ».",
          annee: 1600,
          camera: { lat: 55.9515, lng: -3.1799, zoom: 7 },
          personnes: [],
          lieux: ["ecosse"],
          source: "ecrits_emmanuel"
        },
        {
          texte: "Les imprimés disent la famille d’origine écossaise. L’État présent de la noblesse française de 1886 écrit « Venue en France à la suite des Stuart » et ajoute qu’elle « n’a cessé depuis de servir dans les armées ». Mailhol, en 1895, la dit « originaire d’Écosse » et ses membres, soldats. Chaix d’Est-Ange, vers 1910, donne lui aussi l’origine écossaise. Aucun des trois ne dit l’année du passage ni le nom de celui qui a traversé, et la famille est déjà dans l’Aude en 1618.",
          annee: 1618,
          camera: { lat: 51.5, lng: -1.5, zoom: 5 },
          personnes: [],
          lieux: ["ecosse"],
          source: "stuart",
          contexte: {
            texte: "L’alliance franco-écossaise naît du traité de Paris du 23 octobre 1295, et le traité d’Édimbourg du 15 décembre 1543 la renouvelle et promet le mariage de Marie Stuart au futur François II.",
            url: "https://fr.wikipedia.org/wiki/Auld_Alliance"
          }
        },
        {
          texte: "En France, le nom change de forme. Smith-Canongate devient Canongète, avec la même sonorité, puis Canongettes. Le bourg des chanoines d’Édimbourg reste ainsi inscrit dans le nom que la famille porte encore aujourd’hui.",
          annee: 1618,
          camera: { lat: 55.9515, lng: -3.1799, zoom: 12 },
          personnes: [],
          lieux: ["ecosse"],
          source: "temoignage_oscar"
        },
        {
          texte: "Le premier ancêtre que les textes nomment en France est Louis de Canongettes. En 1618, il est bailli de Cuxac, c’est-à-dire juge du seigneur, et il possède des terres dans la paroisse de Canecaude, dans l’Aude. Cuxac est Cuxac-Cabardès : Mahul écrit que la famille en est « sortie ». C’est là qu’elle s’enracine, avec une métairie en 1643 et la seigneurie en 1676.",
          annee: 1618,
          camera: { lat: 43.37, lng: 2.28, zoom: 11 },
          personnes: ["louis"],
          lieux: ["cuxac", "canecaude"],
          source: "mahul3",
          contexte: {
            texte: "Le 23 mai 1618, la défenestration de Prague ouvre la guerre de Trente Ans.",
            url: "https://fr.wikipedia.org/wiki/Guerre_de_Trente_Ans"
          }
        },
        {
          texte: "En 1626, un Jean de Canongettes est juge de Cuxac, d’après un arrêt du parlement de Toulouse. Le dossier de la famille cite cet arrêt à l’association d’entraide de la noblesse française, et la cote de l’arrêt reste à retrouver. Ce Jean est peut-être le frère de Pierre qui possède La Galiberne en 1632, ce qui reste une déduction.",
          annee: 1626,
          camera: { lat: 43.37, lng: 2.28, zoom: 11 },
          personnes: [],
          lieux: ["cuxac"],
          source: "anf_2020",
          contexte: {
            texte: "En 1626, le traité de Paris rétablit la liberté de culte des protestants, mais il interdit à La Rochelle d’avoir une flotte.",
            url: "https://fr.wikipedia.org/wiki/R%C3%A9bellions_huguenotes"
          }
        },
        {
          texte: "Un registre paroissial d’Aragon nomme, le 24 août 1640, Jane Canongetes, femme de Jean Teyssié, marraine d’un baptême. Aragon se trouve à environ trois kilomètres de Canecaude, et le registre précède de trois ans l’achat de la métairie par Pierre. La lecture de l’écriture reste à confirmer sur le registre, dont la cote aux Archives de l’Aude est à retrouver. Le site ne sait pas encore de qui Jane est la parente.",
          annee: 1640,
          camera: { lat: 43.2986, lng: 2.3125, zoom: 13 },
          personnes: [],
          lieux: ["aragon", "canecaude"],
          source: "registre_aragon",
          contexte: {
            texte: "Le 7 juin 1640, la révolte du Corpus de Sang ouvre en Catalogne la guerre des faucheurs, qui s’achève au traité des Pyrénées de 1659 et donne le Roussillon à la France.",
            url: "https://fr.wikipedia.org/wiki/R%C3%A9volte_des_faucheurs"
          }
        },
        {
          texte: "En 1966, à la veille de partir pour son service militaire à Trèves, un neveu écoute son oncle Jacques, colonel. Jacques lui évoque les traditions de la famille, transmises depuis 1610, et lui assure que la famille est à l’origine de la « maçonnerie écossaise ». L’oncle Bernard, qui tient la généalogie de la famille, assure à son neveu avoir découvert un document ancien citant « Smith-Canongate » (dans un autre texte d’Emmanuel, des manuscrits français du XVIIe siècle, signés « Smith – Canongate » et traitant de Carcassonne), et il lui donne pour mission de confirmer ou d’infirmer. Un test ADN de la lignée masculine rattache la famille à l’Écosse, près du clan Scott.",
          annee: 1966,
          camera: { lat: 49.7596, lng: 6.6439, zoom: 7 },
          personnes: ["jacques", "bernard"],
          lieux: [],
          source: "ecrits_emmanuel",
          contexte: {
            texte: "Le 7 mars 1966, de Gaulle annonce le retrait de la France du commandement militaire intégré de l’OTAN, alors que Trèves abrite depuis 1951 l’état-major de la 1re division blindée française.",
            url: "https://fr.wikipedia.org/wiki/Forces_fran%C3%A7aises_en_Allemagne"
          }
        }
      ]
    },

    {
      id: "metairie-seigneurie",
      numero: 2,
      titre: "De la métairie à la seigneurie",
      periode: "1632 – 1711",
      accroche: "En 1632, deux frères de Cuxac tiennent La Galiberne. En 1643, Pierre achète la métairie de Canecaude, et en 1676 son fils Jean obtient la seigneurie. En 1711, Pierre II se plaint encore de son maître valet.",
      pourquoi: "C’est l’ascension de la famille en chiffres, une terre d’abord, puis un nom de lieu qui devient le sien. Les procès de 1685 à 1690 ont leur propre récit.",
      sections: [
        {
          texte: "En 1632, Jean et Pierre de Canongettes, frères, de Cuxac, sont propriétaires à La Galiberne, avec deux paires de bœufs, cent vingt bêtes à laine et quatre chèvres. Le château de La Galiberne est la résidence de la famille avant Villardonnel et Canecaude. Le 6 juillet de cette année, le compoix de Canecaude, le registre des terres du lieu, est signé d’un de Canongettes. Ce Pierre est très probablement celui de 1643, et ce Jean un frère de Pierre, différent du Jean de 1676 : c’est une déduction.",
          annee: 1632,
          camera: { lat: 43.322, lng: 2.328, zoom: 12 },
          personnes: ["pierre1"],
          lieux: ["cuxac", "canecaude"],
          source: "mahul3"
        },
        {
          texte: "En novembre 1643, Pierre de Canongettes, de Cuxac, achète la métairie de Canecaude devant Me Aussenac, notaire à Carcassonne. La seigneurie appartient alors aux Reich, qui la tiennent encore vers 1654. Chaix écrit qu’« on croit » Pierre fils de Louis, le bailli de 1618 : la filiation reste à prouver. Cet achat ouvre tout ce qui suit.",
          annee: 1643,
          camera: { lat: 43.322, lng: 2.328, zoom: 12 },
          personnes: ["pierre1", "louis"],
          lieux: ["canecaude", "cuxac"],
          source: "mahul3",
          contexte: {
            texte: "Louis XIII meurt le 14 mai 1643 : Louis XIV, quatre ans, lui succède sous la régence d’Anne d’Autriche.",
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
        },
        {
          texte: "De 1685 à 1690, la justice a occupé la famille, et deux récits à part la racontent, « L’embuscade de Labonde » et « Les pierres du canal ». En 1711, Pierre porte plainte contre Noé Cauture, son maître valet à la métairie de Canecaude. Les Archives de l’Aude ne donnent pas de numéro à ce Pierre : le site y reconnaît Pierre II, c’est une déduction. Cauture a mis le désordre parmi ses camarades, puis il s’enfuit de nuit et abandonne les bœufs. La liasse B 448 montre Canecaude comme une exploitation de métairie, avec un maître valet, des valets et des bœufs.",
          annee: 1711,
          camera: { lat: 43.322, lng: 2.328, zoom: 13 },
          personnes: ["pierre2"],
          lieux: ["canecaude"],
          source: "ad11_2485",
          contexte: {
            texte: "Le grand hiver de 1709, qui commence le 6 janvier, détruit les blés du nord de la France et fait monter le prix du grain.",
            url: "https://fr.wikipedia.org/wiki/Grand_hiver_de_1709"
          }
        }
      ]
    },

    {
      id: "embuscade-labonde",
      numero: 6,
      titre: "L’embuscade de Labonde",
      periode: "1685 – 1700",
      accroche: "En 1686, Pierre II, seigneur de Canecaude, et son valet sont attaqués en plein chemin par des soldats que le sieur de Salles, seigneur de Cuxac, a postés pour eux. Autour de cette plainte, les procès de 1685 à 1700 occupent la famille devant les juges, jusqu’à la Cour des comptes de Montpellier.",
      pourquoi: "La famille tient la seigneurie de Canecaude depuis dix ans à peine quand Pierre II doit la défendre. Un tenancier l’injurie, des soldats l’attendent sur son chemin, des procès s’ouvrent : le moment montre un seigneur récent qui se bat devant les juges.",
      sections: [
        {
          texte: "En 1685, noble Pierre de Canongettes, seigneur de Canecaude, fait un procès à Raymond Escourrou, de Villardonnel. Les liasses ne donnent pas de numéro à ce Pierre : le site y reconnaît Pierre II, c’est une déduction. Escourrou tient sa terre du seigneur en emphytéose, et la plainte lui reproche des injures. La liasse B 406 des Archives de l’Aude réunit plusieurs procédures criminelles, 107 pièces en tout, dont celle de Pierre. Les pièces résumées ne disent ni les mots employés, ni le mois, ni ce que les juges ont décidé.",
          annee: 1685,
          camera: { lat: 43.322, lng: 2.328, zoom: 13 },
          personnes: ["pierre2"],
          lieux: ["canecaude", "villardonnel"],
          source: "ad11_2485",
          contexte: {
            texte: "Le 18 octobre 1685, Louis XIV signe l’édit de Fontainebleau, qui révoque l’édit de Nantes.",
            url: "https://fr.wikipedia.org/wiki/%C3%89dit_de_Fontainebleau"
          }
        },
        {
          texte: "En 1686, Pierre porte plainte pour un assassinat « de guet a pan en plain chemin », les mots de la liasse B 407. Sur le chemin qui mène de sa maison de Labonde à sa terre de Canecaude, des soldats l’attaquent, lui et son valet. Le sieur de Salles, seigneur de Cuxac, les a postés à cet endroit, d’après la plainte. Les pièces résumées ne disent ni le jour, ni à quelle troupe appartiennent ces soldats, ni si l’un des deux hommes a été blessé, ni ce qui oppose les deux seigneurs. Labonde, la maison de Pierre, reste à situer sur la carte.",
          annee: 1686,
          camera: { lat: 43.322, lng: 2.328, zoom: 13 },
          personnes: ["pierre2"],
          lieux: ["canecaude", "cuxac"],
          source: "ad11_2485",
          contexte: {
            texte: "En septembre 1685, des dragonnades touchent les Cévennes et le Haut et le Bas-Languedoc, et les protestants doivent payer eux-mêmes les frais de leur persécution par les soldats.",
            url: "https://fr.wikipedia.org/wiki/Dragonnades"
          }
        },
        {
          texte: "Cuxac est la paroisse dont la famille est sortie, d’après Mahul, et en 1686 elle a pour seigneur le sieur de Salles. Boyer écrit que la seigneurie de Cuxac passe en 1672 à noble Jean-François de Salles, après la maison de Voisins, qui la tenait jusqu’en 1668. La liasse dit seulement « le sieur de Salles » : Jean-François en est très probablement le titulaire, c’est une déduction. Les deux seigneuries sont récentes, Cuxac a changé de maître en 1672 et Canecaude en 1676, et leurs chefs-lieux se trouvent à moins de dix kilomètres l’un de l’autre sur la carte. La même année 1686, Pierre poursuit aussi la mise en vente des biens saisis à Paul Lavergne, de Cuxac (liasse B 956, 30 pièces pour plusieurs affaires). L’inventaire ne dit ni ce que Lavergne devait ni si cette affaire touche à celle du chemin.",
          annee: 1686,
          camera: { lat: 43.346, lng: 2.304, zoom: 12 },
          personnes: ["pierre2"],
          lieux: ["cuxac", "canecaude"],
          source: "ad11_2485",
          contexte: {
            texte: "Dans l’inventaire de Boyer sur les anciens châteaux de l’Aude, la maison de Voisins tient Cuxac jusqu’en 1668, la seigneurie passe en 1672 à noble Jean-François de Salles et en 1715 à Guillaume Castanier.",
            url: "http://www.sesa-aude.fr/IMG/pdf/Boyer-chateauxl.pdf"
          }
        },
        {
          texte: "Les procès ne s’arrêtent pas là. Un autre procès occupe la Cour des comptes, aides et finances de Montpellier : noble Jean de Bezard, seigneur de Brousses, poursuit Pierre et Jean, sieurs de Canecaude, au sujet d’améliorations que les Canongettes auraient faites aux biens de Bezard. La liasse B 251 garde les enquêtes de cette affaire, de 1686 à 1700.",
          annee: 1686,
          camera: { lat: 43.6119, lng: 3.8772, zoom: 9 },
          personnes: ["pierre2", "jean"],
          lieux: ["canecaude"],
          source: "ad11_2485",
          contexte: {
            texte: "En 1686, Vauban est chargé d’inspecter le canal du Midi, qui fonctionne mal, cinq ans après son inauguration.",
            url: "https://fr.wikipedia.org/wiki/Canal_du_Midi"
          }
        },
        {
          texte: "Entre 1686 et 1690, Jean, « ancien seigneur de Canecaude », plaide contre Basile Nègre, bourgeois de Caudebronde et mari de Marguerite de Canongettes (liasse B 1017, 64 pièces pour plusieurs affaires). Jean demande à Basile de rapporter ses legs, comme mari de Marguerite, à la masse de l’héritage de feu Pierre de Canongettes, qui a été répudié, pour payer les créanciers du défunt. Le site ne sait pas encore qui est ce feu Pierre, ni de qui Marguerite est la fille. Aucune des cinq liasses ne dit comment son affaire finit : elles se lisent en salle aux Archives de l’Aude, ou se font numériser à 1 € la vue, dès 30 €. B 407 vient en premier, parce qu’elle dira ce qui oppose Pierre au sieur de Salles.",
          annee: 1690,
          camera: { lat: 43.37, lng: 2.288, zoom: 12 },
          personnes: ["jean", "marguerite_negre"],
          lieux: ["caudebronde", "canecaude"],
          source: "wiki_canal_midi",
          contexte: {
            texte: "La guerre de la Ligue d’Augsbourg, commencée le 24 septembre 1688, oppose la France à une coalition européenne et dure jusqu’en 1697.",
            url: "https://fr.wikipedia.org/wiki/Guerre_de_la_Ligue_d%27Augsbourg"
          }
        }
      ]
    },

    {
      id: "pierres-du-canal",
      numero: 5,
      titre: "Les pierres du canal, à Trèbes",
      periode: "1673 – 1694",
      accroche: "En 1689, Dorothée de Canongettes, veuve de maître Jean Sabatié, avocat, se plaint à Trèbes : les domestiques du sieur Colin, entrepreneur des travaux du canal, jettent des pierres à ses fenêtres.",
      pourquoi: "Des domestiques de l’entrepreneur d’un chantier du canal jettent des pierres aux fenêtres d’une veuve, et elle va en justice. Son lien avec la famille de Canecaude n’est pas établi, mais l’inventaire des Archives de l’Aude range sa plainte avec les procès de la famille.",
      sections: [
        {
          texte: "Trèbes est un bourg de l’Aude, sur le tracé du canal du Midi. En 1673, le tronçon qui va de Naurouze à Trèbes est achevé, et la seconde partie des travaux doit relier Trèbes à l’étang de Thau.",
          annee: 1673,
          camera: { lat: 43.2097, lng: 2.4417, zoom: 12 },
          personnes: [],
          lieux: ["trebes"],
          source: "wiki_canal_midi",
          contexte: {
            texte: "Les travaux du canal du Midi commencent le 1er janvier 1667, avec la rigole de la plaine, et l’ouvrage est inauguré en 1681.",
            url: "https://fr.wikipedia.org/wiki/Canal_du_Midi"
          }
        },
        {
          texte: "En 1686, Vauban est chargé d’inspecter le canal, qui fonctionne mal. Antoine Niquet, ingénieur des fortifications pour le Languedoc, conduit ensuite jusqu’en 1694 de nouveaux travaux d’alimentation en eau et de renforcement. Les pages lues ne disent pas où se trouve le chantier du sieur Colin, ni ce qu’il construit : la liasse le place seulement près de Trèbes.",
          annee: 1686,
          camera: { lat: 43.2097, lng: 2.4417, zoom: 11 },
          personnes: [],
          lieux: ["trebes"],
          source: "ad11_2485",
          contexte: {
            texte: "Antoine Niquet a la charge de la surveillance du canal du Midi jusqu’en 1726.",
            url: "https://fr.wikipedia.org/wiki/Canal_du_Midi"
          }
        },
        {
          texte: "En 1689, demoiselle Dorothée de Canongettes, veuve de maître Jean Sabatié, avocat, se plaint à Trèbes (liasse B 1060, 67 pièces pour plusieurs affaires). Elle vise le sieur Colin, entrepreneur des travaux du canal qui se font près du lieu : il tolère que ses domestiques jettent des pierres à ses fenêtres. Les pièces résumées ne disent ni depuis quand, ni ce que Colin répond, ni ce que les juges décident.",
          annee: 1689,
          camera: { lat: 43.2097, lng: 2.4417, zoom: 13 },
          personnes: [],
          lieux: ["trebes"],
          source: "ad11_2485",
          contexte: {
            texte: "La guerre de la Ligue d’Augsbourg commence le 24 septembre 1688, et elle dure jusqu’en 1697.",
            url: "https://fr.wikipedia.org/wiki/Guerre_de_la_Ligue_d%27Augsbourg"
          }
        },
        {
          texte: "Dorothée porte le nom de Canongettes, mais le site ne sait pas de quelle branche elle vient. Elle est veuve d’un avocat, maître Jean Sabatié, et un arbre en ligne nomme Antoinette Sabathier la mère de Pierre II : c’est une piste à tester, pas un fait. Son acte de mariage ou son testament dira à qui elle se rattache. La liasse B 1060 se lit en salle aux Archives de l’Aude, ou se fait numériser à 1 € la vue, dès 30 €.",
          annee: 1689,
          camera: { lat: 43.2097, lng: 2.4417, zoom: 12 },
          personnes: [],
          lieux: ["trebes"],
          source: "ad11_2485",
          contexte: {
            texte: "Niquet fait construire quarante-neuf aqueducs et ponts-canaux, des épanchoirs et des ouvrages maçonnés, et il renforce une grande partie des ouvrages de Riquet.",
            url: "https://fr.wikipedia.org/wiki/Canal_du_Midi"
          }
        }
      ]
    },

    {
      id: "agregation-noblesse",
      numero: 4,
      titre: "Gabriel-Melchior et la noblesse",
      periode: "1659 – 1763",
      accroche: "En 1704, les habitants de Canecaude prêtent serment à Pierre II. Un arrêt de 1730 juge « Canongetes père et fils », et Gabriel-Melchior, capitaine de cavalerie, s’agrège le premier à la noblesse, d’après Chaix, sans acte d’anoblissement connu.",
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
          texte: "Son fils Gabriel-Melchior est capitaine de cavalerie au régiment de Royal-Roussillon. Il épouse Françoise de Belissens de Milhegrand, à une date inconnue avant 1726. Dix enfants naissent à Villardonnel entre 1726 et 1742 : Jean-Pierre-Hyacinthe, Rose, André, Pierre-Victor, Louis-Jacob, Anne, Henri-Constans, Jean-François, Jeanne-Rose et Jeanne. Pierre-Victor vit six jours. Les Mahul, marchands de Villardonnel, figurent aux baptêmes dès 1732, comme témoins ou marraines.",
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
          texte: "Le 1er juillet 1730, le parlement de Toulouse juge le procès d’Armengaud contre « Canongetes père et fils ». Prost de Royer le rapporte dans son dictionnaire de jurisprudence. Le père avait produit trois procurations, Armengaud demandait à s’inscrire en faux, et la cour a jugé qu’Armengaud n’était pas recevable à faire intervenir le fils. Ce père et ce fils sont très probablement Pierre II et Gabriel-Melchior, c’est une déduction.",
          annee: 1730,
          camera: { lat: 43.6047, lng: 1.4442, zoom: 9 },
          personnes: ["pierre2", "gabriel"],
          lieux: [],
          source: "prost_1730",
          contexte: {
            texte: "Joseph-Gaspard de Maniban devient premier président du parlement de Toulouse en 1722, et le parlement juge en appel, au nom du roi, les affaires civiles et criminelles du Languedoc.",
            url: "https://fr.wikipedia.org/wiki/Parlement_de_Toulouse"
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
      id: "seigle-galiberne",
      numero: 3,
      titre: "Le seigle de La Galiberne",
      periode: "1632 – 1761",
      accroche: "En 1761, Gabriel-Melchior, seigneur de Canecaude, porte plainte : avec un faux billet, des habitants de Lastours ont fait remettre dix setiers de seigle à la femme de son métayer de La Galiberne. L’inventaire des Archives de l’Aude y voit un « vol manifeste ».",
      pourquoi: "Deux ans avant sa mort, Gabriel-Melchior défend encore le grain de ses terres. Le moment montre une seigneurie du XVIIIe siècle vue depuis une métairie, avec son métayer, sa femme et des voisins qui font un faux.",
      sections: [
        {
          texte: "La Galiberne est une métairie de la famille depuis au moins 1632, quand les frères Jean et Pierre de Canongettes y tiennent deux paires de bœufs et cent vingt bêtes à laine. En 1761, elle a un métayer, que l’inventaire des Archives de l’Aude ne nomme pas. En 1786, elle passe aux Mahul avec Villardonnel.",
          annee: 1632,
          camera: { lat: 43.322, lng: 2.328, zoom: 12 },
          personnes: ["pierre1"],
          lieux: ["canecaude"],
          source: "mahul3",
          contexte: {
            texte: "Le 1er septembre 1632, à Castelnaudary, les troupes royales battent celles de Gaston d’Orléans et du duc de Montmorency, gouverneur du Languedoc, que le roi fait exécuter à Toulouse le 30 octobre.",
            url: "https://fr.wikipedia.org/wiki/Bataille_de_Castelnaudary"
          }
        },
        {
          texte: "En 1761, noble Gabriel-Melchior de Canongettes, seigneur de Canecaude, porte plainte contre des habitants de Lastours. Avec un faux billet, ils se sont fait remettre par la femme de son métayer de La Galiberne dix setiers de seigle. L’inventaire des Archives de l’Aude appelle cela un « vol manifeste ». Les pièces résumées ne donnent ni les noms des habitants, ni le nom que portait le faux billet, ni le jugement.",
          annee: 1761,
          camera: { lat: 43.3331, lng: 2.3786, zoom: 12 },
          personnes: ["gabriel"],
          lieux: ["lastours", "canecaude"],
          source: "ad11_2485",
          contexte: {
            texte: "Une étude sur la vie chère dans la généralité de Languedoc date une crise agricole de 1758 à 1761, avec un maximum des prix du grain en 1759.",
            url: "https://www.persee.fr/doc/anami_0003-4398_1954_num_66_26_5989"
          }
        },
        {
          texte: "Le setier est une ancienne mesure de grain dont la valeur change d’un lieu à l’autre. Celui de Lastours reste à trouver, et le site ne sait donc pas ce que représentent ces dix setiers. Il ne sait pas non plus si le seigle manquait cette année-là : l’étude sur le Languedoc parle d’une crise jusqu’en 1761, alors que la chronologie des prix en France donne un blé modéré à 13,3 livres le quintal. Les deux sources ne disent pas la même chose, et aucune ne parle de Lastours.",
          annee: 1761,
          camera: { lat: 43.3331, lng: 2.3786, zoom: 11 },
          personnes: ["gabriel"],
          lieux: ["lastours"],
          source: "ad11_2485",
          contexte: {
            texte: "Les années 1760 à 1763 sont des années de prix modérés des grains en France, avec un quintal de blé à 13,3 livres en 1761.",
            url: "https://fr.wikipedia.org/wiki/Chronologie_des_faits_%C3%A9conomiques_et_sociaux_dans_les_ann%C3%A9es_1760"
          }
        },
        {
          texte: "La liasse B 555 regroupe plusieurs affaires, avec 114 pièces de papier et 1 de parchemin. Celle de Gabriel-Melchior dira qui sont les habitants de Lastours, comment le billet a été présenté à la femme du métayer et si les juges ont suivi Gabriel-Melchior. La liasse se lit en salle aux Archives de l’Aude, ou se fait numériser à 1 € la vue, dès 30 €. Gabriel-Melchior meurt à Villardonnel le 4 octobre 1763.",
          annee: 1761,
          camera: { lat: 43.3331, lng: 2.3786, zoom: 12 },
          personnes: ["gabriel"],
          lieux: ["lastours", "canecaude"],
          source: "ad11_2485",
          contexte: {
            texte: "La guerre de Sept Ans dure du 17 mai 1756 au 15 février 1763, et la France y est peu touchée sur son territoire européen.",
            url: "https://fr.wikipedia.org/wiki/Guerre_de_Sept_Ans"
          }
        }
      ]
    },

    {
      id: "depart-1772",
      numero: 7,
      titre: "1772, le départ vers le nord",
      periode: "1730 – début XXe siècle",
      accroche: "En 1772, André quitte le Languedoc pour Beauvais. Les sources ne disent pas pourquoi. Sa descendance y vit encore au début du XXe siècle.",
      pourquoi: "Une famille du Languedoc s’installe dans l’Oise en une génération, et rien dans les sources n’explique ce choix.",
      sections: [
        {
          texte: "André naît le 22 août 1730 au château de Villardonnel, troisième des dix enfants de Gabriel-Melchior. Il devient capitaine de cavalerie, garde du corps du roi et chevalier de Saint-Louis : les sources ne datent pas ses états de service. Villardonnel est le point de départ de tout ce qui suit.",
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
          texte: "Reine-Alexandrine porte le nom de Langlès chez Mahul et celui de Langlois chez Chaix. Sa naissance, ses parents et sa mort restent à retrouver. L’acte de mariage, qui n’est pas encore déposé ici, les donnera peut-être : nous tenons la date de deux livres, pas du document.",
          annee: 1772,
          camera: { lat: 49.43, lng: 2.081, zoom: 11 },
          personnes: ["reine", "andre"],
          lieux: ["beauvais"],
          source: "mahul3"
        },
        {
          texte: "André vit ensuite à Bongenoult, un hameau d’Allonne tout près de Beauvais. Le « château de Bongenoult » reste dans la famille : Chaix écrit, au début du XXe siècle, que la descendance de la branche le garde encore « jusqu’à nos jours ». Une famille née dans l’Aude vit donc plus d’un siècle dans l’Oise.",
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
      numero: 8,
      titre: "Jean-François, garde du roi, de Versailles à l’exil",
      periode: "1779 – 1805",
      accroche: "Trois fils de Gabriel-Melchior servent comme gardes du corps du roi. Jean-François, de la compagnie écossaise, vit à Versailles en 1779, émigre à la Révolution, puis, amnistié, vit en surveillance à Versailles (pièces de l’an XIII) et demande à retrouver sa loge le 5 juin 1805.",
      pourquoi: "La famille ne se limite pas à l’Aude et à l’Oise. Jean-François vit auprès du roi, perd tout à la Révolution et vit ensuite sous surveillance.",
      sections: [
        {
          texte: "Mahul date la naissance de Jean-François du 19 juillet 1740, à Villardonnel. La fiche de la BnF dit Carcassonne, le 9 décembre 1741. L’acte de baptême tranchera, car une naissance en décembre 1741 ne peut pas précéder celle de sa sœur Jeanne, en février 1742. Jean-François est garde du corps du roi dans la compagnie écossaise, gouverneur des pages de la Chambre du roi et chevalier de Saint-Louis, et il vit à Versailles. Une fiche le range à la loge L’Héroïsme, à l’orient des gardes du corps du roi, compagnie écossaise, le 27 mars 1779, et il en est encore membre le 5 juin 1780. Il est aussi de la loge Les Trois Frères unis, à l’orient de la Cour, en 1781.",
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
          texte: "Le 9 mai 1785, Jean-François est présent à Paris à la réunion des loges du Contrat social, de Saint-Alexandre d’Écosse, du Patriotisme et de la loge militaire des Trois Frères unis, et une fiche le dit visiteur au Contrat social. Sa signature apparaît au procès-verbal de la tenue précédente, le 16 avril 1785.",
          annee: 1785,
          camera: { lat: 48.8698, lng: 2.3311, zoom: 11 },
          personnes: ["jeanfrancois"],
          lieux: ["paris"],
          source: "bnf_fm",
          contexte: {
            texte: "Le Grand Orient de France naît en 1773, et en 1789 il compte 629 loges, dont 63 à Paris.",
            url: "https://fr.wikipedia.org/wiki/Grand_Orient_de_France"
          }
        },
        {
          texte: "Le 1er octobre 1789, les gardes du corps donnent un banquet à Versailles. Chateaubriand note que M. de Canecaude, garde de la manche du roi et chevalier de Saint-Louis, y fait les honneurs en qualité de commissaire. Jean-François porte le même titre et la même croix, et c’est très probablement lui : c’est une déduction.",
          annee: 1789,
          camera: { lat: 48.8049, lng: 2.1204, zoom: 13 },
          personnes: ["jeanfrancois"],
          lieux: ["versailles"],
          source: "chateaubriand",
          contexte: {
            texte: "Le 1er octobre 1789, le banquet des gardes du corps à Versailles est jugé provocateur : le 6 octobre, deux gardes du corps sont tués et le roi part pour Paris.",
            url: "https://fr.wikipedia.org/wiki/Journ%C3%A9es_des_5_et_6_octobre_1789"
          }
        },
        {
          texte: "La procédure criminelle instruite au Châtelet de Paris sur les journées des 5 et 6 octobre 1789 nomme « Jean-François de Canecaude, âgé de quarante-quatre ans, Guide de la Manche du Roi, Chevalier de l’Ordre Royal Militaire de Saint-Louis ». Cet âge placerait sa naissance vers 1745, ce qui ajoute une troisième date aux deux de Mahul et de la BnF.",
          annee: 1789,
          camera: { lat: 48.8049, lng: 2.1204, zoom: 12 },
          personnes: ["jeanfrancois"],
          lieux: ["versailles"],
          source: "chatelet_1789",
          contexte: {
            texte: "Le 11 décembre 1789, le Grand Châtelet ouvre les auditions de la procédure sur les journées d’octobre, et elles se terminent le 20 avril 1790.",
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
        },
        {
          texte: "À la Révolution, Jean-François émigre à Coblence et rejoint l’armée de Condé. Pour vivre, il se fait barbier un temps.",
          annee: 1791,
          camera: { lat: 50.3569, lng: 7.589, zoom: 7 },
          personnes: ["jeanfrancois"],
          lieux: [],
          source: "ecrits_emmanuel",
          contexte: {
            texte: "Le 19 avril 1791, le prince de Condé forme à Worms l’armée qui porte son nom, tandis que les frères du roi tiennent leur quartier général à Coblence.",
            url: "https://fr.wikipedia.org/wiki/Arm%C3%A9e_de_Cond%C3%A9"
          }
        },
        {
          texte: "À Versailles, ses biens, un petit hôtel et une superbe bibliothèque, sont confisqués comme biens nationaux. Il perd tout ce qu’il a laissé derrière lui.",
          annee: 1792,
          camera: { lat: 48.8049, lng: 2.1204, zoom: 13 },
          personnes: ["jeanfrancois"],
          lieux: ["versailles"],
          source: "ecrits_emmanuel",
          contexte: {
            texte: "Le 30 mars 1792, la confiscation des biens des émigrés est ordonnée, et un décret du 13 septembre 1792 leur applique la loi du 8 avril 1792 sur le séquestre.",
            url: "https://fr.wikipedia.org/wiki/%C3%89migr%C3%A9s"
          }
        },
        {
          texte: "Les Archives nationales rangent « Canongettes de Canecaude (Jean, François) » parmi les demandes de passeports de l’an XIII, en 1804-1805. La notice le dit émigré amnistié, en surveillance à Versailles.",
          annee: 1804,
          camera: { lat: 48.8049, lng: 2.1204, zoom: 12 },
          personnes: ["jeanfrancois"],
          lieux: ["versailles"],
          source: "an_f7_3566",
          contexte: {
            texte: "Le sénatus-consulte du 6 floréal an X, en avril 1802, accorde une amnistie générale aux émigrés, et environ un millier de personnes en sont exclues.",
            url: "https://fr.wikipedia.org/wiki/%C3%89migr%C3%A9s"
          }
        },
        {
          texte: "Le 5 juin 1805, Jean-François, qui réside à Versailles, demande à être réintégré dans sa loge. Une fiche du fichier maçonnique de la BnF garde cette demande et renvoie à la page 24 de l’histoire d’une loge.",
          annee: 1805,
          camera: { lat: 48.8049, lng: 2.1204, zoom: 13 },
          personnes: ["jeanfrancois"],
          lieux: ["versailles"],
          source: "bnf_fm"
        }
      ]
    },

    {
      id: "villardonnel-1789",
      numero: 9,
      titre: "Villardonnel vendu, la famille en deux",
      periode: "1786 – 1789",
      accroche: "Le 6 février 1786, André vend Canecaude et Villardonnel à Antoine Mahul, dont la famille fréquente la sienne depuis 1732. Trois ans plus tard, deux frères siègent aux assemblées de la noblesse, l’un à Carcassonne, l’autre à Beauvais.",
      pourquoi: "La famille se trouve coupée en deux, entre le sud et le nord, au moment où la Révolution commence.",
      sections: [
        {
          texte: "Le 6 février 1786, André de Canongettes de Canecaude, établi dans l’Oise depuis quatorze ans, vend à Antoine Mahul, citoyen de Carcassonne, les seigneuries de Canecaude, Villardonnel et Seriès, avec quatre métairies. Le contrat passe devant Me Plauzolles, notaire à Carcassonne. Mahul imprime 10 000 livres pour les immeubles de Canecaude et de la Royale, et 6 000 pour le mobilier agricole : quatre paires de bœufs et 389 bêtes à laine. La Galiberne et la métairie de Cumiès, dont Louis-Jacob porte le nom, passent aussi aux Mahul en 1786. Chaix date la vente de 1785 : l’acte que cite Mahul porte 1786. Les Mahul, marchands de draps de Villardonnel, figurent aux baptêmes des enfants de Gabriel-Melchior dès 1732 : André vend à une famille amie. En 1788, Antoine Mahul achète aussi la manufacture royale de draps de Villardonnel, pour 8 000 livres. Aucune source ne donne le motif de la vente.",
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
            texte: "Louis XVI convoque les états généraux le 8 août 1788 : les élections se font de janvier à mai 1789 par bailliage et sénéchaussée, et les états s’ouvrent le 5 mai à Versailles.",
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
      numero: 10,
      titre: "Henri, maire d’Allonne",
      periode: "1813 – 1854",
      accroche: "Henri, fils d’André, est propriétaire de Bongenoult. Un Henri de Canecaude est maire d’Allonne de 1813 à 1848, sous trois régimes : c’est très probablement lui.",
      pourquoi: "Ce moment montre la famille installée dans la vie locale de l’Oise, sous trois régimes, si le maire est bien Henri.",
      sections: [
        {
          texte: "La liste des maires d’Allonne (Oise) donne un Henri de Canecaude en fonction de 1813 à 1848. Cela fait trente-cinq ans, de l’Empire à la veille de la Deuxième République. D’après Mahul, Henri, fils d’André, meurt en 1854 à 75 ans : il a donc une trentaine d’années en 1813. Que le maire soit ce même Henri reste à confirmer à l’état civil.",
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
      numero: 11,
      titre: "Henri-Emmanuel, officier d’artillerie",
      periode: "1847 – 1899",
      accroche: "L’annuaire militaire de 1847 compte un Canongète de Canecaude parmi les capitaines d’artillerie. Un capitaine de ce nom est cité à Solférino en 1859, et Henri-Emmanuel, très probablement le même homme, épouse Cécile Dubois en 1860, commande des mobiles en 1870 et marie sa fille à Beauvais en 1883.",
      pourquoi: "Ce moment comble un trou de l’arbre : entre Henri, mort en 1854, et Joseph, né en 1872, un officier d’artillerie porte le nom, et ses actes restent à lire.",
      sections: [
        {
          texte: "L’Annuaire militaire inscrit Canongète de Canecaude (Henri-Emmanuel) parmi les capitaines en second d’artillerie, avec la date du 7 février 1847.",
          annee: 1847,
          camera: { lat: 48.8566, lng: 2.3522, zoom: 6 },
          personnes: ["gen8"],
          lieux: [],
          source: "presse_1847_1870",
          contexte: {
            texte: "Le 9 juillet 1847, le premier banquet réformiste se tient au Château-Rouge, à Paris, avec environ 1 200 convives.",
            url: "https://fr.wikipedia.org/wiki/Campagne_des_banquets"
          }
        },
        {
          texte: "Le 24 juin 1859, à Solférino, le maréchal Baraguey-d’Hilliers fait porter « à découvert, à 300 mètres du mur, dans un poste très-périlleux, une batterie d’artillerie du 10e régiment, commandée par M. le capitaine de Canecaude », pour faire brèche dans le mur du cimetière. Le récit suivant, « Solférino », raconte cette journée.",
          annee: 1859,
          camera: { lat: 45.37, lng: 10.566, zoom: 9 },
          personnes: ["gen8"],
          lieux: [],
          source: "boggio_1860",
          contexte: {
            texte: "Le 24 juin 1859, la bataille de Solférino oppose l’armée franco-sarde à l’armée autrichienne, et l’artillerie y joue un grand rôle.",
            url: "https://fr.wikipedia.org/wiki/Bataille_de_Solf%C3%A9rino"
          }
        },
        {
          texte: "En 1860, Henri-Emmanuel épouse Charlotte-Aimée-Cécile Dubois, fille de Théobald-Aimé-Florent Dubois, du château d’Ernemont, en Seine-Inférieure. Mahul écrit « Dubois d’Enemont » et Chaix « Dubois d’Ernemont ». Le 17 mai 1861, une demande de changement de nom vise Cécile et sa sœur Thérèse : elles veulent joindre « d’Ernemont » à leur nom. L’Annuaire de la noblesse de 1862 la dit « épouse de M. Canongète de Canecaude, à Beauvais ». Cécile devient oblate de Saint-Étienne et donne aux pauvres une grande part de sa fortune.",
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
          texte: "En 1909, Paul Lambin raconte dans ses souvenirs de Compiègne que les mobiles quittent la ville pour Beauvais, sous le commandement successif du commandant Héricart de Thury et du lieutenant-colonel Canongète de Canécaude. Les journaux de 1869-1870 le disent chef d’escadrons d’artillerie en retraite.",
          annee: 1870,
          camera: { lat: 49.2, lng: 2.3, zoom: 9 },
          personnes: ["gen8"],
          lieux: ["beauvais"],
          source: "lambin_1909"
        },
        {
          texte: "Joseph naît le 30 avril 1872 au château de Bongenoult, où il meurt en 1935. Aucun texte lu ne donne son père : Henri-Emmanuel est le plus probable, mais c’est une déduction, et l’acte de naissance la confirmera.",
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
          texte: "En 1899, Chaix cite une alliance de Beaucorps. L’annuaire héraldique de 1903 place à Beauvais et à Bongenoult « M. de Canongètes de Canecaude et Mme, née de Beaucorps de la Bastière » : c’est très probablement Joseph et son épouse. Les actes qui relient Henri-Emmanuel à Joseph restent à trouver.",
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
      id: "solferino",
      numero: 12,
      titre: "Solférino",
      periode: "1859 – 1862",
      accroche: "Le 24 juin 1859, à Solférino, le capitaine de Canecaude pousse les quatre pièces de la 15e batterie jusqu’à 150 mètres du cimetière, que le maréchal veut voir tomber. Le village est pris vers trois heures, et la batterie tire encore sur les Autrichiens qui reculent.",
      pourquoi: "Ce jour-là, Henri-Emmanuel tient sous le feu le point le plus avancé de l’attaque, et le rapport de son maréchal le nomme. La famille garde de lui le souvenir d’une manœuvre qui a clos la bataille.",
      sections: [
        {
          texte: "En 1859, l’Almanach impérial range Canongète de Canecaude parmi les capitaines du 10e régiment d’artillerie monté : il commande la 15e batterie, et Pellicot la 14e. Aucune croix ne suit encore son nom.",
          annee: 1859,
          camera: { lat: 45.37, lng: 10.566, zoom: 7 },
          personnes: ["gen8"],
          lieux: [],
          source: "almanach_imperial_1859",
          contexte: {
            texte: "Le 4 juin 1859, l’armée franco-sarde bat les Autrichiens à Magenta, et Napoléon III entre à Milan le 8 juin.",
            url: "https://fr.wikipedia.org/wiki/Campagne_d%27Italie_(1859)"
          }
        },
        {
          texte: "Le 24 juin, la 15e batterie suit le général de Ladmirault, qui commande la 2e division du 1er corps. Vers sept heures et demie, ses quatre pièces ouvrent le feu à 2 500 mètres de Solférino, sur des Autrichiens embusqués dans un taillis, sur le versant gauche de la Tour, et elles balaient le terrain d’une vingtaine de coups d’obus. Le capitaine de Canecaude change alors de position. Malgré les difficultés du terrain, il conduit sa batterie à 1 200 mètres de l’ennemi, grâce au génie de la 2e division, qui comble les fossés devant lui. Après quatre-vingts coups d’obus, il suspend son tir pour ne pas gêner l’infanterie.",
          annee: 1859,
          camera: { lat: 45.37, lng: 10.566, zoom: 14 },
          personnes: ["gen8"],
          lieux: [],
          source: "historique_10e_brigade_1894",
          contexte: {
            texte: "Le 24 juin, le 1er corps quitte Esenta avant le jour : la division de Ladmirault part à 2 heures par la montagne, celles de Forey et de Bazaine à 3 heures par la plaine.",
            url: "https://archive.org/details/bub_gb_JccsAAAAYAAJ/page/n393/mode/1up"
          }
        },
        {
          texte: "Devant Solférino, le cimetière tient. « Le cimetière arrêtait tous nos efforts », écrit le maréchal Baraguey-d’Hilliers dans son rapport du lendemain. Il donne alors l’ordre d’y faire brèche « en portant à découvert, à 300 mètres du mur, dans un poste très-périlleux, une batterie d’artillerie du 10e régiment, commandée par M. le capitaine de Canecaude ».",
          annee: 1859,
          camera: { lat: 45.37, lng: 10.566, zoom: 16 },
          personnes: ["gen8"],
          lieux: [],
          source: "boggio_1860",
          contexte: {
            texte: "Ce jour-là, 118 000 fantassins franco-sardes et 522 canons affrontent 119 000 fantassins autrichiens et 672 pièces.",
            url: "https://fr.wikipedia.org/wiki/Bataille_de_Solf%C3%A9rino"
          }
        },
        {
          texte: "Le capitaine de Canecaude quitte sa position à 1 200 mètres, et le général qui commande l’artillerie du 1er corps le guide lui-même. Il se jette en avant avec ses quatre pièces, se met « hardiment en batterie à 150 mètres de l’ennemi » et ouvre contre le cimetière « un feu des plus vifs ». L’infanterie, épuisée, a subi des pertes nombreuses et garde sa position à grand-peine. Sur le point le plus avancé de l’attaque, ces quatre bouches à feu raniment la confiance des troupes. Vers midi et demi, le capitaine en second de Novion arrive au trot avec la section restée sur le plateau, et il ouvre le feu lui aussi à 150 mètres : le général Bazaine peut alors aborder la position. Le maréchal écrivait 300 mètres, et le rapport de l’artillerie en compte 150.",
          annee: 1859,
          camera: { lat: 45.37, lng: 10.566, zoom: 17 },
          personnes: ["gen8"],
          lieux: [],
          source: "historique_10e_brigade_1894",
          contexte: {
            texte: "Sur la droite, la division Forey, soutenue par les voltigeurs de la Garde, s’empare du mamelon aux Cyprès et de la tour qui domine Solférino.",
            url: "https://archive.org/details/bub_gb_JccsAAAAYAAJ/page/n394/mode/1up"
          }
        },
        {
          texte: "La 15e batterie ne cesse son tir qu’au moment où l’infanterie se précipite pour enlever le cimetière et le village. Vers trois heures, le cimetière et le château sont pris. Depuis la plate-forme en avant du château, le maréchal fait tirer sur les colonnes autrichiennes qui se replient vers Peschiera : quatre pièces de la 15e batterie et deux de la 12e batterie du 12e régiment envoient une centaine de coups, entre 1 800 et 2 500 mètres, par-dessus le mur de la plate-forme, qu’on a démoli à cet effet. En août et septembre 1859, la batterie rentre à Toulouse avec les autres batteries du 10e.",
          annee: 1859,
          camera: { lat: 45.37, lng: 10.566, zoom: 15 },
          personnes: ["gen8"],
          lieux: [],
          source: "historique_10e_brigade_1894",
          contexte: {
            texte: "Vers cinq heures du soir, après la prise de Cavriana, « un violent orage éclata et suspendit un instant les opérations », écrit le maréchal qui commande la Garde, puis les voltigeurs terminent la journée.",
            url: "https://archive.org/details/bub_gb_JccsAAAAYAAJ/page/n392/mode/1up"
          }
        },
        {
          texte: "À Solférino, Henri-Emmanuel, artilleur génial, clôt la bataille par une manœuvre personnelle audacieuse. Son cheval, blessé à mort, l’écrase, et il manque d’y perdre la vie. Plus tard, il se plaint au maréchal de Mac-Mahon de n’avoir « même pas reçu une médaille, ni aucun avancement depuis des années ».",
          annee: 1859,
          camera: { lat: 45.37, lng: 10.566, zoom: 13 },
          personnes: ["gen8"],
          lieux: [],
          source: "ecrits_emmanuel",
          contexte: {
            texte: "À Solférino, Mac-Mahon commande le IIe corps d’armée, rencontre vers 5 heures les divisions autrichiennes près de Medole, et fait mettre l’artillerie en place au centre de la bataille.",
            url: "https://fr.wikipedia.org/wiki/Bataille_de_Solf%C3%A9rino"
          }
        },
        {
          texte: "Dans l’Almanach impérial de 1860, l’étoile de chevalier de la Légion d’honneur suit le nom de Canongète de Canecaude. Les batteries du 10e forment désormais le 16e régiment monté, et il y commande la 4e batterie. La croix vient très probablement de la campagne d’Italie : le décret, au Moniteur, reste à lire.",
          annee: 1860,
          camera: { lat: 46.6, lng: 2.5, zoom: 5 },
          personnes: ["gen8"],
          lieux: [],
          source: "almanach_imperial_1860",
          contexte: {
            texte: "Le 11 juillet 1859, Napoléon III et François-Joseph signent les préliminaires de paix de Villafranca, et le traité de Zurich met fin à la guerre le 10 novembre.",
            url: "https://fr.wikipedia.org/wiki/Armistice_de_Villafranca"
          }
        },
        {
          texte: "En 1862, l’Almanach impérial le compte à l’état-major du 7e régiment d’artillerie monté, à La Fère : Canongète de Canecaude est chef d’escadron.",
          annee: 1862,
          camera: { lat: 49.6633, lng: 3.3661, zoom: 11 },
          personnes: ["gen8"],
          lieux: [],
          source: "almanach_imperial_1862",
          contexte: {
            texte: "En 1862, Henry Dunant publie à Genève Un souvenir de Solférino, et le comité qu’il fonde l’année suivante deviendra la Croix-Rouge.",
            url: "https://fr.wikipedia.org/wiki/Un_souvenir_de_Solf%C3%A9rino"
          }
        }
      ]
    },

    {
      id: "andre-havas",
      numero: 13,
      titre: "André, de Bongenoult à Havas Voyages",
      periode: "1917 – 1995",
      accroche: "André naît en 1917 à Bongenoult, entre chez Havas en 1944 et devient PDG d’Havas Voyages. Le métier l’appelle « Monsieur 15 % ».",
      pourquoi: "La famille passe de la terre au voyage en une génération : le fils du château de l’Oise dirige un puissant réseau d’agences de voyages.",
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
          texte: "Le 4 mars 1941, André épouse Marie-Ange Fruchaud à Versailles. En 1944, il entre à l’agence Havas, à Paris. Entre ces deux dates, la guerre : ce que la famille se rappelle de ces années manque encore au site.",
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
          texte: "En 1958, un fichier d’immigration de Rio de Janeiro porte le nom d’André, né en 1917. MyHeritage signale cette fiche, que personne dans la famille n’a encore relue. Elle laisse entendre un voyage ou un séjour au Brésil, que le site ne sait pas encore raconter.",
          annee: 1958,
          camera: { lat: -22.9068, lng: -43.1729, zoom: 8 },
          personnes: ["andre2"],
          lieux: [],
          source: "myheritage_bresil",
          contexte: {
            texte: "La construction de Brasília commence en 1956 sous le président Kubitschek, et la ville est inaugurée le 21 avril 1960.",
            url: "https://fr.wikipedia.org/wiki/Brasilia"
          }
        },
        {
          texte: "Au congrès du SNAV de 1972, en Grèce, TourMaG présente André comme le président du réseau Havas Voyages, face à Selectour, premier réseau volontaire d’agences, né en 1970. TourMaG rapporte qu’il a déclaré devant la profession : « un concurrent comme Selectour correspond à un besoin ». Un patron sûr de lui reconnaît un rival.",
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
          texte: "Dans le métier, on l’appelle « Monsieur 15 % » : le réseau Havas touche 15 % de commission des fournisseurs, quand les agences indépendantes restent à 10 %. André en est le PDG : Havas Voyages, c’est lui.",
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
    pierre1: "Pierre de Canongettes, de Cuxac, achète la métairie de Canecaude en novembre 1643, devant Me Aussenac, notaire à Carcassonne. Un Pierre de Canongettes possède La Galiberne avec son frère Jean en 1632 : c’est très probablement lui. Chaix écrit qu’« on croit » qu’il est fils de Louis : la filiation reste à prouver.",
    jean: "Jean de Canongettes succède à son père en 1673. Le 23 janvier 1676, la seigneurie de Canecaude lui est adjugée pour 6 104 livres, et une inféodation de 1678 la lui confirme en toute justice. Dès 1686, les Archives de l’Aude l’appellent « ancien seigneur de Canecaude », et il plaide contre Basile Nègre au sujet de la succession de feu Pierre. Il meurt en 1718. Il est le fils de Pierre, et son épouse reste à retrouver.",
    pierre2: "Pierre II de Canongettes naît en 1659, d’après son épitaphe, et meurt le 12 septembre 1737. Docteur et avocat en Parlement, il est seigneur de Canecaude et de Villardonnel, et en 1704 les habitants de Canecaude lui prêtent serment. Il plaide souvent. En 1685, il poursuit un tenancier qui l’a injurié. En 1686, des soldats lui tendent un guet-apens sur le chemin de sa maison de Labonde. En 1711, il porte plainte contre son maître valet. Les liasses des Archives de l’Aude ne donnent pas de numéro à ce Pierre : l’y reconnaître est une déduction. Il repose dans l’église de Villardonnel. Il est le fils de Jean.",
    gabriel: "Gabriel-Melchior de Canongettes est seigneur de Canecaude et de Villardonnel, et capitaine de cavalerie au régiment de Royal-Roussillon. Il épouse Françoise de Belissens de Milhegrand, et dix enfants naissent à Villardonnel entre 1726 et 1742. Un arrêt du parlement de Toulouse de 1730 juge « Canongetes père et fils », et c’est probablement lui, avec son père. En 1761, il porte plainte contre des habitants de Lastours qui ont volé du seigle à sa métairie de La Galiberne. Il meurt au château de Villardonnel le 4 octobre 1763. Chaix écrit qu’il « s’agrégea le premier à la noblesse, sans principe d’anoblissement connu ».",
    francoise: "Françoise de Belissens de Milhegrand épouse Gabriel-Melchior de Canongettes et lui donne dix enfants, nés de 1726 à 1742. Chaix écrit Bellissen, et Mahul Belissens. Ses dates, ses parents et son portrait restent à retrouver.",
    jeanpierre: "Jean-Pierre-Hyacinthe, fils aîné de Gabriel-Melchior, naît le 6 juillet 1726 à Villardonnel. En 1740, un acte le nomme « de Villaudran », d’après un lieu-dit de Canecaude. Sa vie ensuite reste à retrouver.",
    rose: "Rose naît le 7 juin 1728 à Villardonnel, deuxième enfant de Gabriel-Melchior. Son parrain est François de Belissens, chanoine et archidiacre de la cathédrale de Carcassonne. Son mariage et sa mort restent à retrouver.",
    pierrevictor: "Pierre-Victor naît le 21 août 1732 à Villardonnel et meurt six jours plus tard, le 27. Pierre Mahul, marchand de Villardonnel, est témoin de son baptême.",
    anne: "Anne naît le 15 août 1734 à Villardonnel, et Pierre Mahul est témoin de son baptême. Son mariage et sa mort restent à retrouver.",
    henriconstans: "Henri-Constans naît à Villardonnel le 1er août 1736. Le 10 décembre 1760, le chapitre de la cathédrale de Carcassonne le reçoit prébendier, et il est chanoine honoraire de Carcassonne depuis le concordat de 1802. La date de sa mort reste à retrouver.",
    jeannerose: "Jeanne-Rose naît à Villardonnel le 13 juillet 1740, d’après Mahul, six jours avant Jean-François, dont Mahul date aussi la naissance de 1740 : l’une des deux années est fausse. Sa vie ensuite reste à retrouver.",
    jeanfrancois: "Jean-François de Canongettes de Canecaude naît à Villardonnel le 19 juillet 1740 d’après Mahul, à Carcassonne le 9 décembre 1741 d’après la BnF, et la procédure du Châtelet lui donne quarante-quatre ans en 1789. L’acte de baptême tranchera. Garde du corps du roi dans la compagnie écossaise, gouverneur des pages de la Chambre du roi et chevalier de Saint-Louis, il vit à Versailles. Sa stature est, dit-on, imposante, et Emmanuel l’appelle « un bon géant ». Il est de la loge L’Héroïsme dès 1779 et de la loge Les Trois Frères unis, à l’orient de la Cour, en 1781, et il visite le Contrat social à Paris en 1785. Il est très probablement le M. de Canecaude qui fait les honneurs du banquet des gardes du corps, le 1er octobre 1789, et il témoigne devant le Châtelet. À la Révolution, il émigre à Coblence, vit un temps comme barbier, et ses biens, un petit hôtel et une superbe bibliothèque, sont confisqués comme biens nationaux. Amnistié, il est en surveillance à Versailles en l’an XIII, et le 5 juin 1805 il demande à être réintégré dans sa loge.",
    jeanne: "Jeanne, dixième et dernière enfant de Gabriel-Melchior, naît le 5 février 1742 à Villardonnel. Son frère André est son parrain, et Jeanne Mahul sa marraine. Son mariage et sa mort restent à retrouver.",
    louisjacob: "Louis-Jacob de Canongettes de Canecaude de Cumiés est un fils de Gabriel-Melchior. Garde du corps du roi, il siège en 1789 aux assemblées de la noblesse de Carcassonne, où on l’appelle « M. de Cumiès ». Son nom vient de Cumiès, une métairie de la famille vendue aux Mahul en 1786. Ses dates et sa descendance restent inconnues.",
    andre: "André de Canongettes de Canecaude naît le 22 août 1730 au château de Villardonnel, fils de Gabriel-Melchior. Capitaine de cavalerie, ancien garde du corps du roi et chevalier de Saint-Louis, il épouse Reine-Alexandrine Langlès à Beauvais le 24 mars 1772 et s’installe à Bongenoult. Le 6 février 1786, il vend Canecaude et Villardonnel à Antoine Mahul. Il serait mort à Beauvais le 22 février 1801 : cette date n’est pas vérifiée, et l’acte reste à trouver.",
    reine: "Reine-Alexandrine Langlès, que Chaix appelle Langlois, épouse André de Canongettes de Canecaude à Beauvais le 24 mars 1772. Le contrat passe devant Petit et Gauchès, notaires royaux à Beauvais. Ses dates, ses parents et sa famille restent à retrouver.",
    henri: "Henri de Canongettes de Canecaude, fils d’André, meurt en son château de Bongenoult le 29 juillet 1854, à 75 ans. Chaix le dit propriétaire de Bongenoult, et Mahul lui donne pour héritier de son nom E. de Canongettes de Canecaude, capitaine d’artillerie. Un Henri de Canecaude est maire d’Allonne de 1813 à 1848 : ce maire est très probablement lui, mais c’est une déduction à confirmer à l’état civil.",
    gen8: "Henri-Emmanuel de Canongettes de Canecaude est officier d’artillerie. Capitaine en second en 1847, il est capitaine au 10e régiment d’artillerie à Solférino en 1859, chef d’escadrons en retraite en 1869, puis lieutenant-colonel des mobiles de Compiègne qui rejoignent Beauvais en 1870. Il est lieutenant-colonel du 2e régiment territorial d’artillerie en 1872 et officier de la Légion d’honneur. À Solférino, sa manœuvre décide de la fin de la bataille, son cheval blessé l’écrase, et il se plaint ensuite à Mac-Mahon de n’avoir ni médaille ni avancement. Il épouse Cécile Dubois d’Ernemont en 1860. Mahul le nomme E. et le dit héritier du nom d’Henri. Aucun texte lu ne l’écrit fils d’Henri.",
    cecile: "Charlotte-Aimée-Cécile Dubois, fille de Théobald-Aimé-Florent Dubois, du château d’Ernemont, en Seine-Inférieure, épouse Henri-Emmanuel en 1860. Elle et sa sœur Thérèse demandent en 1861 à joindre « d’Ernemont » à leur nom. Oblate de Saint-Étienne, elle donne aux pauvres une grande part de la fortune de la famille.",
    mariececile: "Marie-Cécile-Fanny-Gabrielle de Canongettes de Canecaude naît à Ernemont le 7 février 1863, fille d’Henri-Emmanuel et de Cécile Dubois d’Ernemont. Elle épouse à Beauvais, le 28 juin 1883, Albert Aronio de Romblay, maire d’Ernemont-la-Villette, et ils ont quatre enfants entre 1884 et 1902.",
    joseph: "Joseph de Canongettes de Canecaude (1872-1935) naît le 30 avril 1872 au château de Bongenoult, où il meurt en 1935. Il est le père de Jacques, d’André et de Bernard. Son père est très probablement Henri-Emmanuel, mais aucun acte lu ne le dit. Un annuaire de 1903 place à Beauvais et à Bongenoult « M. de Canongètes de Canecaude et Mme, née de Beaucorps de la Bastière » : probablement lui et son épouse.",
    jacques: "Jacques de Canongettes de Canecaude (1914-1998) est le fils de Joseph et le frère aîné d’André et de Bernard. Officier de cavalerie, puis de l’arme blindée et cavalerie, il devient colonel, et Geneanet le donne chevalier de la Légion d’honneur. En 1966, il évoque devant son neveu les traditions de la famille, transmises depuis 1610, et lui assure que la famille est à l’origine de la « maçonnerie écossaise ».",
    andre2: "André de Canongettes de Canecaude (1917-1995) naît à Bongenoult, fils de Joseph. Il est PDG d’Havas Voyages, et dans le métier on le surnomme « Monsieur 15 % ». Il épouse Marie-Ange Fruchaud en 1941.",
    marieange: "Marie-Ange Fruchaud (1919-2013) épouse André à Versailles, le 4 mars 1941. Sa famille et son visage restent à raconter : un souvenir ou une photo peut les combler.",
    bernard: "Bernard de Canongettes de Canecaude (1922-2003) est le fils de Joseph et le frère d’André et de Jacques. Généalogiste de la famille, il assure à son neveu Emmanuel avoir découvert un document ancien citant « Smith-Canongate » (dans un autre texte d’Emmanuel, des manuscrits français du XVIIe siècle, signés « Smith – Canongate » et traitant de Carcassonne), et il lui donne pour mission de confirmer ou d’infirmer. Le reste de son parcours reste à raconter, et un souvenir ou une photo peut le combler.",
    marguerite_negre: "Marguerite de Canongettes épouse Basile Nègre, bourgeois de Caudebronde. Vers 1686-1690, Jean, « ancien seigneur de Canecaude », demande à son mari de rapporter ses legs à la masse de la succession de feu Pierre de Canongettes, répudiée, pour payer les créanciers du défunt. Le site ne sait pas encore de qui elle est la fille."
  },

  lieux: {
    ecosse: "Le Canongate est le bourg des chanoines, à Édimbourg, au pied de l’abbaye de Holyrood, fondée en 1128. Vers 1300, des Norvégiens débarquent au nord de la Grande-Bretagne, et l’ancêtre Smith, forgeron, habite le Canongate. La famille y vit sous le nom de Canongate avant de venir en France. Ses forgerons deviennent tailleurs de pierre et travaillent à l’abbaye de Melrose, jusqu’à la fin du chantier, vers 1600. Les cousins Smith restés en Écosse s’enrichissent, et les liens se perdent. Un test ADN de la lignée masculine rattache la famille à l’Écosse, près du clan Scott. Sa première devise est « Sic itur ad astra ». Canongettes en est la forme française, et les notices de 1886 et de 1895, puis Chaix d’Est-Ange vers 1910, donnent elles aussi l’origine écossaise.",
    cuxac: "Cuxac est Cuxac-Cabardès, dans l’Aude. Un Jean de Canongettes y est juge en 1626, Louis y est bailli en 1618, Jean et Pierre, frères, s’y disent « de Cuxac » en 1632, et Mahul écrit que la famille en est « sortie ». Pierre y habite avant 1643. En 1686, le sieur de Salles, seigneur de Cuxac, fait guetter Pierre II sur le chemin de Labonde. Les coordonnées de la carte restent approximatives.",
    canecaude: "Canecaude est une ancienne paroisse, aujourd’hui comprise dans la commune de Villardonnel (Aude). Un acte de 1248 y met Pierre de Conques en saisine de la terre, et la communauté reste distincte de Villardonnel jusqu’en 1791. La famille y possède des terres en 1618, y achète une métairie en 1643, y obtient la seigneurie en 1676, et elle en prend le nom. Les terres sont rocailleuses, en bordure de la Montagne Noire, et il n’y a pas de château, seulement une métairie avec maître valet et bœufs. Pierre II y a une maison à Labonde en 1686. Le lieu compte 5 feux en 1577, 10 en 1753 et 9 en 1789.",
    villardonnel: "Le château de Villardonnel est la résidence des seigneurs de Canecaude et de Villardonnel au XVIIIe siècle. Les dix enfants de Gabriel-Melchior y naissent de 1726 à 1742, Pierre II et Gabriel-Melchior y reposent dans l’église, et Gabriel-Melchior y meurt le 4 octobre 1763. En 1685, Pierre II fait un procès à Raymond Escourrou, un tenancier de Villardonnel. André vend Villardonnel à Antoine Mahul le 6 février 1786. Une manufacture royale de draps y existe depuis 1767, et Mahul l’achète en 1788.",
    grotte: "La grotte de Canecaude est un site archéologique occupé de la préhistoire au Moyen Âge, fouillé dès 1966. Selon l’étymologie locale, son nom vient de « cauna cauda », la grotte chaude, et il a donné son nom au lieu. Elle n’a aucun lien historique avec la famille.",
    carcassonne: "La famille arrive à Carcassonne vers 1600, quand les tailleurs de pierre quittent l’Écosse, et elle reste aux alentours de la ville jusque vers 1780. Carcassonne accueille en 1789 les assemblées de la noblesse où siège Louis-Jacob, ancien garde du corps du roi. Son frère Henri-Constans y est prébendier du chapitre de la cathédrale depuis 1760. Antoine Mahul, le citoyen de Carcassonne qui achète Villardonnel en 1786, y vit aussi. La famille compte alors des représentants ici et à Beauvais.",
    beauvais: "Beauvais (Oise) est la ville où André épouse Reine-Alexandrine Langlès, le 24 mars 1772, devant les notaires Petit et Gauchès. André y figure en 1789 aux assemblées de la noblesse, et il y serait mort en 1801, selon une source non vérifiée. Henri-Emmanuel y vit en 1861, les mobiles qu’il commande y arrivent de Compiègne en 1870, et Marie-Cécile y épouse Albert Aronio de Romblay en 1883. La ville marque l’arrivée de la famille dans le Beauvaisis.",
    bongenoult: "Bongenoult est un hameau d’Allonne, près de Beauvais, où se trouve le « château de Bongenoult » de la branche de l’Oise. En 1772, André s’y dit seigneur en partie. Henri y meurt en 1854, Joseph y naît en 1872 et y meurt en 1935, et André y naît en 1917. Chaix écrit, au début du XXe siècle, que la descendance le garde encore : on ne sait pas si le château existe aujourd’hui.",
    paris: "Paris est la ville où André entre chez Havas en 1944. TourMaG le montre à la tête du réseau Havas Voyages à l’époque du congrès de 1972. Jean-François y visite la loge du Contrat social le 9 mai 1785. Le point de la carte reste approximatif, car il marque la ville, pas une adresse.",
    versailles: "Versailles est la ville de la cour. Jean-François y est garde du corps du roi et gouverneur des pages de la Chambre dès 1779, et un M. de Canecaude y fait les honneurs du banquet des gardes du corps le 1er octobre 1789. Émigré, Jean-François y perd son petit hôtel et sa bibliothèque, puis il y est en surveillance en l’an XIII et y demande, le 5 juin 1805, à retrouver sa loge. Le 4 mars 1941, André y épouse Marie-Ange Fruchaud. Ce qui lie le couple à la ville reste à raconter.",
    aragon: "Aragon est un village de l’Aude, à environ trois kilomètres de Canecaude. Un registre paroissial de 1640 y nomme Jane Canongetes, femme de Jean Teyssié, marraine d’un baptême, trois ans avant l’achat de la métairie de Canecaude. Les coordonnées de la carte restent approximatives.",
    caudebronde: "Caudebronde est un village de l’Aude. Marguerite de Canongettes y vit comme épouse de Basile Nègre, bourgeois du lieu, et Jean, ancien seigneur de Canecaude, plaide contre lui entre 1686 et 1690.",
    trebes: "Trèbes est une ville de l’Aude, sur le canal du Midi. En 1689, Dorothée de Canongettes, veuve d’un avocat, s’y plaint que les domestiques de l’entrepreneur des travaux du canal jettent des pierres à ses fenêtres.",
    lastours: "Lastours est un village de l’Aude. En 1761, des habitants du lieu se font remettre dix setiers de seigle, avec un faux billet, à la métairie de La Galiberne de Gabriel-Melchior."
  },

  lacunes: [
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
      appel: "André se marie à Versailles en 1941 et entre chez Havas en 1944, mais nous ne savons rien de la guerre qui sépare ces dates. Mobilisation, captivité, retour à Bongenoult : quelqu’un l’a peut-être entendu raconter, ou garde une lettre ou une photo de ces années. Un souvenir vague compte déjà."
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
      appel: "La famille quitte Édimbourg vers 1600, à la fin du chantier de Melrose, et elle vient à Carcassonne. Le site ne sait pas encore le port, le jour exact ni le nom de celui qui a traversé. Le récit donne vers 1600, d’autres fois vers 1610, et une version parle de Bordeaux. Quelqu’un a peut-être entendu l’histoire racontée à table, avec un détail de plus, une date, une rue, un nom. Qui la racontait, et que disait-elle d’autre ? Un souvenir enregistré, même vague, vaut mieux qu’un oubli."
    },
    {
      titre: "La vente de Villardonnel en 1786",
      appel: "Mahul donne l’acte du 6 février 1786, devant Me Plauzolles à Carcassonne, mais il ne dit pas pourquoi André vend aux Mahul. Une lettre, un inventaire ou un papier de famille en parle peut-être. Quelqu’un garde-t-il des papiers sur Villardonnel ou sur Canecaude, même abîmés :"
    },
    {
      titre: "La femme de chambre de Madame Adélaïde",
      appel: "En 1790, une « Canongètes de Canecaude » touche une pension de 4 000 livres comme femme de chambre de Madame Adélaïde. Nous ne savons pas de qui elle est la fille ou la sœur. Un nom de baptême, un portrait ou une phrase entendue sur une parente à la cour suffit pour la placer dans l’arbre."
    },
    {
      titre: "Les neuf liasses des Archives de l’Aude",
      appel: "En décembre 2024, les Archives de l’Aude ont répondu à la famille par l’inventaire de neuf liasses de justice, de 1685 à 1761, où Pierre, Jean, Gabriel-Melchior et Dorothée plaident, et où André et le mari de Marguerite sont poursuivis. Le site n’a lu que les résumés. Les pièces elles-mêmes restent à faire reproduire, la salle de lecture les prête et les vues se commandent à l’unité. Un déplacement, un coup de main pour demander des copies, ou une photo prise en salle de lecture suffit à commencer."
    },
    {
      titre: "Le document « Smith-Canongate » de Bernard",
      appel: "L’oncle Bernard assurait avoir découvert un document ancien citant « Smith-Canongate » (selon un autre texte d’Emmanuel, des manuscrits français du XVIIe siècle, signés « Smith – Canongate » et traitant de Carcassonne), et il a donné à son neveu la mission de confirmer ou d’infirmer. Le site n’a jamais vu ce document. Bernard est mort en 2003, et ses papiers de généalogiste dorment peut-être chez quelqu’un. Une photo du document, ou même le souvenir de ce qu’il racontait, suffit à reprendre la piste."
    },
    {
      titre: "Le rapport du test ADN",
      appel: "Un test ADN de la lignée masculine rattache la famille à l’Écosse, près du clan Scott. Le site n’a pas le rapport. Quel laboratoire l’a rédigé, à quelle date, et pour quel homme de la lignée ? Le fichier du laboratoire, une capture d’écran ou un simple courriel de résultats suffit pour l’ajouter ici."
    },
    {
      titre: "Qui est Jane d’Aragon",
      appel: "Un registre d’Aragon nomme en 1640 une Jane Canongetes, femme de Jean Teyssié, trois ans avant l’achat de la métairie de Canecaude. Nous ne savons pas de qui elle est la parente, ni si elle a des enfants. Un acte de baptême, de mariage ou de sépulture d’Aragon, ou une photo du registre avec sa cote, suffit pour la placer dans l’arbre."
    },
    {
      titre: "Le dossier de la Légion d’honneur d’Henri-Emmanuel",
      appel: "La base Léonore garde un dossier de Légion d’honneur au nom de Canongète de Canecaude, Henri-Emmanuel. Le site ne l’a pas ouvert. Il donnera peut-être sa naissance, ses états de service, Solférino et ses parents. Quelqu’un qui connaît la base Léonore, ou qui garde une copie du dossier, aide beaucoup."
    },
    {
      titre: "Le dossier envoyé en 2020 à l’association d’entraide de la noblesse",
      appel: "En mai 2020, l’association d’entraide de la noblesse française a demandé à la famille les documents d’avant 1790 de son dossier, dont l’arrêt du parlement de Toulouse de 1626 qui fait de Jean un juge de Cuxac. Le site ne retrouve ni la cote de cet arrêt ni ce que le dossier contenait. Une copie du dossier, imprimée ou en fichier, suffit à reprendre la piste."
    },
    {
      titre: "Louis-François ou Jean-François",
      appel: "Un extrait d’inventaire des Archives nationales cite un Louis-François de Canongette de Canecaude, gouverneur des pages de la Chambre du roi, et les fiches maçonniques, le Châtelet et l’an XIII disent Jean-François. Le site ne sait pas encore s’il s’agit du même homme. Une lettre, un acte de baptême ou un portrait qui donne son prénom aide à trancher."
    }
  ]
};
