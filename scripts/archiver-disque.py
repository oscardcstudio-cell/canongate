"""Copie dans le dépôt privé les fichiers d'histoire de la famille trouvés sur un disque.

Usage : python -I scripts/archiver-disque.py <racine> <dossier-sortie>
Sélection par nom (liste MOTIFS), doublons exacts écartés (sha1), un INVENTAIRE.tsv
garde le chemin d'origine, la date et l'empreinte de chaque fichier copié.
Exclus d'office : mots de passe, papiers d'identité, procédures et santé (EXCLUS).
"""
import hashlib, os, re, shutil, sys, datetime

MOTIFS = re.compile(r"canong|canecaud|mahul|geneanet|myh?e?dritage|myheritage|famill|smith|"
    r"marie stuart|ecosse|écosse|edinburgh|presbyt|ma[çc]on|macon|loge|canon.?kil|freemason|"
    r"seze|sèze|armengaut|carcassonne|patronym|changement de nom|gallica|bibliotheque nationale|"
    r"^anf |whisky|wisky|en 950|en 1000|salut g|communisme et franc|IMG_026", re.I)
EXCLUS = re.compile(r"mot.?de.?passe|passeport|curatelle|pluyette|rochon|dgsi|code identifiant|"
    r"jumel|h[ôo]pital|brevet|inpi|_fichiers|firefox|navigateurs|\$recycle", re.I)

def sha1(p):
    h = hashlib.sha1()
    with open(p, "rb") as f:
        for b in iter(lambda: f.read(1 << 20), b""): h.update(b)
    return h.hexdigest()

def main(racine, sortie):
    os.makedirs(sortie, exist_ok=True)
    vus, lignes = {}, []
    cand = []
    for d, _, fs in os.walk(racine):
        for f in fs:
            p = os.path.join(d, f)
            if MOTIFS.search(f) and not EXCLUS.search(p):
                cand.append((os.path.getmtime(p), p))
    for mt, p in sorted(cand, reverse=True):
        h = sha1(p)
        if h in vus: continue
        nom = os.path.basename(p)
        dest = os.path.join(sortie, nom)
        if os.path.exists(dest): dest = os.path.join(sortie, h[:6] + "-" + nom)
        shutil.copy2(p, dest); vus[h] = dest
        lignes.append(f"{os.path.basename(dest)}\t{datetime.date.fromtimestamp(mt)}\t{os.path.getsize(p)}\t{h[:12]}\t{os.path.relpath(p, racine)}")
    with open(os.path.join(sortie, "INVENTAIRE.tsv"), "w", encoding="utf8") as f:
        f.write("fichier\tmodifié\toctets\tsha1\torigine\n" + "\n".join(sorted(lignes)) + "\n")
    print(len(lignes), "fichiers copiés sur", len(cand), "candidats")

if __name__ == "__main__":
    main(sys.argv[1], sys.argv[2])
