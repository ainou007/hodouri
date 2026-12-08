# BUSINESS REQUIREMENTS DOCUMENT (BRD)
## Application Mobile de Gestion des Absences Scolaires

**Version :** 1.0  
**Statut :** Draft – À valider  
**Type de document :** Business Requirements Document  
**Plateforme :** Application mobile Android / iOS  
**Langue de référence :** Français

---

# 1. Présentation du projet

## 1.1. Contexte

Le projet consiste à développer une application mobile destinée aux établissements scolaires pour faciliter la gestion des absences, des retards et des présences des élèves.

L'application permettra au responsable des absences de centraliser les informations des élèves, des parents, des classes et des années scolaires, tout en assurant le suivi quotidien de l'assiduité.

Le système sera conçu pour fonctionner principalement hors ligne, sans dépendance obligatoire à un serveur externe.

## 1.2. Objectifs du projet

Les principaux objectifs sont :

- Digitaliser la gestion des absences scolaires.
- Réduire le temps consacré au suivi quotidien des élèves.
- Faciliter la communication avec les parents via WhatsApp.
- Centraliser les informations des élèves et de leurs responsables légaux.
- Conserver l'historique des absences sur plusieurs années scolaires.
- Fournir des statistiques et des rapports.
- Permettre une utilisation simple, rapide et flexible.
- Proposer une solution commercialisable avec un système d'activation.

## 1.3. Périmètre du produit

Le produit sera une application mobile installée individuellement dans chaque établissement.

**Principe fondamental :**

Une installation = Un établissement scolaire = Une base de données indépendante.

Aucune gestion multi-établissements ne sera intégrée dans une même base de données.

---

# 2. Parties prenantes et utilisateurs

## 2.1. Utilisateur principal

**Responsable des absences**

Il sera le seul utilisateur opérationnel de l'application.

Ses responsabilités :

- Gérer les élèves.
- Gérer les parents.
- Organiser les classes.
- Gérer les années scolaires.
- Enregistrer les présences et les absences.
- Gérer les retards et les justificatifs.
- Préparer les notifications WhatsApp.
- Consulter les statistiques.
- Générer les rapports.
- Effectuer les sauvegardes.

## 2.2. Administrateur de l'application

Le propriétaire ou développeur du produit sera responsable de :

- Générer les codes d'activation.
- Définir le type d'activation.
- Gérer les activations à durée limitée.
- Fournir des codes de renouvellement.
- Assurer la maintenance et les mises à jour du produit.

Les fonctions de génération des codes seront séparées de l'application scolaire.

## 2.3. Parents

Les parents ne disposeront pas de comptes dans l'application.

Leurs coordonnées seront enregistrées par le responsable des absences.

Ils pourront recevoir des messages WhatsApp préparés par l'application et envoyés manuellement par le responsable.

---

# 3. Exigences fonctionnelles

## 3.1. Gestion du profil de l'établissement

**FR-001 :** Le système doit permettre de renseigner les informations de l'établissement.

Informations :

- Nom de l'établissement.
- Adresse.
- Téléphone.
- Adresse e-mail.
- Logo.
- Informations complémentaires.

Ces informations pourront être utilisées dans les rapports et les documents exportés.

## 3.2. Gestion des années scolaires

**FR-002 :** Le système doit permettre de créer plusieurs années scolaires.

**FR-003 :** Une seule année scolaire peut être définie comme année courante.

**FR-004 :** Les années précédentes doivent rester accessibles en consultation.

**FR-005 :** Le système doit conserver les inscriptions et les absences historiques même après le changement d'année scolaire.

Exemple :

- 2025-2026
- 2026-2027
- 2027-2028

## 3.3. Gestion des niveaux et des classes

**FR-006 :** Le système doit permettre de créer et modifier les niveaux scolaires.

**FR-007 :** Le système doit permettre de créer des classes pour chaque année scolaire.

**FR-008 :** Une classe doit être associée à un niveau.

**FR-009 :** Le système doit permettre de modifier les noms et les caractéristiques des classes.

**FR-010 :** Les classes des anciennes années scolaires doivent être conservées dans l'historique.

Exemples de niveaux :

- Préscolaire.
- Primaire.
- Collège.
- Lycée.

Ces exemples ne constituent pas une liste obligatoire ou limitative.

## 3.4. Gestion des élèves

**FR-011 :** Le système doit permettre d'ajouter un élève.

**FR-012 :** Le système doit permettre de modifier les informations d'un élève.

**FR-013 :** Le système doit permettre de consulter la fiche complète d'un élève.

**FR-014 :** Le système doit permettre d'associer un élève à une classe pour une année scolaire donnée.

**FR-015 :** Le système doit permettre de transférer un élève vers une autre classe.

**FR-016 :** Le système doit conserver l'historique des inscriptions.

Informations principales :

