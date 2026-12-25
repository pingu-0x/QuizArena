"""Idempotent rich seed script for QuizArena demo accounts, quizzes, questions, and stats."""

from datetime import UTC, datetime, timedelta
from decimal import Decimal
from typing import Any

from sqlalchemy import select
from sqlalchemy.orm import Session

from app.core.database import SessionLocal
from app.core.security import hash_password
from app.models.enums import Category, Difficulty, QuestionSource, TentativeStatus, UserRole
from app.models.question import Question
from app.models.quiz import Quiz
from app.models.tentative import Tentative, TentativeQuestion
from app.models.user import User


def _get_or_create_user(
    db: Session,
    *,
    email: str,
    full_name: str,
    password: str,
    role: UserRole,
    avatar_url: str | None = None,
    bio: str | None = None,
) -> User:
    existing = db.scalar(select(User).where(User.email == email))
    if existing is not None:
        # Idempotently backfill profile fields for existing seeded accounts if empty
        if avatar_url and not existing.avatar_url:
            existing.avatar_url = avatar_url
        if bio and not existing.bio:
            existing.bio = bio
        db.flush()
        return existing
    user = User(
        email=email,
        full_name=full_name,
        password_hash=hash_password(password),
        role=role,
        avatar_url=avatar_url,
        bio=bio,
    )
    db.add(user)
    db.flush()
    return user


