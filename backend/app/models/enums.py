"""Domain enumeration types."""

from enum import StrEnum


class UserRole(StrEnum):
    ENSEIGNANT = "ENSEIGNANT"
    ETUDIANT = "ETUDIANT"


class Difficulty(StrEnum):
    FACILE = "FACILE"
    MOYEN = "MOYEN"
    DIFFICILE = "DIFFICILE"


class Category(StrEnum):
    MATHEMATIQUES = "MATHEMATIQUES"
    PHYSIQUE = "PHYSIQUE"
    CHIMIE = "CHIMIE"
    INFORMATIQUE = "INFORMATIQUE"
    PROGRAMMATION = "PROGRAMMATION"
    IA = "IA"
    CYBERSECURITE = "CYBERSECURITE"
    RESEAUX = "RESEAUX"
    BASES_DE_DONNEES = "BASES_DE_DONNEES"
    ANGLAIS = "ANGLAIS"
    CULTURE_GENERALE = "CULTURE_GENERALE"


class QuestionSource(StrEnum):
    MANUAL = "MANUAL"
    CSV = "CSV"
    JSON = "JSON"
    OPENTDB = "OPENTDB"


class TentativeStatus(StrEnum):
    EN_COURS = "EN_COURS"
    SOUMISE = "SOUMISE"
    CORRIGEE = "CORRIGEE"
    REJETEE = "REJETEE"