- Nom.
- Prénom.
- Date de naissance.
- Sexe.
- Code ou matricule de l'élève.
- Photo facultative.
- Notes.
- Statut.

## 3.5. Gestion des parents et responsables légaux

**FR-017 :** Le système doit permettre d'enregistrer les informations des parents.

**FR-018 :** Un élève peut être associé à son père, sa mère ou ses deux parents.

**FR-019 :** Un parent peut être associé à plusieurs élèves.

**FR-020 :** Le système doit permettre de définir un contact principal pour chaque élève.

**FR-021 :** Le numéro de téléphone doit être unique pour chaque fiche parent.

**FR-022 :** Le système doit permettre de modifier les coordonnées d'un parent sans perdre ses associations avec les élèves.

Informations :

- Nom.
- Prénom.
- Numéro de téléphone.
- E-mail facultatif.
- Adresse facultative.
- Relation avec l'élève.
- Préférence de notification.

## 3.6. Gestion flexible des présences et absences

**FR-023 :** Le système doit permettre d'enregistrer les présences des élèves.

**FR-024 :** Le système doit permettre d'enregistrer les absences.

**FR-025 :** Le système doit permettre d'enregistrer les retards.

**FR-026 :** Le système doit permettre de définir différents modes de suivi.

Modes envisagés :

1. Suivi quotidien.
2. Suivi par demi-journée.
3. Suivi par séance ou période.
4. Suivi à l'entrée et à la sortie.

Le mode de suivi doit pouvoir être adapté à l'organisation de chaque établissement.

**FR-027 :** Le système doit permettre de définir les horaires et les séances.

**FR-028 :** Le système doit permettre de modifier un enregistrement d'assiduité.

**FR-029 :** Le système doit conserver la date, l'heure et les informations de chaque enregistrement.

**FR-030 :** Le système doit empêcher l'enregistrement en double d'un même élève pour une même séance.

Statuts par défaut :

- Présent.
- Absent.
- En retard.
- Excusé.

La liste doit pouvoir être configurée.

## 3.7. Gestion des justificatifs

**FR-031 :** Le système doit permettre d'ajouter un justificatif à une absence.

**FR-032 :** Le système doit permettre d'enregistrer le motif de l'absence.

**FR-033 :** Le système doit permettre d'associer un justificatif à un parent.

**FR-034 :** Le système doit permettre de joindre un document ou une image.

**FR-035 :** Le responsable doit pouvoir définir le statut du justificatif :

- En attente.
- Accepté.
- Refusé.

## 3.8. Notifications WhatsApp

**FR-036 :** Le système doit permettre de préparer un message WhatsApp à partir d'une absence.

**FR-037 :** Le message doit contenir automatiquement les informations pertinentes :

- Nom et prénom de l'élève.
- Classe.
- Date de l'absence.
- Type d'absence.
- Nom de l'établissement, si configuré.

**FR-038 :** Le système doit permettre de choisir le destinataire :

- Père.
- Mère.
- Responsable légal.

**FR-039 :** Le système doit ouvrir WhatsApp avec le numéro et le message prérempli.

**FR-040 :** L'envoi doit être effectué manuellement par le responsable.

**FR-041 :** Le système doit enregistrer l'historique des messages préparés et ouverts.

**FR-042 :** Le système ne doit pas considérer automatiquement un message comme envoyé ou livré.

## 3.9. Tableau de bord et statistiques

**FR-043 :** Le système doit proposer un tableau de bord.

Indicateurs envisagés :

- Nombre total d'élèves.
- Nombre de présents.
- Nombre d'absents.
- Nombre de retards.
- Taux de présence.
- Nombre d'absences justifiées.
- Nombre d'absences non justifiées.

**FR-044 :** Les statistiques doivent pouvoir être filtrées par :

- Date.
- Période.
- Classe.
- Niveau.
- Année scolaire.
- Élève.

**FR-045 :** Le système doit permettre de consulter l'historique d'assiduité d'un élève.

## 3.10. Rapports et exports

**FR-046 :** Le système doit permettre de générer des rapports d'absences.

**FR-047 :** Les rapports doivent pouvoir être filtrés par classe, période et année scolaire.

**FR-048 :** Le système doit permettre d'exporter les données dans des formats adaptés, notamment PDF et Excel.

**FR-049 :** Les documents doivent pouvoir intégrer les informations de l'établissement.

Les modèles de rapports seront définis pendant la conception détaillée.

## 3.11. Sauvegarde et restauration

**FR-050 :** Le système doit permettre de sauvegarder la base de données locale.

**FR-051 :** Le système doit permettre de restaurer une sauvegarde.

**FR-052 :** Les sauvegardes doivent préserver les données historiques et les relations entre les tables.

**FR-053 :** Le système doit permettre de transférer les données vers un nouveau téléphone via une procédure de sauvegarde et de restauration.

