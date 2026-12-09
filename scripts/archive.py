#!/usr/bin/env python3
"""Recherche dans archive.org (Internet Archive) et Open Library, sans dépendance.

Usage :
  python3 scripts/archive.py cherche "title:(histoire de gascogne)" [--max 20]
      Cherche des livres par titre, auteur, sujet (API advancedsearch). Donne l'identifiant de chaque livre.
  python3 scripts/archive.py infos IDENTIFIANT
      Titre, date, accès (libre ou prêt seulement), fichiers texte et PDF disponibles.
  python3 scripts/archive.py texte IDENTIFIANT [fichier.txt]
      Télécharge le texte OCR complet (_djvu.txt) pour y chercher avec grep ou Python.
  python3 scripts/archive.py dedans IDENTIFIANT "terme"
      Cherche un mot dans le livre (recherche plein texte) et donne la vue (page du scan) de chaque passage.
  python3 scripts/archive.py page IDENTIFIANT N [fichier.jpg]
      Télécharge l'image de la vue N (pour relire un passage sur le scan, pas sur l'OCR).
  python3 scripts/archive.py partout "terme" [--page 1]
      Cherche un mot dans le texte de tous les livres numérisés (Open Library, « search inside »).

Les adresses utilisées :
  https://archive.org/advancedsearch.php?q=…&fl[]=identifier&output=json
  https://archive.org/metadata/IDENTIFIANT
  https://archive.org/download/IDENTIFIANT/FICHIER_djvu.txt
  https://SERVEUR/fulltext/inside.php?item_id=ID&doc=ID&path=DOSSIER&q=TERME   (SERVEUR et DOSSIER viennent de /metadata)
  https://archive.org/download/IDENTIFIANT/page/nN.jpg   (vue N, numérotée à partir de 0)
  https://openlibrary.org/search/inside.json?q=TERME
"""
import json
import sys
import urllib.error
import urllib.parse
import urllib.request

UA = ("Mozilla/5.0 (Macintosh; Intel Mac OS X 10_15_7) AppleWebKit/537.36 "
      "(KHTML, like Gecko) Chrome/126.0 Safari/537.36")


def get(url, timeout=120):
    req = urllib.request.Request(url, headers={"User-Agent": UA})
    with urllib.request.urlopen(req, timeout=timeout) as r:
        return r.read()


def get_json(url):
    return json.loads(get(url).decode("utf-8", "replace"))


def cherche(requete, nmax=20):
    if "mediatype" not in requete:
        requete = f"({requete}) AND mediatype:texts"   # livres et documents seulement
    q = urllib.parse.urlencode([("q", requete), ("fl[]", "identifier"), ("fl[]", "title"),
                                ("fl[]", "year"), ("fl[]", "creator"), ("rows", nmax), ("output", "json")])
    docs = get_json("https://archive.org/advancedsearch.php?" + q)["response"]["docs"]
    if not docs:
        print("Aucun résultat. Essayer d'autres mots, ou title:(…) / creator:(…).")
    for d in docs:
        auteur = d.get("creator")
        auteur = auteur[0] if isinstance(auteur, list) else auteur
        print(f"{d['identifier']}\t{d.get('year', '')}\t{(auteur or '')[:30]}\t{d.get('title', '')[:100]}")


def metadata(ident):
    return get_json(f"https://archive.org/metadata/{urllib.parse.quote(ident)}")


def infos(ident):
    m = metadata(ident)
    if not m:
        sys.exit(f"Identifiant inconnu : {ident}")
    md = m.get("metadata", {})
    print("Titre :", md.get("title"))
    print("Date :", md.get("date") or md.get("year"))
    print("Page :", f"https://archive.org/details/{ident}")
    restreint = md.get("access-restricted-item") in ("true", True)
    print("Accès :", "prêt seulement (texte non téléchargeable)" if restreint else "libre")
    for f in m.get("files", []):
        if f["name"].endswith(("_djvu.txt", ".pdf")):
            print("Fichier :", f["name"], f.get("size", ""))