# 11 published quizzes across all 11 normalized categories, 7 questions each = 77 curated QCMs
QUIZ_CATALOG: list[dict[str, Any]] = [
    {
        "title": "Genie Logiciel & Architecture REST",
        "description": (
            "Evaluation chronometree sur l'architecture en couches, HTTP/REST, "
            "SQLAlchemy ORM, la securite JWT et les tests logiciels."
        ),
        "category": Category.INFORMATIQUE,
        "duration": 300,
        "quotas": (2, 2, 1),
        "questions": [
            (
                "Quel code de statut HTTP indique la creation reussie d'une ressource ?",
                ["200 OK", "201 Created", "204 No Content", "409 Conflict"],
                1,
                Difficulty.FACILE,
            ),
            (
                "Dans une architecture en couches, ou doit resider la logique metier ?",
                ["Dans les routeurs HTTP", "Dans la couche Services", "Dans le CSS", "Dans .env"],
                1,
                Difficulty.FACILE,
            ),
            (
                "Quel outil Python genere et applique les migrations SQLAlchemy ?",
                ["Alembic", "Black", "Ruff", "Pytest"],
                0,
                Difficulty.FACILE,
            ),
            (
                "Quelle option SQLAlchemy evite les requetes N+1 sur les collections ?",
                ["selectinload", "print()", "autocommit=True", "raw_concat"],
                0,
                Difficulty.MOYEN,
            ),
            (
                "Pourquoi le chronometre d'un examen doit-il etre verifie cote serveur ?",
                [
                    "Pour reduire la taille CSS",
                    "Car l'horloge et le navigateur client peuvent etre manipules",
                    "Pour desactiver CORS",
                    "Pour eviter JSON",
                ],
                1,
                Difficulty.MOYEN,
            ),
            (
                "Quel code HTTP convient pour un conflit d'idempotence ou delai depasse ?",
                ["200 OK", "301 Moved", "409 Conflict", "204 No Content"],
                2,
                Difficulty.MOYEN,
            ),
            (
                "Quel algorithme moderne est recommande pour hacher les mots de passe ?",
                ["MD5", "SHA-1", "Argon2id", "Base64"],
                2,
                Difficulty.DIFFICILE,
            ),
        ],
    },
    {
        "title": "Algebre Lineaire & Analyse Fondamentale",
        "description": (
            "Vecteurs, matrices, valeurs propres, derivees et integrales pour licences "
            "scientifiques."
        ),
        "category": Category.MATHEMATIQUES,
        "duration": 360,
        "quotas": (2, 2, 1),
        "questions": [
            (
                "Quelle est la derivee de f(x) = x^3 ?",
                ["3x^2", "x^2", "3x", "x^4 / 4"],
                0,
                Difficulty.FACILE,
            ),
            (
                "Quel est le determinant de la matrice identite 3x3 ?",
                ["0", "1", "3", "-1"],
                1,
                Difficulty.FACILE,
            ),
            (
                "Combien vaut ln(e^5) ?",
                ["e", "1", "5", "25"],
                2,
                Difficulty.FACILE,
            ),
            (
                "Une matrice carree est inversible si et seulement si son determinant est :",
                ["Strictement positif", "Non nul", "Egal a 1", "Pair"],
                1,
                Difficulty.MOYEN,
            ),
            (
                "Quelle est la valeur de l'integrale de 0 a 1 de 2x dx ?",
                ["0.5", "1", "2", "4"],
                1,
                Difficulty.MOYEN,
            ),
            (
                "La somme des valeurs propres d'une matrice carree est egale a sa :",
                ["Norme", "Trace", "Dimension", "Transposition"],
                1,
                Difficulty.MOYEN,
            ),
            (
                "Si A est une matrice symetrique reelle, ses valeurs propres sont toujours :",
                ["Purement imaginaires", "Reelles", "Nulles", "Negatives"],
                1,
                Difficulty.DIFFICILE,
            ),
        ],
    },
    {
        "title": "Mecanique Classique & Electromagnetisme",
        "description": "Lois de Newton, energie, circuits electriques et ondes electromagnetiques.",
        "category": Category.PHYSIQUE,
        "duration": 300,
        "quotas": (2, 2, 1),
        "questions": [
            (
                "Quelle est l'unite SI de la force ?",
                ["Joule", "Watt", "Newton", "Pascal"],
                2,
                Difficulty.FACILE,
            ),
            (
                "Selon la loi d'Ohm, la tension U aux bornes d'une resistance R vaut :",
                ["U = R / I", "U = R * I", "U = I / R", "U = R + I"],
                1,
                Difficulty.FACILE,
            ),
            (
                "Quelle est l'energie cinetique d'un corps de masse m a la vitesse v ?",
                ["m * v", "0.5 * m * v^2", "m * g * h", "0.5 * m * v"],
                1,
                Difficulty.FACILE,
            ),
            (
                "Quelle est la vitesse approchee de la lumiere dans le vide ?",
                ["3 x 10^6 m/s", "3 x 10^8 m/s", "3 x 10^5 m/s", "3 x 10^10 m/s"],
                1,
                Difficulty.MOYEN,
            ),
            (
                "Quel phenomene explique la separation des couleurs par un prisme ?",
                ["Diffraction", "Dispersion", "Absorption", "Polarisation"],
                1,
                Difficulty.MOYEN,
            ),
            (
                "L'unite du flux magnetique dans le Systeme International est le :",
                ["Tesla", "Henry", "Weber", "Farad"],
                2,
                Difficulty.MOYEN,
            ),
            (
                "Selon la loi de Faraday, une variation du flux magnetique induit :",
                [
                    "Une force electromotrice",
                    "Une perte de masse",
                    "Une fusion nucleaire",
                    "Une diminution de capacite",
                ],
                0,
                Difficulty.DIFFICILE,
            ),
        ],
    },
    {
        "title": "Chimie Generale & Reactions Acido-Basiques",
        "description": "Tableau periodique, liaisons chimiques, pH et thermodynamique chimique.",
        "category": Category.CHIMIE,
        "duration": 270,
        "quotas": (2, 2, 1),
        "questions": [
            (
                "Quel est le symbole chimique du sodium ?",
                ["So", "Na", "S", "Sn"],
                1,
                Difficulty.FACILE,
            ),
            (
                "Une solution aqueuse de pH = 2 a 25 degres C est :",
                ["Neutre", "Basique", "Acide", "Tamponnee"],
                2,
                Difficulty.FACILE,
            ),
            (
                "Combien d'atomes d'hydrogene contient une molecule d'eau H2O ?",
                ["1", "2", "3", "4"],
                1,
                Difficulty.FACILE,
            ),
            (
                "Quel type de liaison resulte du partage d'une paire d'electrons ?",
                ["Liaison ionique", "Liaison covalente", "Liaison metallique", "Force de gravite"],
                1,
                Difficulty.MOYEN,
            ),
            (
                "Quelle est la constante d'Avogadro (ordre de grandeur) ?",
                ["6.02 x 10^23 mol^-1", "9.81 m/s^2", "1.6 x 10^-19 C", "8.314 J/mol.K"],
                0,
                Difficulty.MOYEN,
            ),
            (
                "Dans une reaction d'oxydoreduction, l'oxydation correspond a :",
                [
                    "Un gain d'electrons",
                    "Une perte d'electrons",
                    "Un gain de protons",
                    "Une dissolution",
                ],
                1,
                Difficulty.MOYEN,
            ),
            (
                "Quel catalyseur modifie l'energie d'activation d'une reaction chimique ?",
                [
                    "Il l'abaisse sans modifier l'equilibre",
                    "Il l'augmente toujours",
                    "Il deplace la constante K",
                    "Il est consomme integralement",
                ],
                0,
                Difficulty.DIFFICILE,
            ),
        ],
    },
    {
        "title": "Programmation Python & Structures de Donnees",
        "description": "Complexite algorithmique, structures Python, POO et bonnes pratiques.",
        "category": Category.PROGRAMMATION,
        "duration": 300,
        "quotas": (2, 2, 1),
        "questions": [
            (
                "Quelle structure Python stocke des paires cle-valeur ?",
                ["list", "tuple", "dict", "set"],
                2,
                Difficulty.FACILE,
            ),
            (
                "Quel mot-cle definit une fonction en Python ?",
                ["func", "def", "fn", "lambda_def"],
                1,
                Difficulty.FACILE,
            ),
            (
                "Quelle structure suit le principe LIFO (Last In, First Out) ?",
                ["File (Queue)", "Pile (Stack)", "Arbre binaire", "Graphe"],
                1,
                Difficulty.FACILE,
            ),
            (
                "Quelle est la complexite moyenne de recherche dans une table de hachage ?",
                ["O(1)", "O(n)", "O(n log n)", "O(n^2)"],
                0,
                Difficulty.MOYEN,
            ),
            (
                "Quelle est la complexite dans le pire cas du tri fusion (Merge Sort) ?",
                ["O(n)", "O(log n)", "O(n log n)", "O(n^2)"],
                2,
                Difficulty.MOYEN,
            ),
            (
                "En Python, quel est le principal avantage d'un generateur (yield) ?",
                [
                    "Evaluation paresseuse et faible consommation memoire",
                    "Compilation en C natif",
                    "Suppression du typage",
                    "Chiffrement automatique",
                ],
                0,
                Difficulty.MOYEN,
            ),
            (
                "Quelle structure permet de trouver le plus court chemin avec poids positifs ?",
                [
                    "Algorithme de Dijkstra avec tas binaire",
                    "Tri a bulles",
                    "Recherche lineaire",
                    "Parcours en profondeur simple",
                ],
                0,
                Difficulty.DIFFICILE,
            ),
        ],
    },
    {
        "title": "Intelligence Artificielle & Machine Learning",
        "description": (
            "Apprentissage supervise, overfitting, reseaux de neurones, transformers et "
            "metriques d'evaluation."
        ),
        "category": Category.IA,
        "duration": 330,
        "quotas": (2, 2, 1),
        "questions": [
            (
                "Quel type d'apprentissage utilise des donnees etiquetees ?",
                [
                    "Apprentissage supervise",
                    "Apprentissage non supervise",
                    "Clustering pur",
                    "Compression",
                ],
                0,
                Difficulty.FACILE,
            ),
            (
                "Que signifie le terme 'overfitting' (surapprentissage) ?",
                [
                    "Le modele memorise le jeu d'entrainement et generalise mal",
                    "Le modele s'entraine trop vite",
                    "Le jeu de donnees est vide",
                    "La perte est nulle en test",
                ],
                0,
                Difficulty.FACILE,
            ),
            (
                "Quelle fonction d'activation retourne max(0, x) ?",
                ["Sigmoid", "ReLU", "Tanh", "Softmax"],
                1,
                Difficulty.FACILE,
            ),
            (
                "Quelle metrique combine Precision et Rappel par moyenne harmonique ?",
                ["MSE", "F1-Score", "R2", "MAE"],
                1,
                Difficulty.MOYEN,
            ),
            (
                "Quel algorithme ajuste les poids d'un reseau de neurones via les gradients ?",
                ["Backpropagation", "K-Means", "PCA", "Dijkstra"],
                0,
                Difficulty.MOYEN,
            ),
            (
                "A quoi sert la couche Dropout durant l'entrainement d'un reseau ?",
                [
                    "Regulariser le modele en desactivant aleatoirement des neurones",
                    "Augmenter la resolution des images",
                    "Remplacer la fonction de perte",
                    "Tripler la taille du dataset",
                ],
                0,
                Difficulty.MOYEN,
            ),
            (
                "Quel mecanisme est au coeur de l'architecture Transformer ?",
                [
                    "Self-Attention (Auto-attention multi-tetes)",
                    "Arbres de decision aleatoires",
                    "Regression lineaire simple",
                    "Filtres de Kalman",
                ],
                0,
                Difficulty.DIFFICILE,
            ),
        ],
    },
    {
        "title": "Cybersecurite & OWASP Top 10",
        "description": (
            "Injections SQL, XSS, CSRF, authentification securisee, cryptographie et "
            "durcissement web."
        ),
        "category": Category.CYBERSECURITE,
        "duration": 300,
        "quotas": (2, 2, 1),
        "questions": [
            (
                "Quelle mesure previent le plus efficacement les injections SQL ?",
                [
                    "Requetes parametrees / ORM",
                    "Concatenation de chaines",
                    "Masquage CSS",
                    "Desactivation de HTTPS",
                ],
                0,
                Difficulty.FACILE,
            ),
            (
                "Que signifie l'acronyme XSS ?",
                [
                    "Cross-Site Scripting",
                    "Extra Secure Socket",
                    "XML System Service",
                    "Extended Session Store",
                ],
                0,
                Difficulty.FACILE,
            ),
            (
                "Quel protocole chiffre le trafic HTTP entre client et serveur ?",
                ["FTP", "TLS / HTTPS", "Telnet", "ICMP"],
                1,
                Difficulty.FACILE,
            ),
            (
                "Quel principe limite un utilisateur aux seules permissions necessaires ?",
                [
                    "Principe du moindre privilege",
                    "Securite par obscurite",
                    "Acces anonyme global",
                    "Cle partagee",
                ],
                0,
                Difficulty.MOYEN,
            ),
            (
                "Pourquoi utilise-t-on un sel (salt) unique lors du hachage des mots de passe ?",
                [
                    "Contrer les attaques par tables arc-en-ciel (rainbow tables)",
                    "Raccourcir le mot de passe",
                    "Permettre le dechiffrement inverse",
                    "Supprimer le besoin de HTTPS",
                ],
                0,
                Difficulty.MOYEN,
            ),
            (
                "Quelle vulnerabilite survient lorsqu'un utilisateur accede aux donnees "
                "d'autrui en changeant un ID dans l'URL ?",
                ["IDOR / Broken Object Level Authorization", "DDoS", "ARP Spoofing", "Buffer Copy"],
                0,
                Difficulty.MOYEN,
            ),
            (
                "Pourquoi la signature d'un JWT HS256 doit-elle utiliser un secret fort "
                "cote serveur uniquement ?",
                [
                    "Toute fuite du secret permet de forger des tokens arbitraires",
                    "Le navigateur refuse les secrets courts",
                    "JWT chiffre automatiquement le payload en AES",
                    "HS256 ne supporte pas l'expiration exp",
                ],
                0,
                Difficulty.DIFFICILE,
            ),
        ],
    },
    {
        "title": "Reseaux Informatiques & Modele TCP/IP",
        "description": "Couches OSI, routage IP, DNS, TCP vs UDP et protocoles applicatifs.",
        "category": Category.RESEAUX,
        "duration": 300,
        "quotas": (2, 2, 1),
        "questions": [
            (
                "Quel port TCP est utilise par defaut pour HTTPS ?",
                ["22", "80", "443", "5432"],
                2,
                Difficulty.FACILE,
            ),
            (
                "Quel service traduit un nom de domaine en adresse IP ?",
                ["DHCP", "DNS", "ARP", "SNMP"],
                1,
                Difficulty.FACILE,
            ),
            (
                "Combien de couches comporte le modele OSI ?",
                ["4", "5", "7", "9"],
                2,
                Difficulty.FACILE,
            ),
            (
                "Quelle est la principale difference entre TCP et UDP ?",
                [
                    "TCP est oriente connexion avec controle de fiabilite, UDP est sans connexion",
                    "UDP est toujours chiffre",
                    "TCP fonctionne uniquement en Wi-Fi",
                    "UDP utilise des adresses MAC",
                ],
                0,
                Difficulty.MOYEN,
            ),
            (
                "A quelle couche OSI opere un routeur IP classique ?",
                ["Couche 1 (Physique)", "Couche 2 (Liaison)", "Couche 3 (Reseau)", "Couche 7"],
                2,
                Difficulty.MOYEN,
            ),
            (
                "Combien d'adresses hotes utilisables offre un sous-reseau IPv4 /24 ?",
                ["256", "254", "128", "512"],
                1,
                Difficulty.MOYEN,
            ),
            (
                "Dans le 3-way handshake TCP, quelle est la sequence exacte des drapeaux ?",
                [
                    "SYN -> SYN-ACK -> ACK",
                    "ACK -> SYN -> FIN",
                    "FIN -> ACK -> SYN",
                    "PUSH -> SYN -> RST",
                ],
                0,
                Difficulty.DIFFICILE,
            ),
        ],
    },
    {
        "title": "Bases de Donnees Relationnelles & PostgreSQL",
        "description": "Normalisation, jointures SQL, transactions ACID, index B-Tree et JSONB.",
        "category": Category.BASES_DE_DONNEES,
        "duration": 300,
        "quotas": (2, 2, 1),
        "questions": [
            (
                "Que garantit une cle primaire (PRIMARY KEY) sur une table ?",
                [
                    "Unicite et non-nullite de chaque ligne",
                    "Tri alphabetique automatique",
                    "Chiffrement des colonnes",
                    "Sauvegarde sur le cloud",
                ],
                0,
                Difficulty.FACILE,
            ),
            (
                "Quelle clause SQL filtre les lignes avant un GROUP BY ?",
                ["HAVING", "WHERE", "ORDER BY", "LIMIT"],
                1,
                Difficulty.FACILE,
            ),
            (
                "Que signifie le 'A' dans les proprietes ACID d'une transaction ?",
                ["Asynchrone", "Atomicite", "Authentification", "Agregat"],
                1,
                Difficulty.FACILE,
            ),
            (
                "Quelle jointure retourne toutes les lignes de gauche meme sans correspondance "
                "a droite ?",
                ["INNER JOIN", "LEFT JOIN", "CROSS JOIN", "SELF JOIN"],
                1,
                Difficulty.MOYEN,
            ),
            (
                "Dans PostgreSQL, quel type permet d'indexer efficacement des documents JSON ?",
                ["TEXT", "JSONB", "VARCHAR", "BYTEA"],
                1,
                Difficulty.MOYEN,
            ),
            (
                "Quel est le role d'une contrainte FOREIGN KEY avec ON DELETE CASCADE ?",
                [
                    "Supprimer automatiquement les lignes enfants lorsque le parent est supprime",
                    "Empecher toute insertion",
                    "Dupliquer la table",
                    "Desactiver les index",
                ],
                0,
                Difficulty.MOYEN,
            ),
            (
                "Quel type d'index PostgreSQL est utilise par defaut pour les comparaisons "
                "<, <=, =, >=, > et ORDER BY ?",
                ["B-Tree", "BRIN uniquement", "Hash uniquement", "Full-Text"],
                0,
                Difficulty.DIFFICILE,
            ),
        ],
    },
    {
        "title": "Technical English for Software Engineers",
        "description": (
            "Grammar, technical vocabulary, code review expressions and reading comprehension."
        ),
        "category": Category.ANGLAIS,
        "duration": 240,
        "quotas": (2, 2, 1),
        "questions": [
            (
                "Choose the correct sentence:",
                [
                    "The server have started.",
                    "The server has started.",
                    "The server starting now.",
                    "The server is start.",
                ],
                1,
                Difficulty.FACILE,
            ),
            (
                "What does the technical term 'deprecated' mean?",
                [
                    "Brand new and recommended",
                    "Discouraged and scheduled for removal",
                    "Encrypted with SSL",
                    "Compressed into a zip",
                ],
                1,
                Difficulty.FACILE,
            ),
            (
                "Select the synonym of 'scalable':",
                ["Fragile", "Expandable", "Outdated", "Static"],
                1,
                Difficulty.FACILE,
            ),
            (
                "Complete: 'If the unit tests ___ earlier, the bug would not have reached prod.'",
                ["ran", "had run", "will run", "run"],
                1,
                Difficulty.MOYEN,
            ),
            (
                "In agile software teams, what is a 'bottleneck'?",
                [
                    "A stage that slows down the entire workflow",
                    "A backup database server",
                    "A style guide",
                    "A deployment key",
                ],
                0,
                Difficulty.MOYEN,
            ),
            (
                "Which phrase best describes an 'idempotent' API operation?",
                [
                    "Calling it multiple times produces the same state as calling it once",
                    "It runs twice as fast on Linux",
                    "It always returns 500",
                    "It requires no network",
                ],
                0,
                Difficulty.MOYEN,
            ),
            (
                "Identify the grammatically correct formal sentence:",
                [
                    "Neither the logs nor the metric indicate a leak.",
                    "Neither the logs nor the metric indicates a leak.",
                    "Neither the logs or the metric indicates a leak.",
                    "Neither the logs nor the metric are indicating a leak yesterday.",
                ],
                1,
                Difficulty.DIFFICILE,
            ),
        ],
    },
    {
        "title": "Culture Generale, Sciences & Histoire du Numerique",
        "description": (
            "Grandes inventions scientifiques, geographie, histoire de l'informatique et "
            "culture universelle."
        ),
        "category": Category.CULTURE_GENERALE,
        "duration": 240,
        "quotas": (2, 2, 1),
        "questions": [
            (
                "Qui est largement consideree comme la premiere programmeuse informatique ?",
                ["Ada Lovelace", "Marie Curie", "Rosalind Franklin", "Katherine Johnson"],
                0,
                Difficulty.FACILE,
            ),
            (
                "Quelle est la capitale de l'Algerie ?",
                ["Oran", "Constantine", "Alger", "Tlemcen"],
                2,
                Difficulty.FACILE,
            ),
            (
                "En quelle annee le World Wide Web a-t-il ete invente au CERN ?",
                ["1969", "1989", "2001", "2010"],
                1,
                Difficulty.FACILE,
            ),
            (
                "Qui a formule le concept de machine universelle en 1936 ?",
                ["Alan Turing", "Isaac Newton", "Galileo Galilei", "Nikola Tesla"],
                0,
                Difficulty.MOYEN,
            ),
            (
                "Quel est le plus grand ocean de la planete Terre ?",
                ["Atlantique", "Indien", "Pacifique", "Arctique"],
                2,
                Difficulty.MOYEN,
            ),
            (
                "Quel prix prestigieux est considere comme le 'Nobel de l'informatique' ?",
                ["Prix Turing", "Prix Goncourt", "Prix Pritzker", "Medaille d'or olympique"],
                0,
                Difficulty.MOYEN,
            ),
            (
                "Quel mathematicien du IXe siecle a donne son nom au mot 'algorithme' ?",
                ["Al-Khwarizmi", "Euclide", "Pythagore", "Descartes"],
                0,
                Difficulty.DIFFICILE,
            ),
        ],
    },
]