**FR-054 :** Le système doit avertir l'utilisateur avant une opération de restauration susceptible de remplacer les données existantes.

---

# 4. Exigences relatives à l'activation et à la commercialisation

## 4.1. Modèle d'activation

L'application utilisera un système d'activation par code.

Deux types de codes sont prévus :

**Type 1 : Activation Lifetime**

- Activation sans date d'expiration.
- Liée à un seul appareil.

**Type 2 : Activation 3 mois**

- Activation valable pendant trois mois calendaires.
- Liée à un seul appareil.
- Expiration automatique à la fin de la période.

La date de départ de la période sera la date de première activation valide.

## 4.2. Génération des codes

**FR-055 :** Le propriétaire doit disposer d'un outil indépendant pour générer les codes.

**FR-056 :** L'outil doit permettre de sélectionner le type d'activation.

**FR-057 :** L'outil doit associer le code à un identifiant d'appareil.

**FR-058 :** Les codes doivent être signés cryptographiquement.

**FR-059 :** L'application doit vérifier la signature à l'aide d'une clé publique intégrée.

La clé privée ne doit jamais être intégrée dans l'application mobile.

## 4.3. Expiration et renouvellement

**FR-060 :** À l'expiration, l'application doit afficher un écran de blocage.

**FR-061 :** L'écran doit informer l'utilisateur que la période d'activation est expirée.

**FR-062 :** L'écran doit inviter l'utilisateur à contacter le propriétaire de l'application.

**FR-063 :** Un bouton WhatsApp doit permettre de contacter directement le propriétaire.

**FR-064 :** L'application doit permettre la saisie d'un nouveau code valide.

**FR-065 :** Après validation du nouveau code, l'accès aux fonctionnalités doit être rétabli.

Les données scolaires ne doivent pas être supprimées lors de l'expiration de l'activation.

## 4.4. Sécurité de l'activation

L'application doit prévoir :

- Vérification de la signature.
- Vérification du Device ID.
- Vérification du type d'activation.
- Vérification de la date d'expiration.
- Protection contre les modifications simples de la base locale.
- Protection raisonnable contre le changement frauduleux de l'horloge du téléphone.

Une activation entièrement hors ligne ne peut pas garantir une protection absolue contre la modification de l'application ou de son environnement d'exécution.

---

# 5. Exigences non fonctionnelles

## 5.1. Performance

- L'application doit rester réactive lors des opérations courantes.
- La recherche d'élèves doit être rapide.
- L'enregistrement d'une absence doit être immédiat.
- Les écrans principaux doivent être optimisés pour un usage quotidien.

## 5.2. Disponibilité et fonctionnement hors ligne

- Les fonctions principales doivent fonctionner sans connexion Internet.
- La base de données doit être stockée localement.
- Internet ne doit être nécessaire que pour les fonctionnalités qui en dépendent, notamment WhatsApp et certaines opérations de mise à jour.

## 5.3. Sécurité et confidentialité

- Les données doivent être protégées contre les accès non autorisés.
- Les données personnelles doivent être traitées de manière confidentielle.
- Les opérations sensibles doivent être contrôlées.
- Les sauvegardes doivent pouvoir être protégées.
- Les permissions mobiles doivent être limitées aux besoins de l'application.

## 5.4. Compatibilité

L'application doit être conçue pour les téléphones mobiles Android et iOS, selon les versions minimales qui seront définies dans les spécifications techniques.

## 5.5. Maintenabilité

- Le code doit être organisé par modules fonctionnels.
- Les mises à jour de la base de données doivent être gérées par migrations.
- Les évolutions futures ne doivent pas compromettre les données historiques.

---

# 6. Architecture fonctionnelle et technique envisagée

## 6.1. Architecture générale

- Application mobile.
- Base de données locale SQLite.
- Module de gestion des élèves.
- Module de gestion des parents.
- Module de gestion des années scolaires et des classes.
- Module de gestion de l'assiduité.
- Module WhatsApp.
- Module statistiques et rapports.
- Module sauvegarde et restauration.
- Module activation.

## 6.2. Base de données

Chaque installation possède sa propre base SQLite.

Les principales entités sont :

- school_profile
- academic_years
- levels
- classes
- students
- parents
- student_parents
- enrollments
- attendance_statuses
- attendance_sessions
- attendance_records
- justifications
- message_logs
- app_settings
- audit_logs
- app_activation
- schema_versions

## 6.3. Absence de serveur obligatoire

Le fonctionnement quotidien ne nécessite pas de backend centralisé.

Les données restent sur le téléphone de l'établissement.

La synchronisation multi-appareils n'est pas incluse dans le périmètre initial.

---

# 7. Règles de gestion

