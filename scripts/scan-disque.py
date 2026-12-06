"""Cherche dans un disque tout fichier qui parle de la famille de Canongettes de Canecaude.

Usage : python -I scripts/scan-disque.py <racine> <sortie.tsv>
Lit le texte des .docx/.odt/.pdf/.txt/.htm/.eml/.doc (et regarde le nom des autres fichiers),
écrit une ligne par fichier trouvé : chemin, taille, termes trouvés, extrait.
Les profils de navigateur sont ignorés (données de connexion, pas des documents).
"""
import os, re, subprocess, sys, zipfile

TERMES = re.compile(
    r"canong|canecaud|canécaud|canongét|canongett|mahul|kilwinning|canon.?kil", re.I)
IGNORE = re.compile(r"navigateurs|anciennes données de firefox|\$recycle|system volume", re.I)
TEXTE = {".txt", ".htm", ".html", ".eml", ".md", ".csv", ".rtf", ".xml"}


def texte(p, ext):
    try:
        if ext in (".docx", ".dotx", ".odt"):
            with zipfile.ZipFile(p) as z:
                nom = "word/document.xml" if ext != ".odt" else "content.xml"
                return re.sub(r"<[^>]+>", " ", z.read(nom).decode("utf8", "ignore"))
        if ext == ".pdf":
            return subprocess.run(["pdftotext", "-q", "-l", "60", p, "-"],
                                  capture_output=True, timeout=60).stdout.decode("utf8", "ignore")
        if ext == ".doc":
            return open(p, "rb").read().decode("latin1", "ignore")
        if ext in TEXTE:
            return open(p, "rb").read(4_000_000).decode("utf8", "ignore")
    except Exception as e:
        return f"__ERREUR__ {e}"
    return ""


def main(racine, sortie):
    lignes = []
    for d, _, fs in os.walk(racine):
        if IGNORE.search(d):
            continue
        for f in fs:
            p = os.path.join(d, f)
            ext = os.path.splitext(f)[1].lower()
            t = texte(p, ext)
            trouves = sorted({m.lower() for m in TERMES.findall(f + " " + t)})
            if trouves:
                m = TERMES.search(t)
                ext_ = re.sub(r"\s+", " ", t[max(0, m.start() - 80):m.end() + 120]) if m else ""
                lignes.append(f"{p}\t{os.path.getsize(p)}\t{','.join(trouves)}\t{ext_}")
    open(sortie, "w", encoding="utf8").write("\n".join(lignes) + "\n")
    print(len(lignes), "fichiers")


if __name__ == "__main__":
    main(sys.argv[1], sys.argv[2])