def _seed_attempt(
    db: Session,
    *,
    quiz: Quiz,
    questions: list[Question],
    student: User,
    minutes_ago: int,
    duration_taken: int,
    correct_flags: list[bool | None],
    rejected: bool = False,
) -> None:
    existing = db.scalar(
        select(Tentative).where(
            Tentative.quiz_id == quiz.id,
            Tentative.student_id == student.id,
        )
    )
    if existing is not None:
        return

    now = datetime.now(UTC)
    started_at = now - timedelta(minutes=minutes_ago)
    deadline_at = started_at + timedelta(
        seconds=quiz.duration_max_seconds + quiz.network_margin_seconds
    )

    drawn = questions[:5]
    if rejected:
        tentative = Tentative(
            quiz_id=quiz.id,
            student_id=student.id,
            started_at=started_at,
            submitted_at=deadline_at + timedelta(seconds=25),
            deadline_at=deadline_at,
            score=None,
            status=TentativeStatus.REJETEE,
            rejection_reason="TIME_EXCEEDED",
        )
        db.add(tentative)
        db.flush()
        for idx, q in enumerate(drawn):
            db.add(
                TentativeQuestion(
                    tentative_id=tentative.id,
                    question_id=q.id,
                    order_index=idx,
                    selected_index=None,
                    is_correct=None,
                )
            )
        return

    score = Decimal("0.00")
    for flag in correct_flags:
        if flag is True:
            score += Decimal(quiz.correct_points)
        elif flag is False:
            score += Decimal(quiz.wrong_points)

    tentative = Tentative(
        quiz_id=quiz.id,
        student_id=student.id,
        started_at=started_at,
        submitted_at=started_at + timedelta(seconds=duration_taken),
        deadline_at=deadline_at,
        score=score.quantize(Decimal("0.01")),
        status=TentativeStatus.CORRIGEE,
    )
    db.add(tentative)
    db.flush()

    for idx, q in enumerate(drawn):
        flag = correct_flags[idx] if idx < len(correct_flags) else None
        if flag is True:
            selected = q.correct_index
        elif flag is False:
            selected = (q.correct_index + 1) % 4
        else:
            selected = None

        db.add(
            TentativeQuestion(
                tentative_id=tentative.id,
                question_id=q.id,
                order_index=idx,
                selected_index=selected,
                is_correct=flag,
            )
        )