| Référence | Règle |
|---|---|
| BR-001 | Une installation correspond à un établissement. |
| BR-002 | Une installation utilise une base SQLite indépendante. |
| BR-003 | Un seul responsable utilise l'application au quotidien. |
| BR-004 | Un élève peut avoir plusieurs parents associés. |
| BR-005 | Un parent peut être associé à plusieurs élèves. |
| BR-006 | Chaque numéro de parent doit être unique dans la base de l'établissement. |
| BR-007 | Un élève peut avoir plusieurs inscriptions au fil des années scolaires. |
| BR-008 | Les historiques scolaires ne doivent pas être supprimés lors du changement d'année. |
| BR-009 | Une seule année scolaire est considérée comme courante. |
| BR-010 | Une absence est enregistrée dans un contexte de séance ou de période défini. |
| BR-011 | Un même élève ne peut pas avoir deux enregistrements identiques pour la même séance. |
| BR-012 | Une notification WhatsApp est préparée, puis envoyée manuellement. |
| BR-013 | Un code d'activation est lié à un seul appareil. |
| BR-014 | Une activation de trois mois expire après trois mois calendaires. |
| BR-015 | Une activation Lifetime ne possède pas de date d'expiration. |
| BR-016 | L'expiration bloque l'accès normal à l'application. |
| BR-017 | L'expiration ne doit pas supprimer les données scolaires. |

---

# 8. Périmètre du MVP

La première version doit se concentrer sur les fonctionnalités essentielles.

## Inclus dans le MVP

1. Profil de l'établissement.
2. Gestion des années scolaires.
3. Gestion des niveaux et classes.
4. Gestion des élèves.
5. Gestion des parents.
6. Association élèves-parents.
7. Inscription des élèves par année scolaire.
8. Gestion flexible des présences et absences.
9. Gestion des justificatifs.
10. Notifications WhatsApp.
11. Tableau de bord de base.
12. Historique des absences.
13. Sauvegarde et restauration.
14. Activation Lifetime et 3 mois.

## À définir pour les versions suivantes

- Synchronisation entre plusieurs téléphones.
- Portail parents.
- Comptes enseignants.
- Notifications automatisées.
- Intégrations avec des systèmes scolaires externes.
- Gestion avancée des emplois du temps.
- Rapports personnalisés avancés.

---

# 9. Critères d'acceptation

Le produit sera considéré comme conforme aux exigences principales lorsque :

1. Le responsable peut créer et gérer les élèves.
2. Le responsable peut associer plusieurs parents à un élève.
3. Le système empêche les doublons de numéros de téléphone.
4. Le responsable peut créer des années scolaires et des classes.
5. Les historiques restent accessibles après un changement d'année.
6. Le responsable peut enregistrer les présences, absences et retards.
7. Le système permet plusieurs modes de suivi de l'assiduité.
8. Le responsable peut préparer une notification WhatsApp.
9. Le responsable peut consulter les statistiques.
10. Le responsable peut sauvegarder et restaurer les données.
11. Un code valide active correctement l'application.
12. Un code lié à un autre appareil est refusé.
13. Une activation expirée bloque l'utilisation normale.
14. Un nouveau code valide réactive l'application.

---

# 10. Risques et points de vigilance

| Risque | Mesure envisagée |
|---|---|
| Perte ou panne du téléphone | Sauvegarde et restauration |
| Modification de l'horloge | Contrôles locaux anti-retour de date |
| Perte de la clé privée | Sauvegarde sécurisée hors application |
| Perte de la base de données | Rappels de sauvegarde |
| Mauvaise saisie d'un numéro | Validation et normalisation |
| Suppression accidentelle | Confirmation et historique des opérations |
| Évolution des besoins scolaires | Architecture flexible et paramétrable |

---

# 11. Hypothèses et décisions restant à valider

Les éléments suivants devront être précisés avant la finalisation des spécifications détaillées :

1. Framework mobile : Flutter, React Native ou autre.
2. Versions minimales Android et iOS.
3. Durée et conditions de la période d'essai.
4. Politique commerciale et prix des activations.
5. Accès aux données et possibilité d'export après expiration.
6. Formats exacts des rapports.
7. Modèles de messages WhatsApp.
8. Règles détaillées des différents modes de présence.
9. Stratégie de sauvegarde et emplacement des fichiers.
10. Politique de protection des données personnelles.

---

# 12. Conclusion

Cette application vise à fournir aux établissements scolaires une solution mobile simple, flexible et autonome pour gérer l'assiduité des élèves.

Le produit reposera sur une architecture locale SQLite, un fonctionnement hors ligne, une gestion historique des années scolaires et une communication avec les parents via WhatsApp.

Le présent document constitue la base métier du projet. Il servira de référence pour élaborer les spécifications fonctionnelles détaillées (FSD), les spécifications techniques (TSD), le modèle de données SQL et les plans de tests.

**Fin du document — BRD Version 1.0**