def texte(ident, sortie=None):
    m = metadata(ident)
    noms = [f["name"] for f in m.get("files", []) if f["name"].endswith("_djvu.txt")]
    if not noms:
        sys.exit("Pas de texte OCR (_djvu.txt) pour ce livre.")
    try:
        data = get(f"https://archive.org/download/{urllib.parse.quote(ident)}/{urllib.parse.quote(noms[0])}", timeout=600)
    except urllib.error.HTTPError as e:
        sys.exit(f"Téléchargement refusé ({e.code}) : livre en prêt seulement.")
    sortie = sortie or f"{ident}.txt"
    open(sortie, "wb").write(data)
    print(f"Texte enregistré : {sortie} ({len(data)} octets)")


def dedans(ident, terme):
    m = metadata(ident)
    serveur, dossier = m.get("server"), m.get("dir")
    if not serveur:
        sys.exit(f"Identifiant inconnu : {ident}")
    q = urllib.parse.urlencode({"item_id": ident, "doc": ident, "path": dossier, "q": terme})
    try:
        d = get_json(f"https://{serveur}/fulltext/inside.php?{q}")
    except urllib.error.HTTPError as e:
        sys.exit(f"Recherche refusée ({e.code}) : livre en prêt seulement.")
    if d.get("error"):
        sys.exit(f"Recherche impossible : {d['error']}. Télécharger le texte avec « texte » et chercher dedans.")
    trouve = d.get("matches", [])
    print(f"{len(trouve)} passage(s) pour « {terme} »")
    for x in trouve:
        vues = sorted({b.get("page") for b in x.get("par", []) if b.get("page") is not None})
        extrait = x["text"].replace("{{{", "[").replace("}}}", "]").replace("<IA_FTS_MATCH>", "[").replace("</IA_FTS_MATCH>", "]")
        extrait = " ".join(extrait.split())
        for v in vues:
            print(f"- vue {v - 1} : https://archive.org/details/{ident}/page/n{v - 1}/mode/1up")
        print(f"  {extrait[:400]}")


def page(ident, n, sortie=None):
    sortie = sortie or f"{ident}-n{n}.jpg"
    data = get(f"https://archive.org/download/{urllib.parse.quote(ident)}/page/n{int(n)}.jpg", timeout=300)
    open(sortie, "wb").write(data)
    print(f"Image enregistrée : {sortie} ({len(data)} octets)")


def partout(terme, numero=1):
    q = urllib.parse.urlencode({"q": terme, "page": numero})
    d = get_json(f"https://openlibrary.org/search/inside.json?{q}")
    hits = d.get("hits", {}).get("hits", [])
    print(f"{d.get('hits', {}).get('total', len(hits))} résultat(s) (page {numero})")
    for h in hits:
        f = h.get("fields", {})
        ident = f.get("identifier") or h.get("edition", {}).get("ocaid", "")
        titre = (h.get("edition") or {}).get("title") or f.get("title", "")
        vue = f.get("page_num")
        extraits = " … ".join(" ".join(s.split()) for s in h.get("highlight", {}).get("text", [])[:2])
        extraits = extraits.replace("{{{", "[").replace("}}}", "]")
        print(f"- {titre[:90]} | {ident} | page {vue}")
        print(f"  {extraits[:300]}")


def main(a):
    # Windows : la console n'est pas en UTF-8 par défaut, les accents plantaient print().
    for flux in (sys.stdout, sys.stderr):
        if hasattr(flux, "reconfigure"):
            flux.reconfigure(encoding="utf-8", errors="replace")
    if len(a) < 2 or a[1] in ("-h", "--help", "aide"):
        print(__doc__)
        return
    cmd = a[1]
    nmax = int(a[a.index("--max") + 1]) if "--max" in a else 20
    num = int(a[a.index("--page") + 1]) if "--page" in a else 1
    args = [x for i, x in enumerate(a[2:], 2) if x not in ("--max", "--page") and a[i - 1] not in ("--max", "--page")]
    if cmd == "cherche":
        cherche(" ".join(args), nmax)
    elif cmd == "infos":
        infos(args[0])
    elif cmd == "texte":
        texte(args[0], args[1] if len(args) > 1 else None)
    elif cmd == "dedans":
        dedans(args[0], " ".join(args[1:]))
    elif cmd == "page":
        page(args[0], args[1], args[2] if len(args) > 2 else None)
    elif cmd == "partout":
        partout(" ".join(args), num)
    else:
        print(__doc__)


if __name__ == "__main__":
    main(sys.argv)
