// Données de démonstration de la maquette Canongate.
// Faits historiques repris de research/famille-sources.md (source principale : Chaix d'Est-Ange, t. 8, p. 202-203).
// statut : "fait" (lu dans une source), "deduction" (lecture à valider), "non_verifie" (source primaire non ouverte), "legende" (tradition familiale).
// Aucune personne vivante nommée au-delà d'un prénom ; les nœuds récents sont des emplacements à compléter.

window.CANON_DATA = {
  sources: {
    chaix: { label: "Chaix d'Est-Ange, Dictionnaire des familles françaises, t. 8, p. 202-203", url: "https://archive.org/details/dictionnairedesf08chai" },
    wiki_villardonnel: { label: "Wikipédia, Villardonnel", url: "https://fr.wikipedia.org/wiki/Villardonnel" },
    wiki_allonne: { label: "Wikipédia, Allonne (Oise)", url: "https://fr.wikipedia.org/wiki/Allonne_(Oise)" },
    geneanet: { label: "Geneanet (résumé de recherche, page non ouverte)", url: null },
    man8rove: { label: "man8rove (résumé de recherche, page non ouverte)", url: "https://man8rove.com/fr/profile/iaoaabmoa-andre-canongettes-de-canecaude" },
    megalithic: { label: "Megalithic Portal, Grotte de Canecaude", url: "https://www.megalithic.co.uk/article.php?sid=44517" },
    tourmag_demonchy: { label: "TourMaG, « Philippe Demonchy : itinéraire d'un professionnel gâté… mais talentueux ! », 12 juin 2012", url: "https://www.tourmag.com/Philippe-Demonchy-itineraire-d-un-professionnel-gate-mais-talentueux-_a52353_2.html" },
    tourmag_havas: { label: "TourMaG, « Havas Voyages, le parcours tortueux d'une marque emblématique », 15 septembre 2015 (contexte, ne cite pas André)", url: "https://www.tourmag.com/I-Havas-Voyages-le-parcours-tortueux-d-une-marque-emblematique_a75856.html" },
    wiki_canongate: { label: "Wikipédia, Canongate", url: "https://fr.wikipedia.org/wiki/Canongate" },
    tourmag_selectour: { label: "TourMaG, « Selectour devient en 1970 le premier réseau volontaire d'agences de voyages »", url: "https://www.tourmag.com/I-Selectour-devient-en-1970-le-premier-reseau-volontaire-d-agences-de-voyages_a78588.html" },
    geneanet_wikifrat: { label: "Geneanet, arbre « wikifrat » (page bloquée aux robots, lue en extrait)", url: "https://gw.geneanet.org/wikifrat?lang=fr&n=de+canongettes+de+canecaude&p=andre" },
    haberbusch_r101: { label: "Haberbusch, « La chute du géant R-101 », Histoire et Patrimoine des Gendarmes, 2013", url: "https://www.force-publique.net/wp-content/uploads/2023/10/7-RHPG8-La-chute-du-geant-R-101-le-5-octobre-1930-HABERBUSCH.pdf" },
    temoignage_oscar: { label: "Témoignage d'Oscar, 3 décembre 2026", url: null },
    mahul: { label: "Mahul, Cartulaire de l'ancien diocèse de Carcassonne", url: "https://archive.org/details/bub_gb_5hhDAAAAcAAJ" }
  },

  persons: [
    { id: "louis", prenom: "Louis", nom: "de Canongettes", sexe: "M", generation: 1,
      naissance: null, deces: null, actif: { annee: 1618 },
      fonction: "Bailli de Cuxac, possessionné dans la paroisse de Canecaude",
      parents: [], conjoints: [], statut: "fait", sources: ["chaix"],
      inconnus: ["Dates de naissance et de décès", "Épouse", "Origine avant 1618 (légende écossaise)"] },

    { id: "pierre1", prenom: "Pierre", nom: "de Canongettes", sexe: "M", generation: 2,
      naissance: null, deces: null, actif: { annee: 1643 },
      fonction: "Achète la métairie de Canecaude en novembre 1643",
      parents: ["louis"], parentStatut: "deduction", conjoints: [], statut: "fait", sources: ["chaix"],
      note: "Chaix écrit qu'« on croit » qu'il est fils de Louis : filiation incertaine.",
      inconnus: ["Dates", "Épouse", "Filiation avec Louis à confirmer"] },

    { id: "jean", prenom: "Jean", nom: "de Canongettes", sexe: "M", generation: 3,
      naissance: null, deces: null, actif: { annee: 1676 },
      fonction: "Seigneur de Canecaude (achat de la seigneurie en janvier 1676)",
      parents: ["pierre1"], conjoints: [], statut: "fait", sources: ["chaix"],
      inconnus: ["Dates", "Épouse"] },

    { id: "pierre2", prenom: "Pierre", nom: "de Canongettes", sexe: "M", generation: 4,
      naissance: { annee: 1650, statut: "non_verifie" }, deces: { annee: 1737, statut: "fait" },
      fonction: "Seigneur de Canecaude et de Villardonnel, docteur et avocat en Parlement",
      parents: ["jean"], conjoints: [], statut: "fait", sources: ["chaix", "geneanet"],
      inconnus: ["Lieu de naissance", "Épouse"] },

    { id: "gabriel", prenom: "Gabriel-Melchior", nom: "de Canongettes", sexe: "M", generation: 5,
      naissance: null, deces: { annee: 1763, lieu: "villardonnel", statut: "fait" },
      fonction: "Seigneur de Canecaude et de Villardonnel, capitaine de cavalerie au régiment de Royal-Roussillon",
      parents: ["pierre2"], conjoints: ["francoise"], statut: "fait", sources: ["chaix"],
      inconnus: ["Date de naissance", "Date du mariage"] },

    { id: "francoise", prenom: "Françoise", nom: "de Bellissen de Milhegrand", sexe: "F", generation: 5,
      naissance: null, deces: null, parents: [], conjoints: ["gabriel"], statut: "fait", sources: ["chaix"],
      inconnus: ["Dates", "Parents", "Portrait"] },

    { id: "louisjacob", prenom: "Louis-Jacob", nom: "de Canongettes de Cumiés", sexe: "M", generation: 6,
      naissance: null, deces: null, actif: { annee: 1789 },
      fonction: "Ancien garde du corps du Roi ; assemblées de la noblesse de Carcassonne en 1789",
      parents: ["gabriel", "francoise"], conjoints: [], statut: "fait", sources: ["chaix"],
      inconnus: ["Dates", "Descendance"] },

    { id: "andre", prenom: "André", nom: "de Canongettes de Canecaude", sexe: "M", generation: 6,
      naissance: { annee: 1730, lieu: "villardonnel", statut: "fait" },
      deces: { annee: 1801, date: "1801-02-22", lieu: "beauvais", statut: "non_verifie" },
      fonction: "Capitaine de cavalerie, chevalier de Saint-Louis ; assemblées de la noblesse de Beauvais en 1789",
      parents: ["gabriel", "francoise"], conjoints: ["reine"], statut: "fait", sources: ["chaix", "man8rove"],
      inconnus: ["Acte de décès à vérifier", "Portrait"] },

    { id: "reine", prenom: "Reine", nom: "Langlois", sexe: "F", generation: 6,
      naissance: null, deces: null, parents: [], conjoints: ["andre"], statut: "fait", sources: ["chaix"],
      inconnus: ["Dates", "Famille d'origine à Beauvais"] },

    { id: "henri", prenom: "Henri", nom: "de Canongettes de Canecaude", sexe: "M", generation: 7,
      naissance: null, deces: { annee: 1854, lieu: "bongenoult", statut: "fait" },
      fonction: "Propriétaire de Bongenoult ; maire d'Allonne de 1813 à 1848",
      parents: ["andre", "reine"], conjoints: [], statut: "fait", sources: ["chaix", "wiki_allonne"],
      note: "Que le maire d'Allonne soit bien cet Henri est une déduction à confirmer à l'état civil.",
      inconnus: ["Date de naissance", "Épouse", "Identité du maire à confirmer"] },

    { id: "gen8", prenom: "À retrouver", nom: "entre Henri et Joseph", sexe: "?", generation: 8, placeholder: true,
      fonction: "Chaix cite des alliances : Dubois d'Ernemont (1860), Aronio de Romblay (1883), de Beaucorps (1899).",
      parents: ["henri"], conjoints: [], statut: "deduction", sources: ["chaix"],
      inconnus: ["Qui relie Henri († 1854) à Joseph (né en 1872)"] },

    { id: "joseph", prenom: "Joseph", nom: "de Canongettes de Canecaude", sexe: "M", generation: 9,
      naissance: { annee: 1872, date: "1872-04-30", lieu: "bongenoult", statut: "non_verifie" },
      deces: { annee: 1935, lieu: "bongenoult", statut: "non_verifie" },
      fonction: "Né et mort au château de Bongenoult",
      parents: ["gen8"], conjoints: [], statut: "non_verifie", sources: ["geneanet_wikifrat"],
      inconnus: ["Ses parents", "Son épouse (Marie-Thérèse du Passage, selon un arbre en ligne)", "Bongenoult après lui"] },

    { id: "jacques", prenom: "Jacques", nom: "de Canongettes de Canecaude", sexe: "M", generation: 10,
      naissance: { annee: 1914, statut: "non_verifie" }, deces: { annee: 1998, statut: "non_verifie" },
      fonction: "Chevalier de la Légion d'honneur, selon un arbre en ligne",
      parents: ["joseph"], conjoints: [], statut: "non_verifie", sources: ["geneanet_wikifrat"],
      inconnus: ["Son parcours", "Sa décoration à confirmer"] },

    { id: "andre2", prenom: "André", nom: "de Canongettes de Canecaude", sexe: "M", generation: 10,
      naissance: { annee: 1917, date: "1917-05-12", lieu: "bongenoult", statut: "non_verifie" },
      deces: { annee: 1995, date: "1995-02-10", statut: "non_verifie" },
      fonction: "Président du réseau Havas Voyages ; dit « Monsieur 15 % »",
      parents: ["joseph"], conjoints: ["marieange"], statut: "fait", sources: ["tourmag_demonchy", "tourmag_selectour", "geneanet_wikifrat"],
      inconnus: ["Ce qu'il fait pendant la guerre, de 1939 à 1944", "Son titre exact chez Havas", "Une photo de lui"] },

    { id: "marieange", prenom: "Marie-Ange", nom: "Fruchaud", sexe: "F", generation: 10,
      naissance: { annee: 1919, statut: "non_verifie" }, deces: { annee: 2013, statut: "non_verifie" },
      parents: [], conjoints: ["andre2"], statut: "non_verifie", sources: ["geneanet_wikifrat"],
      inconnus: ["Sa famille", "Une photo d'elle"] },

    { id: "bernard", prenom: "Bernard", nom: "de Canongettes de Canecaude", sexe: "M", generation: 10,
      naissance: { annee: 1922, statut: "non_verifie" }, deces: { annee: 2003, statut: "non_verifie" },
      parents: ["joseph"], conjoints: [], statut: "non_verifie", sources: ["geneanet_wikifrat"],
      inconnus: ["Son parcours"] },

    { id: "pere", prenom: "Ton père", nom: "à compléter", sexe: "M", generation: 11, placeholder: true, vivant: true,
      parents: ["andre2", "marieange"], conjoints: [], statut: "temoignage", sources: ["temoignage_oscar"],
      inconnus: ["Tout : c'est lui qui le racontera"] },

    { id: "oscar", prenom: "Oscar", nom: "", sexe: "M", generation: 12, vivant: true,
      parents: ["pere"], conjoints: [], statut: "fait", sources: [], inconnus: [] }
  ],

  places: [
    { id: "ecosse", nom: "Canongate, Édimbourg", nomsHistoriques: ["Burgh of Canongate"], lat: 55.951519, lng: -3.179885, type: "ville", statut: "temoignage",
      periode: "avant 1618", role: "Le bourg des chanoines, au pied de l'abbaye de Holyrood. Selon la famille, on s'y appelait Canongate avant de venir en France ; Chaix rapporte une tradition d'origine écossaise. Aucun acte trouvé pour l'instant.", sources: ["temoignage_oscar", "chaix", "wiki_canongate"] },
    { id: "cuxac", nom: "Cuxac", nomsHistoriques: ["Cuxac-Cabardès ?"], lat: 43.37, lng: 2.28, type: "bourg", statut: "deduction",
      periode: "avant 1643", role: "Bailliage de Louis, domicile de Pierre.", sources: ["chaix"] },
    { id: "canecaude", nom: "Canecaude", nomsHistoriques: ["Canecaude (paroisse, mentionnée en 1218)"], lat: 43.322, lng: 2.328, type: "seigneurie", statut: "fait",
      periode: "1618 – 1785", role: "Métairie achetée en 1643, seigneurie en 1676. Le nom de la famille vient d'ici. Aujourd'hui dans la commune de Villardonnel.", sources: ["chaix", "mahul"] },
    { id: "villardonnel", nom: "Château de Villardonnel", lat: 43.3361, lng: 2.3122, type: "château", statut: "fait",
      periode: "vers 1700 – 1785", role: "Naissance d'André (1730), mort de Gabriel-Melchior (1763). Vendu aux Mahul en 1785.", sources: ["chaix", "wiki_villardonnel"] },
    { id: "grotte", nom: "Grotte de Canecaude", lat: 43.32178, lng: 2.328052, type: "site", statut: "fait",
      periode: "Paléolithique – Moyen Âge", role: "Grotte habitée depuis le Magdalénien ; « cauna cauda », la grotte chaude, qui a donné son nom au lieu. Aucun lien historique avec la famille.", sources: ["megalithic", "wiki_villardonnel"] },
    { id: "carcassonne", nom: "Carcassonne", lat: 43.213, lng: 2.349, type: "ville", statut: "fait",
      periode: "1789", role: "Louis-Jacob y siège aux assemblées de la noblesse.", sources: ["chaix"] },
    { id: "beauvais", nom: "Beauvais", lat: 49.43, lng: 2.081, type: "ville", statut: "fait",
      periode: "1772 – 1801", role: "Mariage d'André et de Reine Langlois, le 24 mars 1772.", sources: ["chaix"] },
    { id: "bongenoult", nom: "Bongenoult (Allonne)", lat: 49.4044, lng: 2.1128, type: "domaine", statut: "fait",
      periode: "1772 – 1935 au moins", role: "Château et terre de la branche picarde ; Henri y meurt en 1854.", sources: ["chaix", "wiki_allonne"] },
    { id: "paris", nom: "Paris", lat: 48.8698, lng: 2.3311, type: "ville", statut: "non_verifie",
      periode: "1944 – 1995", role: "André y fait carrière chez Havas, de l'agence aux voyages.", sources: ["geneanet_wikifrat", "tourmag_demonchy"] },
    { id: "versailles", nom: "Versailles", lat: 48.8049, lng: 2.1204, type: "ville", statut: "non_verifie",
      periode: "1941", role: "Mariage d'André et de Marie-Ange Fruchaud, le 4 mars 1941, selon un arbre en ligne.", sources: ["geneanet_wikifrat"] }
  ],

  // Où se trouve chaque personne, période par période (alimente la carte + timeline).
  residences: [
    { personne: "louis", lieu: "ecosse", de: 1580, a: 1600, statut: "temoignage" },
    { personne: "louis", lieu: "cuxac", de: 1600, a: 1640 },
    { personne: "pierre1", lieu: "cuxac", de: 1625, a: 1643 },
    { personne: "pierre1", lieu: "canecaude", de: 1643, a: 1670 },
    { personne: "jean", lieu: "canecaude", de: 1650, a: 1700 },
    { personne: "pierre2", lieu: "canecaude", de: 1675, a: 1700 },
    { personne: "pierre2", lieu: "villardonnel", de: 1700, a: 1737 },
    { personne: "gabriel", lieu: "villardonnel", de: 1705, a: 1763 },
    { personne: "francoise", lieu: "villardonnel", de: 1725, a: 1770, statut: "deduction" },
    { personne: "louisjacob", lieu: "villardonnel", de: 1735, a: 1785, statut: "deduction" },
    { personne: "louisjacob", lieu: "carcassonne", de: 1785, a: 1795 },
    { personne: "andre", lieu: "villardonnel", de: 1730, a: 1772 },
    { personne: "andre", lieu: "beauvais", de: 1772, a: 1774 },
    { personne: "andre", lieu: "bongenoult", de: 1774, a: 1801 },
    { personne: "reine", lieu: "beauvais", de: 1750, a: 1772, statut: "deduction" },
    { personne: "reine", lieu: "bongenoult", de: 1772, a: 1810, statut: "deduction" },
    { personne: "henri", lieu: "bongenoult", de: 1775, a: 1854 },
    { personne: "gen8", lieu: "bongenoult", de: 1854, a: 1872, statut: "deduction" },
    { personne: "joseph", lieu: "bongenoult", de: 1872, a: 1935, statut: "non_verifie" },
    { personne: "jacques", lieu: "bongenoult", de: 1914, a: 1935, statut: "deduction" },
    { personne: "bernard", lieu: "bongenoult", de: 1922, a: 1935, statut: "deduction" },
    { personne: "andre2", lieu: "bongenoult", de: 1917, a: 1941, statut: "deduction" },
    { personne: "andre2", lieu: "paris", de: 1944, a: 1995, statut: "non_verifie" },
    { personne: "marieange", lieu: "paris", de: 1941, a: 2013, statut: "deduction" }
  ],

  events: [
    { id: "e1218", annee: 1218, titre: "Canecaude apparaît dans un acte", lieu: "canecaude", personnes: [], statut: "non_verifie", source: "mahul" },
    { id: "e1618", annee: 1618, titre: "Louis, bailli de Cuxac, a des terres à Canecaude", lieu: "canecaude", personnes: ["louis"], statut: "fait", source: "chaix" },
    { id: "e1643", annee: 1643, titre: "Achat de la métairie de Canecaude", lieu: "canecaude", personnes: ["pierre1"], statut: "fait", source: "chaix" },
    { id: "e1676", annee: 1676, titre: "Achat de la seigneurie : 6 104 livres, toute justice", lieu: "canecaude", personnes: ["jean"], statut: "fait", source: "chaix" },
    { id: "e1730", annee: 1730, titre: "Naissance d'André au château", lieu: "villardonnel", personnes: ["andre"], statut: "fait", source: "chaix" },
    { id: "e1737", annee: 1737, titre: "Mort de Pierre, avocat en Parlement", lieu: "villardonnel", personnes: ["pierre2"], statut: "fait", source: "chaix" },
    { id: "e1763", annee: 1763, titre: "Mort de Gabriel-Melchior au château", lieu: "villardonnel", personnes: ["gabriel"], statut: "fait", source: "chaix" },
    { id: "e1772", annee: 1772, titre: "André épouse Reine Langlois à Beauvais", lieu: "beauvais", personnes: ["andre", "reine"], statut: "fait", source: "chaix" },
    { id: "e1785", annee: 1785, titre: "Villardonnel vendu à la famille Mahul", lieu: "villardonnel", personnes: [], statut: "fait", source: "chaix" },
    { id: "e1789a", annee: 1789, titre: "Louis-Jacob aux assemblées de la noblesse", lieu: "carcassonne", personnes: ["louisjacob"], statut: "fait", source: "chaix" },
    { id: "e1789b", annee: 1789, titre: "André aux assemblées de la noblesse", lieu: "beauvais", personnes: ["andre"], statut: "fait", source: "chaix" },
    { id: "e1813", annee: 1813, titre: "Henri devient maire d'Allonne (jusqu'en 1848)", lieu: "bongenoult", personnes: ["henri"], statut: "deduction", source: "wiki_allonne" },
    { id: "e1854", annee: 1854, titre: "Mort d'Henri à Bongenoult", lieu: "bongenoult", personnes: ["henri"], statut: "fait", source: "chaix" },
    { id: "e1930", annee: 1930, titre: "Le dirigeable R101 s'écrase aux Coutumes, à deux pas de Bongenoult", lieu: "bongenoult", personnes: [], statut: "fait", source: "haberbusch_r101" },
    { id: "e1941", annee: 1941, titre: "André épouse Marie-Ange Fruchaud à Versailles", lieu: "versailles", personnes: ["andre2", "marieange"], statut: "non_verifie", source: "geneanet_wikifrat" },
    { id: "e1944", annee: 1944, titre: "André entre chez Havas, à Paris", lieu: "paris", personnes: ["andre2"], statut: "non_verifie", source: "geneanet_wikifrat" },
    { id: "e1967", annee: 1967, titre: "André dirige Havas Tourisme", lieu: "paris", personnes: ["andre2"], statut: "non_verifie", source: "geneanet_wikifrat" },
    { id: "e1972", annee: 1972, titre: "Congrès du SNAV : « un concurrent comme Selectour correspond à un besoin »", lieu: "paris", personnes: ["andre2"], statut: "fait", source: "tourmag_selectour" },
    { id: "e1976", annee: 1976, titre: "André préside le directoire d'Havas Tourisme (jusqu'en 1979)", lieu: "paris", personnes: ["andre2"], statut: "non_verifie", source: "geneanet_wikifrat" }
  ],

  // Contexte du monde, en filigrane sous la timeline.
  monde: [
    { annee: 1618, titre: "Début de la guerre de Trente Ans" },
    { annee: 1643, titre: "Louis XIV devient roi" },
    { annee: 1685, titre: "Révocation de l'édit de Nantes" },
    { annee: 1715, titre: "Mort de Louis XIV" },
    { annee: 1756, titre: "Guerre de Sept Ans (jusqu'en 1763)" },
    { annee: 1789, titre: "Révolution française" },
    { annee: 1804, titre: "Premier Empire" },
    { annee: 1815, titre: "Restauration" },
    { annee: 1848, titre: "Deuxième République" },
    { annee: 1870, titre: "Guerre franco-prussienne" },
    { annee: 1914, titre: "Première Guerre mondiale" },
    { annee: 1936, titre: "Premiers congés payés" },
    { annee: 1939, titre: "Seconde Guerre mondiale" },
    { annee: 1958, titre: "Cinquième République" }
  ],

  // Documents : url = page d'origine consultable en ligne ; fichier = /documents/<id>/fichier quand la base en sert un ;
  // source = clé de sources ; manquant = cherché, pas encore déposé. Rien d'inventé : un document qu'on n'a pas n'est pas listé.
  documents: [
    { id: "d1", titre: "Notice Chaix d'Est-Ange, t. 8", type: "livre", annee: 1910, personnes: ["louis", "andre", "henri"], lieux: ["canecaude"], depose_par: "Oscar", statut: "valide", source: "chaix", url: "https://archive.org/details/dictionnairedesf08chai" },
    { id: "d2", titre: "Acte de mariage, Beauvais, 24 mars 1772", type: "acte", annee: 1772, personnes: ["andre", "reine"], lieux: ["beauvais"], depose_par: "à déposer", statut: "manquant" },
    { id: "d3", titre: "Liste des maires d'Allonne", type: "registre", annee: 1848, personnes: ["henri"], lieux: ["bongenoult"], depose_par: "Oscar", statut: "valide", source: "wiki_allonne", url: "https://fr.wikipedia.org/wiki/Allonne_(Oise)" },
    { id: "d4", titre: "Photo du château de Bongenoult", type: "photo", annee: null, personnes: [], lieux: ["bongenoult"], depose_par: "à déposer", statut: "manquant" },
    { id: "d5", titre: "Armoiries : d'argent à trois pals de gueules", type: "blason", annee: null, personnes: [], lieux: [], depose_par: "Oscar", statut: "valide", source: "chaix" },
    { id: "d7", titre: "TourMaG : portrait de Philippe Demonchy, où apparaît André (2012)", type: "article", annee: 2012, personnes: ["andre2"], lieux: ["paris"], depose_par: "Oscar", statut: "valide", source: "tourmag_demonchy", url: "https://www.tourmag.com/Philippe-Demonchy-itineraire-d-un-professionnel-gate-mais-talentueux-_a52353_2.html" },
    { id: "d8", titre: "TourMaG : Selectour, premier réseau volontaire (1970)", type: "article", annee: 2016, personnes: ["andre2"], lieux: ["paris"], depose_par: "Oscar", statut: "valide", source: "tourmag_selectour", url: "https://www.tourmag.com/I-Selectour-devient-en-1970-le-premier-reseau-volontaire-d-agences-de-voyages_a78588.html" },
    { id: "d9", titre: "Photo d'André de Canecaude", type: "photo", annee: null, personnes: ["andre2"], lieux: [], depose_par: "à déposer", statut: "manquant" }
  ],

  blason: {
    actuel: "D'argent à trois pals de gueules ; au chef d'azur chargé d'une croix alaisée d'argent.",
    primitif: "D'azur à un croissant d'argent en abîme, surmonté de trois étoiles de même.",
    devise: null
  }
};