def seed_database() -> None:
    """Populate realistic demo accounts, 11 categorized quizzes, 77 QCMs, and rich attempts."""
    with SessionLocal() as db:
        teacher1 = _get_or_create_user(
            db,
            email="teacher@quizarena.dz",
            full_name="Prof. Amira Benali",
            password="Teacher123!",
            role=UserRole.ENSEIGNANT,
            avatar_url="https://api.dicebear.com/7.x/initials/svg?seed=Amira+Benali&backgroundColor=4f46e5",
            bio=(
                "Enseignante en Genie Logiciel, Architecture Web et Bases de Donnees. "
                "Passionnee par l'evaluation interactive et les bonnes pratiques DevOps."
            ),
        )
        _get_or_create_user(
            db,
            email="teacher2@quizarena.dz",
            full_name="Prof. Sofiane Meziane",
            password="Teacher123!",
            role=UserRole.ENSEIGNANT,
            avatar_url="https://api.dicebear.com/7.x/initials/svg?seed=Sofiane+Meziane&backgroundColor=7c3aed",
            bio="Maitre de conferences en Intelligence Artificielle et Cybersecurite.",
        )

        students = [
            _get_or_create_user(
                db,
                email="student1@quizarena.dz",
                full_name="Yasmine Khelifi",
                password="Student123!",
                role=UserRole.ETUDIANT,
                avatar_url="https://api.dicebear.com/7.x/initials/svg?seed=Yasmine+Khelifi&backgroundColor=059669",
                bio=(
                    "Etudiante en Master Informatique, passionnee par le Machine Learning "
                    "et FastAPI."
                ),
            ),
            _get_or_create_user(
                db,
                email="student2@quizarena.dz",
                full_name="Karim Mansouri",
                password="Student123!",
                role=UserRole.ETUDIANT,
                avatar_url="https://api.dicebear.com/7.x/initials/svg?seed=Karim+Mansouri&backgroundColor=0284c7",
                bio=(
                    "Etudiant en Ingenierie Logicielle, interesse par React, SQL et "
                    "les systemes distribues."
                ),
            ),
            _get_or_create_user(
                db,
                email="student3@quizarena.dz",
                full_name="Lina Haddad",
                password="Student123!",
                role=UserRole.ETUDIANT,
                avatar_url="https://api.dicebear.com/7.x/initials/svg?seed=Lina+Haddad&backgroundColor=d97706",
                bio="Etudiante en Cybersecurite et Reseaux, fan de CTF et d'architecture reseau.",
            ),
            _get_or_create_user(
                db,
                email="student4@quizarena.dz",
                full_name="Mehdi Boudiaf",
                password="Student123!",
                role=UserRole.ETUDIANT,
                avatar_url="https://api.dicebear.com/7.x/initials/svg?seed=Mehdi+Boudiaf&backgroundColor=e11d48",
                bio="Etudiant en Mathematiques Appliquees et Science des Donnees.",
            ),
            _get_or_create_user(
                db,
                email="student5@quizarena.dz",
                full_name="Sara Touati",
                password="Student123!",
                role=UserRole.ETUDIANT,
                avatar_url="https://api.dicebear.com/7.x/initials/svg?seed=Sara+Touati&backgroundColor=0d9488",
                bio="Etudiante en Physique-Chimie et Calcul Scientifique.",
            ),
            _get_or_create_user(
                db,
                email="student6@quizarena.dz",
                full_name="Amine Cherif",
                password="Student123!",
                role=UserRole.ETUDIANT,
                avatar_url="https://api.dicebear.com/7.x/initials/svg?seed=Amine+Cherif&backgroundColor=2563eb",
                bio="Etudiant en Licence Informatique preparant les examens de fin de semestre.",
            ),
        ]

        created_quizzes: list[tuple[Quiz, list[Question]]] = []

        for spec in QUIZ_CATALOG:
            quiz = db.scalar(
                select(Quiz).where(
                    Quiz.title == spec["title"],
                    Quiz.created_by_id == teacher1.id,
                )
            )
            if quiz is None:
                f_q, m_q, d_q = spec["quotas"]
                quiz = Quiz(
                    title=spec["title"],
                    description=spec["description"],
                    category=spec["category"],
                    duration_max_seconds=spec["duration"],
                    network_margin_seconds=5,
                    correct_points=Decimal("2.00"),
                    wrong_points=Decimal("-0.50"),
                    facile_count=f_q,
                    moyen_count=m_q,
                    difficile_count=d_q,
                    created_by_id=teacher1.id,
                    is_published=True,
                )
                db.add(quiz)
                db.flush()

                q_objs = [
                    Question(
                        quiz_id=quiz.id,
                        text=q_text,
                        choices_json=q_choices,
                        correct_index=q_correct,
                        difficulty=q_diff,
                        category=spec["category"],
                        points=Decimal("2.00"),
                        source=QuestionSource.MANUAL,
                    )
                    for (q_text, q_choices, q_correct, q_diff) in spec["questions"]
                ]
                db.add_all(q_objs)
                db.flush()
            else:
                q_objs = list(db.scalars(select(Question).where(Question.quiz_id == quiz.id)).all())
            created_quizzes.append((quiz, q_objs))

        # Populate diverse completed attempts across students & categories for rich charts/ranks
        score_patterns: list[list[bool | None]] = [
            [True, True, True, True, True],  # 10.00
            [True, True, True, True, False],  # 7.50
            [True, True, True, True, None],  # 8.00
            [True, True, True, False, False],  # 5.00
            [True, True, False, True, False],  # 5.00
            [True, True, True, None, None],  # 6.00
            [True, False, True, False, None],  # 3.00
        ]

        # student1 has 6 varied attempts across categories (great profile charts & badges!)
        student1_plan = [
            (0, 240, 130, score_patterns[0], False),  # INFORMATIQUE: 10.00
            (1, 200, 175, score_patterns[2], False),  # MATHEMATIQUES: 8.00
            (4, 160, 145, score_patterns[1], False),  # PROGRAMMATION: 7.50
            (5, 120, 155, score_patterns[0], False),  # IA: 10.00
            (6, 80, 190, score_patterns[5], False),  # CYBERSECURITE: 6.00
            (8, 45, 160, score_patterns[1], False),  # BASES_DE_DONNEES: 7.50
            (7, 20, 320, [], True),  # RESEAUX: REJETEE (TIME_EXCEEDED)
        ]
        for q_idx, mins_ago, dur, pattern, is_rej in student1_plan:
            quiz, qs = created_quizzes[q_idx]
            _seed_attempt(
                db,
                quiz=quiz,
                questions=qs,
                student=students[0],
                minutes_ago=mins_ago,
                duration_taken=dur,
                correct_flags=pattern,
                rejected=is_rej,
            )

        # Other 5 students complete overlapping subsets so every category leaderboard is lively
        other_plans = [
            (1, [0, 1, 2, 4, 5, 6, 8]),
            (2, [0, 3, 4, 5, 7, 9, 10]),
            (3, [0, 1, 5, 6, 7, 8]),
            (4, [1, 2, 3, 6, 9, 10]),
            (5, [0, 2, 4, 7, 8, 10]),
        ]
        for s_idx, quiz_indices in other_plans:
            student = students[s_idx]
            for pos, q_idx in enumerate(quiz_indices):
                quiz, qs = created_quizzes[q_idx]
                pattern = score_patterns[(s_idx + pos) % len(score_patterns)]
                _seed_attempt(
                    db,
                    quiz=quiz,
                    questions=qs,
                    student=student,
                    minutes_ago=300 - (s_idx * 25) - (pos * 12),
                    duration_taken=110 + (s_idx * 15) + (pos * 10),
                    correct_flags=pattern,
                )

        db.commit()
        print(
            f"QuizArena seeded successfully: {len(created_quizzes)} categorized quizzes, "
            f"{sum(len(qs) for _, qs in created_quizzes)} questions, {len(students)} students."
        )


if __name__ == "__main__":
    seed_database()
