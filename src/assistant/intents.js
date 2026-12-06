import { formatEuro, parseAmount } from './money.js';

/**
 * Base de connaissances de LEXI.
 * Chaque intention (intent) décrit un sujet du quotidien : des mots-clés
 * normalisés (sans accent, en minuscules) et une réponse structurée.
 * Aucun service externe n'est nécessaire : les réponses sont déterministes.
 */

export const categories = [
  { id: 'budget', label: 'Budget & argent', icon: '💶' },
  { id: 'admin', label: 'Démarches', icon: '🗂️' },
  { id: 'sante', label: 'Santé & bien-être', icon: '🩺' },
  { id: 'maison', label: 'Maison & cuisine', icon: '🏠' },
  { id: 'travail', label: 'Travail & études', icon: '💼' },
  { id: 'famille', label: 'Famille & relations', icon: '🤝' },
  { id: 'numerique', label: 'Numérique', icon: '🔐' },
  { id: 'quotidien', label: 'Organisation', icon: '📅' },
];

const GENERAL_DISCLAIMER =
  "LEXI donne des repères généraux pour t'organiser : ce n'est ni un avis médical, ni un conseil juridique ou financier personnalisé.";
const HEALTH_DISCLAIMER =
  "LEXI ne remplace pas un professionnel de santé. En cas de symptôme inquiétant ou qui s'aggrave, contacte un médecin (ou le 15 en urgence vitale).";

function reply({ title, intro, steps = [], tips = [], figures = [], resources = [], followUps = [], disclaimer = GENERAL_DISCLAIMER }) {
  return { title, intro, steps, tips, figures, resources, followUps, disclaimer };
}

export const intents = [
  {
    id: 'budget-epargne',
    category: 'budget',
    title: 'Reprendre la main sur ton budget',
    keywords: [
      'budget',
      'argent',
      'economiser',
      'economie',
      'epargne',
      'epargner',
      'depenses',
      'depense',
      'factures',
      'endettement',
      'dette',
      'dettes',
      'credit',
      'salaire',
      'gagne',
      'gagner',
      'budgeter',
      'revenus',
      'reste a vivre',
      '50 30 20',
      'decouvert',
      'fin du mois',
      'reduire mes depenses',
      'tenir mon budget',
    ],
    examples: ['Comment économiser chaque mois ?', 'Comment faire un budget quand on est serré ?'],
    build: ({ message }) => {
      const income = parseAmount(message);
      const figures = [];
      let intro =
        "Un budget utile n'est pas un tableur parfait : c'est une photo honnête de ce qui entre et de ce qui sort, mise à jour une fois par mois.";

      if (income && income >= 100 && income <= 100000) {
        const needs = Math.round(income * 0.5);
        const wants = Math.round(income * 0.3);
        const savings = income - needs - wants;
        figures.push(
          {
            label: 'Besoins (50 %)',
            value: formatEuro(needs),
            note: 'loyer, énergie, courses, transport, assurances',
          },
          {
            label: 'Envies (30 %)',
            value: formatEuro(wants),
            note: 'sorties, abonnements, vêtements',
          },
          {
            label: 'Épargne (20 %)',
            value: formatEuro(savings),
            note: 'virée le jour de la paie, pas à la fin du mois',
          },
        );
        intro = `Avec ${formatEuro(income)} par mois, la règle 50/30/20 donne ceci — à ajuster selon ton loyer et ta situation réelle.`;
      }

      return reply({
        title: income ? `Ton budget pour ${formatEuro(income)} par mois` : 'Clarifier ton budget en 20 minutes',
        intro,
        figures,
        steps: [
          'Pose la base : note toutes tes rentrées du mois (salaire, aides, petits revenus) et fais le total.',
          "Additionne tes charges fixes : loyer, énergie, assurances, abonnements, crédits, transport.",
          'Regarde les 3 derniers mois de relevés pour voir où part réellement le variable : courses, sorties, achats en ligne.',
          'Répartis avec la règle 50/30/20 (50 % besoins, 30 % envies, 20 % épargne), puis ajuste les pourcentages à ta réalité.',
          "Choisis une seule action pour ce mois-ci : un abonnement résilié, 20 € virés automatiquement le jour de la paie.",
        ],
        tips: [
          "Paie-toi en premier : vire l'épargne juste après la paie, avant toute dépense.",
          'Un prélèvement oublié pèse plus lourd qu’un café quotidien : passe en revue tes abonnements une fois par trimestre.',
          "Si un découvert se profile, demande un échelonnement ou un report avant l'incident : ça coûte moins cher.",
        ],
        resources: [
          { label: 'Mes questions d’argent (Banque de France)', detail: 'Diagnostic budget et conseils gratuits', url: 'https://www.mesquestionsdargent.fr' },
          { label: 'Points Conseil Budget', detail: 'Accompagnement gratuit près de chez toi', url: 'https://www.mesquestionsdargent.fr/points-conseil-budget' },
          { label: 'Aides et droits sur Service-public.fr', detail: 'Vérifier les aides auxquelles tu as droit', url: 'https://www.service-public.fr/particuliers/vosdroits/N19775' },
        ],
        followUps: [
          'Quelles aides existent pour mon budget ?',
          'Comment faire baisser ma facture d’énergie ?',
          'Comment économiser sur mes courses ?',
        ],
      });
    },
  },
  {
    id: 'aides-sociales',
    category: 'admin',
    title: 'Trouver les aides auxquelles tu as droit',
    keywords: [
      'aides',
      'aide sociale',
      'apl',
      'rsa',
      'prime d activite',
      'allocations',
      'allocation familiale',
      'caf',
      'cpam',
      'carte vitale',
      'mutuelle',
      'complementaire sante',
      'dossier caf',
      'simulation',
      'droit a l aide',
      'carte solidaire',
    ],
    examples: ['À quelles aides ai-je droit ?', 'Comment faire une demande de RSA ?'],
    build: () =>
      reply({
        title: 'Trouver et demander une aide sociale',
        intro:
          "Les aides ne sont presque jamais automatiques : une simulation officielle de 10 minutes évite des mois sans revenus.",
        steps: [
          "Commence par une simulation officielle (CAF, Assurance maladie, Service-public) : c'est le seul calcul fiable selon tes revenus, ton logement et ta situation familiale.",
          "Rassemble les justificatifs : pièce d'identité, justificatif de domicile de moins de 3 mois, avis d'imposition, derniers relevés de revenus.",
          'Crée ou vérifie ton compte en ligne : CAF, Assurance maladie, France Travail. La plupart des demandes se font désormais sur internet.',
          'Dépose la demande, puis note la date et le numéro de dossier : ce sont eux qui te permettent de relancer.',
          'Si un refus arrive, lis les motifs et exerce un recours gracieux dans le délai indiqué (souvent 2 mois).',
        ],
        tips: [
          "Un changement de situation (déménagement, perte d'emploi, naissance) doit être signalé rapidement, sinon les paiements s'interrompent.",
          "Un dossier incomplet est la première cause de retard : joins tout dès le premier envoi.",
          'Une assistante sociale ou un point France Services peut remplir le dossier avec toi, gratuitement.',
        ],
        resources: [
          { label: 'CAF — simulation et demandes', detail: 'Aides au logement, famille, RSA, prime d’activité', url: 'https://www.caf.fr' },
          { label: 'Assurance maladie (ameli)', detail: 'Carte Vitale, complémentaire santé solidaire', url: 'https://www.ameli.fr' },
          { label: 'France Services', detail: 'Accueil de proximité pour tes démarches', url: 'https://www.france-services.gouv.fr' },
        ],
        followUps: ['Quelles pièces pour un dossier CAF ?', 'Comment déclarer un changement de situation ?', 'Comment faire mon budget avec ces aides ?'],
      }),
  },
  {
    id: 'admin-demarches',
    category: 'admin',
    title: 'Réussir une démarche administrative',
    keywords: [
      'demarche',
      'demarches',
      'service public',
      'mairie',
      'acte de naissance',
      'titre de sejour',
      'carte identite',
      'carte d identite',
      'passeport',
      'impots',
      'declaration de revenus',
      'prefecture',
      'rendez vous',
      'formulaire',
      'courrier administratif',
      'dossier administratif',
      'administration',
      'papiers',
    ],
    examples: ['Comment renouveler ma carte d’identité ?', 'Ma démarche en préfecture est bloquée'],
    build: () =>
      reply({
        title: 'Une démarche administrative sans y passer des semaines',
        intro:
          "La plupart des blocages viennent de trois choses : le mauvais organisme, une pièce manquante, ou l'absence de preuve d'envoi.",
        steps: [
          "Identifie l'organisme compétent : mairie, préfecture, impôts, CAF, Assurance maladie. Une erreur d'organisme fait perdre des semaines.",
          "Cherche la démarche sur service-public.fr : la page officielle liste les pièces exactes et le délai de traitement.",
          "Prépare un dossier unique : pièce d'identité, justificatif de domicile récent et les pièces demandées, en un seul PDF si possible.",
          "Fais la demande en ligne et garde une preuve : accusé de réception, numéro de dossier ou capture d'écran.",
          "Note une date de relance dans ton agenda : sans relance, un dossier incomplet peut rester bloqué des mois.",
        ],
        tips: [
          "Un justificatif de domicile doit être récent (moins de 3 mois en général) : garde ta dernière facture d'énergie.",
          "Une photo lisible et droite de chaque pièce évite le rejet automatique en ligne.",
          "Si tout est bloqué, un point France Services peut relancer avec toi, gratuitement.",
        ],
        resources: [
          { label: 'Service-public.fr', detail: 'La référence officielle pour chaque démarche', url: 'https://www.service-public.fr' },
          { label: 'Impots.gouv.fr', detail: 'Déclaration de revenus et prélèvements', url: 'https://www.impots.gouv.fr' },
          { label: 'France Services', detail: 'Aide gratuite pour les démarches en ligne', url: 'https://www.france-services.gouv.fr' },
        ],
        followUps: ['Quelles pièces pour un titre de séjour ?', 'Comment contester une décision administrative ?', 'Comment déclarer mes revenus ?'],
      }),
  },
  {
    id: 'logement',
    category: 'admin',
    title: 'Gérer un problème de logement',
    keywords: [
      'logement',
      'loyer',
      'bail',
      'proprietaire',
      'locataire',
      'bailleur',
      'demenagement',
      'edf',
      'electricite',
      'facture d energie',
      'facture de gaz',
      'assurance habitation',
      'depot de garantie',
      'etat des lieux',
      'chauffage',
      'isolation',
      'charges locatives',
    ],
    examples: ['Mon propriétaire garde le dépôt de garantie', 'Comment réduire ma facture d’énergie ?'],
    build: () =>
      reply({
        title: 'Faire avancer un dossier logement',
        intro:
          "Dans le logement, tout ce qui n'est pas écrit n'existe pas : un mail daté ou un recommandé change complètement le rapport de force.",
        steps: [
          'Mets tout par écrit : un mail daté au bailleur, ou une lettre recommandée avec accusé de réception pour les sujets importants.',
          'Relis ton bail : il fixe le loyer, les charges, le dépôt de garantie et les obligations de chacun.',
          "Sans réponse sous 15 jours, envoie une mise en demeure en recommandé, en gardant une copie et l'accusé.",
          "Pour les charges ou l'énergie, demande le détail et compare : un changement de fournisseur ou un réglage de chauffage change la facture.",
          'En cas de litige, la commission départementale de conciliation est gratuite pour les rapports locatifs.',
        ],
        tips: [
          "Le dépôt de garantie doit être rendu dans les 1 à 2 mois selon l'état des lieux : la date de remise des clés fait foi.",
          "Garde l'état des lieux d'entrée et des photos datées : c'est ta meilleure preuve.",
          "Baisser le chauffage de 1 °C réduit la facture d'environ 7 % : commence par là avant de changer d'équipement.",
        ],
        resources: [
          { label: 'Service-public.fr — logement', detail: 'Bail, charges, dépôt de garantie, litiges', url: 'https://www.service-public.fr/particuliers/vosdroits/N19811' },
          { label: 'ANIL — information logement', detail: 'Conseil juridique gratuit sur le logement', url: 'https://www.anil.org' },
          { label: 'France Rénov’', detail: 'Aides pour l’isolation et la rénovation', url: 'https://france-renov.gouv.fr' },
        ],
        followUps: ['Comment faire un état des lieux de sortie ?', 'Quelles aides pour isoler mon logement ?', 'Comment résilier mon assurance habitation ?'],
      }),
  },
  {
    id: 'sante-consultation',
    category: 'sante',
    title: 'Organiser un parcours de soin',
    keywords: [
      'medecin',
      'docteur',
      'generaliste',
      'pharmacie',
      'pharmacien',
      'ordonnance',
      'dentiste',
      'specialiste',
      'consultation',
      'remboursement',
      'hopital',
      'analyse',
      'vaccin',
      'rendez vous medical',
      'sante',
    ],
    examples: ['Je n’arrive pas à avoir un rendez-vous chez un médecin', 'Comment fonctionne le remboursement ?'],
    build: () =>
      reply({
        title: 'Trouver un médecin et être bien remboursé',
        intro:
          "Un parcours de soin clair (médecin traitant, carte Vitale à jour, complémentaire connue) évite les consultations inutiles et les frais surprises.",
        steps: [
          "Prépare une phrase de synthèse : depuis quand, où ça fait mal, ce qui a changé, les traitements en cours. Ça fait gagner 5 minutes en consultation.",
          'Déclare un médecin traitant : il coordonne ton suivi et améliore nettement le remboursement des spécialistes.',
          "Cherche un créneau tôt le matin (les annulations arrivent le jour même) et vérifie les plateformes de téléconsultation en dépannage.",
          'Garde ordonnances et résultats dans un même dossier, papier ou photos, pour les partager facilement.',
          'Vérifie ta carte Vitale et ta complémentaire avant la consultation ; demande une feuille de soins si la carte ne passe pas.',
        ],
        tips: [
          "Pour un simple renouvellement d'ordonnance, ton pharmacien peut souvent éviter une consultation.",
          "Sans médecin disponible, le 15 peut t'orienter (le 116 117 pour la garde médicale, hors urgence vitale).",
          'Un suivi régulier coûte toujours moins cher qu’un problème découvert tard.',
        ],
        resources: [
          { label: 'Ameli — trouver un professionnel', detail: 'Annuaire et droits', url: 'https://www.ameli.fr' },
          { label: 'Santé.fr', detail: 'Trouver un rendez-vous près de chez toi', url: 'https://www.sante.fr' },
          { label: 'Santé publique France', detail: 'Recommandations et prévention', url: 'https://www.santepubliquefrance.fr' },
        ],
        followUps: ['Comment mieux dormir ?', 'Comment gérer mon stress ?', 'Comment choisir une complémentaire santé ?'],
        disclaimer: HEALTH_DISCLAIMER,
      }),
  },
  {
    id: 'sommeil-stress',
    category: 'sante',
    title: 'Mieux dormir et faire baisser la pression',
    keywords: [
      'dormir',
      'sommeil',
      'insomnie',
      'stress',
      'stresse',
      'anxiete',
      'angoisse',
      'fatigue',
      'epuise',
      'epuisement',
      'respiration',
      'relaxation',
      'meditation',
      'burn out',
      'burnout',
      'charge mentale',
      'decompresser',
      'calme',
    ],
    examples: ['Je dors mal en ce moment', 'Je me sens stressé et épuisé'],
    build: () =>
      reply({
        title: 'Sommeil et stress : les leviers qui marchent vraiment',
        intro:
          "Le sommeil se répare par la régularité, pas par la volonté. Le stress baisse par le souffle et par l'écriture, pas en y pensant plus fort.",
        steps: [
          "Fixe une heure de lever stable, week-end compris : c'est le levier le plus efficace sur le sommeil.",
          'Coupe les écrans 30 à 45 minutes avant le coucher et garde la chambre fraîche, sombre et calme.',
          'Pour le stress immédiat : 5 minutes de respiration lente (4 secondes d’inspiration, 6 de respiration, bouche fermée).',
          'Écris ce qui tourne en boucle : trois priorités pour demain, sur papier. La tête lâche ce qui est noté.',
          "Si la fatigue ou l'anxiété dure plusieurs semaines et t'empêche de fonctionner, consulte un médecin : c'est un motif de consultation à part entière.",
        ],
        tips: [
          "Le café après 14 h et l'alcool le soir dégradent la qualité du sommeil, même si on s'endort plus vite.",
          'Une sieste de 20 minutes maximum, avant 15 h, ne casse pas la nuit.',
          'Bouger 20 minutes dans la journée améliore le sommeil davantage qu’une soirée à scroller.',
        ],
        resources: [
          { label: 'Ameli — troubles du sommeil', detail: 'Repères et quand consulter', url: 'https://www.ameli.fr/assure/sante/themes/troubles-du-sommeil' },
          { label: 'Santé publique France', detail: 'Prévention et santé mentale', url: 'https://www.santepubliquefrance.fr' },
        ],
        followUps: ['Comment prendre un rendez-vous médical ?', 'Comment organiser mes journées ?', 'Comment parler de mon épuisement au travail ?'],
        disclaimer: HEALTH_DISCLAIMER,
      }),
  },
  {
    id: 'cuisine-repas',
    category: 'maison',
    title: 'Organiser les repas et les courses',
    keywords: [
      'cuisiner',
      'cuisine',
      'repas',
      'recette',
      'courses',
      'frigo',
      'menu',
      'alimentation',
      'manger',
      'restes',
      'batch cooking',
      'gaspillage',
      'repas de la semaine',
      'faire a manger',
    ],
    examples: ['Comment organiser mes repas de la semaine ?', 'Comment dépenser moins aux courses ?'],
    build: () =>
      reply({
        title: 'Des repas simples, moins de courses, moins de gaspillage',
        intro:
          "Le budget courses baisse surtout en partant du frigo, pas en cherchant les promotions : on achète ce qu'on a déjà décidé de cuisiner.",
        steps: [
          'Ouvre le frigo et les placards : note les 5 ingrédients à finir en priorité cette semaine.',
          'Construis 3 repas autour de ces ingrédients : une base (riz, pâtes, légumes), une protéine, une sauce.',
          'Écris la liste de courses dans l’ordre des rayons, avec les quantités : ça supprime les doublons et les achats d’impulsion.',
          'Cuisine une fois pour deux repas (batch cooking) : le temps de cuisine est divisé sans perdre en qualité.',
          'Congèle les portions du dimanche : c’est ton filet de sécurité les soirs pressés.',
        ],
        tips: [
          'Les légumes surgelés coûtent souvent moins cher que les frais et se gardent des mois.',
          'Un repas « vide-frigo » par semaine fait baisser la facture de 10 à 15 %.',
          'Note ce que tu jettes : ce sont exactement les achats à éviter la semaine suivante.',
        ],
        resources: [
          { label: 'Manger Bouger', detail: 'Repères alimentaires et idées de menus', url: 'https://www.mangerbouger.fr' },
          { label: 'Mes questions d’argent', detail: 'Réduire le budget courses', url: 'https://www.mesquestionsdargent.fr' },
        ],
        followUps: ['Comment faire mon budget courses ?', 'Comment ranger ma cuisine ?', 'Comment réduire ma facture d’énergie ?'],
      }),
  },
  {
    id: 'menage-rangement',
    category: 'maison',
    title: 'Ranger et entretenir sans y passer la journée',
    keywords: [
      'menage',
      'rangement',
      'ranger',
      'lessive',
      'taches menageres',
      'nettoyage',
      'desordre',
      'entretien de la maison',
      'maison en ordre',
      'faire le menage',
    ],
    examples: ['Je suis débordé par le rangement', 'Comment organiser le ménage ?'],
    build: () =>
      reply({
        title: 'Un intérieur qui tient dans le temps',
        intro:
          "Le désordre revient quand les objets n'ont pas de place. On règle donc d'abord les contenants et les décisions, pas le coup de balai.",
        steps: [
          'Commence par une seule zone de 1 m² (une table, un plan de travail) : le résultat visible motive pour la suite.',
          'Applique la règle des 3 tas : à garder, à donner ou vendre, à jeter. Une décision par objet.',
          'Attribue une place à chaque chose qui reste : sans place fixe, le désordre revient en une semaine.',
          'Fixe des créneaux courts et fixes : 15 minutes par jour plutôt que 4 heures le samedi.',
          'Fais la lessive en une seule journée et plie directement : la montagne de linge disparaît.',
        ],
        tips: [
          'Une chose qui entre = une chose qui sort : le volume d’objets reste stable.',
          'Le désordre est souvent un manque de contenant, pas de volonté : ajoute une corbeille là où ça s’entasse.',
          'Ne range pas avant de trier : tu déplaces le problème.',
        ],
        resources: [
          { label: 'ADEME — réemploi et don', detail: 'Où donner plutôt que jeter', url: 'https://www.ademe.fr' },
          { label: 'Service-public.fr — encombrants', detail: 'Collecte et déchetterie', url: 'https://www.service-public.fr' },
        ],
        followUps: ['Comment organiser mes repas ?', 'Comment mieux gérer mon temps ?', 'Comment faire un planning de la semaine ?'],
      }),
  },
  {
    id: 'travail-emploi',
    category: 'travail',
    title: 'Avancer dans une recherche d’emploi',
    keywords: [
      'cv',
      'curriculum',
      'lettre de motivation',
      'entretien',
      'emploi',
      'recherche d emploi',
      'france travail',
      'reconversion',
      'stage',
      'embauche',
      'licenciement',
      'chomage',
      'candidature',
      'recrutement',
      'boulot',
      'travail',
      'entretien d embauche',
    ],
    examples: ['Comment améliorer mon CV ?', 'Comment préparer un entretien d’embauche ?'],
    build: () =>
      reply({
        title: 'Une recherche d’emploi qui produit des réponses',
        intro:
          "Un recruteur lit un CV en 30 secondes. Tout l'effort doit aller sur le ciblage et les résultats concrets, pas sur la mise en page.",
        steps: [
          'Définis 2 ou 3 postes ciblés : un CV générique est écarté, un CV ciblé est rappelé.',
          "Structure chaque expérience en résultats : verbe d'action + action + chiffre (« réduit les délais de livraison de 20 % »).",
          'Adapte chaque lettre en 3 paragraphes : pourquoi cette entreprise, ce que tu apportes, ce que tu proposes.',
          "Prépare l'entretien avec 5 exemples concrets (situation, action, résultat) et 3 questions à poser sur le poste.",
          'Suis tes candidatures dans un tableau : date, relance prévue, réponse. Relance poliment après 10 jours.',
        ],
        tips: [
          "Une grande partie des postes n'est jamais publiée : parle de ta recherche à ton réseau, c'est le canal le plus efficace.",
          'Une candidature spontanée bien ciblée vaut mieux que 20 candidatures automatiques.',
          'France Travail propose des ateliers CV et des simulations d’entretien gratuits.',
        ],
        resources: [
          { label: 'France Travail', detail: 'Offres, ateliers et accompagnement', url: 'https://www.francetravail.fr' },
          { label: 'Mon Compte Formation', detail: 'Financer une formation ou une reconversion', url: 'https://www.moncompteformation.gouv.fr' },
        ],
        followUps: ['Comment demander une formation ?', 'Comment gérer le stress d’un entretien ?', 'Comment expliquer un licenciement ?'],
      }),
  },
  {
    id: 'etudes-apprentissage',
    category: 'travail',
    title: 'Apprendre et réviser efficacement',
    keywords: [
      'etudier',
      'revisions',
      'reviser',
      'examen',
      'concentration',
      'apprendre',
      'cours',
      'formation',
      'partiel',
      'memoire',
      'apprentissage',
      'revision',
      'devoirs',
      'orientation',
    ],
    examples: ['Comment réviser plus efficacement ?', 'Je n’arrive pas à me concentrer'],
    build: () =>
      reply({
        title: 'Réviser avec moins d’effort et plus de résultat',
        intro:
          "Relire donne l'impression de savoir. Se tester prouve qu'on sait — et c'est ce que demande un examen.",
        steps: [
          'Découpe le programme en séances de 25 minutes avec 5 minutes de pause : la régularité bat le marathon.',
          'Teste-toi au lieu de relire : questions, fiches recto-verso, explications à voix haute.',
          'Espace les révisions : revoir à J+1, J+3, J+7 consolide durablement.',
          'Travaille dans un lieu dédié, téléphone dans une autre pièce : sa simple présence réduit la concentration.',
          'Explique le cours à quelqu’un : là où tu bloques, tu sais exactement quoi revoir.',
        ],
        tips: [
          "Commence par la matière que tu redoutes, quand ton énergie est au maximum.",
          "Fais une fiche d'erreurs : c'est la seule à relire la veille de l'examen.",
          'Un vrai sommeil la veille vaut mieux que 3 heures de révision de plus.',
        ],
        resources: [
          { label: 'Onisep', detail: 'Orientation et métiers', url: 'https://www.onisep.fr' },
          { label: 'Parcoursup', detail: 'Formations et inscriptions', url: 'https://www.parcoursup.gouv.fr' },
          { label: 'Mon Compte Formation', detail: 'Financer une formation', url: 'https://www.moncompteformation.gouv.fr' },
        ],
        followUps: ['Comment mieux dormir avant un examen ?', 'Comment organiser mes révisions ?', 'Comment choisir une formation ?'],
      }),
  },
  {
    id: 'famille-enfants',
    category: 'famille',
    title: 'Organiser la vie de famille',
    keywords: [
      'enfant',
      'enfants',
      'bebe',
      'ecole',
      'garde',
      'creche',
      'parent',
      'parentalite',
      'ado',
      'adolescent',
      'famille',
      'nounou',
      'assistante maternelle',
      'activites enfants',
    ],
    examples: ['Comment trouver une place en crèche ?', 'Comment aider mon enfant pour les devoirs ?'],
    build: () =>
      reply({
        title: 'Garde, école et vie de famille : par où commencer',
        intro:
          "Les solutions les plus aidées passent presque toujours par la mairie et la CAF : commence là avant de comparer les offres privées.",
        steps: [
          'Pour la garde, contacte la mairie : crèche, relais petite enfance et assistante maternelle agréée sont les options les mieux aidées.',
          'Inscris-toi tôt : une place en crèche se demande souvent plusieurs mois à l’avance.',
          'Pose un cadre stable pour les devoirs : même heure, même lieu, 20 minutes maximum pour un enfant jeune.',
          "Pour un ado, préfère une question ouverte (« comment ça se passe ? ») à un interrogatoire : la porte reste ouverte.",
          "Demande de l'aide dès que la charge devient lourde : PMI, CAF, service social de la mairie et associations sont gratuits.",
        ],
        tips: [
          'Les règles et les horaires annoncés à l’avance évitent beaucoup de conflits.',
          'Un enfant a besoin de répétition : la même consigne dite calmement fonctionne mieux qu’un long discours.',
          'Garde un dossier à jour : carnet de santé, attestations, numéros d’urgence.',
        ],
        resources: [
          { label: 'Mon enfant.fr', detail: 'Trouver un mode de garde près de chez toi', url: 'https://www.mon-enfant.fr' },
          { label: 'CAF — prestations famille', detail: 'Aides à la garde et allocations', url: 'https://www.caf.fr' },
          { label: 'Service-public.fr — scolarité', detail: 'Inscriptions et droits', url: 'https://www.service-public.fr' },
        ],
        followUps: ['Quelles aides pour la garde d’enfant ?', 'Comment gérer les écrans à la maison ?', 'Comment organiser les repas de la semaine ?'],
      }),
  },
  {
    id: 'relations-solitude',
    category: 'famille',
    title: 'Entretenir ses relations, sortir de la solitude',
    keywords: [
      'ami',
      'amis',
      'solitude',
      'seul',
      'seule',
      'conflit',
      'couple',
      'dispute',
      'relation',
      'relations',
      'voisin',
      'colocataire',
      'social',
      'se faire des amis',
      'parler a quelqu un',
      'timidite',
    ],
    examples: ['Je me sens seul en ce moment', 'Comment gérer un conflit avec un proche ?'],
    build: () =>
      reply({
        title: 'Créer et entretenir du lien',
        intro:
          "Les liens se créent par la répétition, pas par les grands moments. Une activité régulière vaut mieux que dix soirées ponctuelles.",
        steps: [
          "Nomme ce que tu cherches : être écouté, trouver une solution, ou simplement souffler. Ça change la conversation.",
          'Pour un sujet difficile, parle en trois temps : les faits, ce que tu ressens, une demande claire — sans reproche général.',
          'Choisis une activité récurrente (club, bénévolat, cours) : c’est la régularité qui crée les liens.',
          'Propose un créneau précis (« mardi 18 h autour d’un café ») : les « on se voit bientôt » ne se concrétisent presque jamais.',
          "Si la solitude pèse depuis longtemps, un psychologue ou une ligne d'écoute peut aider, sans attendre l'urgence.",
        ],
        tips: [
          'Une relation s’entretient par petites touches : un message de nouvelles vaut mieux qu’un rattrapage annuel.',
          'En cas de conflit, écris d’abord ce que tu veux dire : ça évite les phrases que tu regretteras.',
          'Dire « je » plutôt que « tu » réduit la défensive chez l’autre.',
        ],
        resources: [
          { label: 'SOS Amitié', detail: 'Écoute 24h/24, anonyme et gratuite', url: 'https://www.sos-amitie.com' },
          { label: 'Fil Santé Jeunes', detail: 'Écoute pour les 12-25 ans', url: 'https://www.filsantejeunes.com' },
        ],
        followUps: ['Comment gérer mon stress social ?', 'Comment parler de mon épuisement ?', 'Comment organiser une activité régulière ?'],
      }),
  },
  {
    id: 'numerique-securite',
    category: 'numerique',
    title: 'Protéger tes comptes et tes données',
    keywords: [
      'mot de passe',
      'phishing',
      'hameconnage',
      'arnaque',
      'escroquerie',
      'piratage',
      'compte pirate',
      'securite en ligne',
      'donnees personnelles',
      'rgpd',
      'spam',
      'sms suspect',
      'email suspect',
      'double authentification',
      '2fa',
      'virus',
      'lien suspect',
    ],
    examples: ['J’ai reçu un SMS suspect', 'Comment sécuriser mes comptes ?'],
    build: () =>
      reply({
        title: 'Réagir à une arnaque et sécuriser tes comptes',
        intro:
          "Le réflexe qui sauve : ne jamais cliquer depuis le message, mais ouvrir soi-même le site officiel. Une fois le mot de passe saisi sur un faux site, la course commence.",
        steps: [
          "Ne clique pas sur le lien et n'appelle pas le numéro du message : ouvre le site officiel toi-même dans un nouvel onglet.",
          'Si tu as déjà cliqué, change le mot de passe du compte concerné depuis un autre appareil, puis déconnecte toutes les sessions.',
          'Active la double authentification sur la messagerie, la banque et les comptes principaux.',
          'Utilise un mot de passe différent par site, long (4 mots suffisent) et noté dans un gestionnaire de mots de passe.',
          'Signale l’arnaque : cybermalveillance.gouv.fr, signal-spam.fr pour les mails, 33700 pour les SMS.',
        ],
        tips: [
          'Aucun service sérieux ne demande ton mot de passe par mail ou par téléphone.',
          'Un proche « en difficulté » qui réclame une carte cadeau : c’est presque toujours une usurpation, appelle-le directement.',
          'Vérifie l’adresse de l’expéditeur, jamais le nom affiché.',
        ],
        resources: [
          { label: 'Cybermalveillance.gouv.fr', detail: 'Diagnostic et signalement d’une attaque', url: 'https://www.cybermalveillance.gouv.fr' },
          { label: 'CNIL', detail: 'Protection des données personnelles', url: 'https://www.cnil.fr' },
          { label: 'Signal Spam', detail: 'Signaler un mail frauduleux', url: 'https://www.signal-spam.fr' },
        ],
        followUps: ['Comment protéger mes données personnelles ?', 'Que faire si mon compte est piraté ?', 'Comment reconnaître un faux mail ?'],
      }),
  },
  {
    id: 'organisation-quotidien',
    category: 'quotidien',
    title: 'Organiser ses journées et tenir ses priorités',
    keywords: [
      'organisation',
      'organiser',
      'planning',
      'agenda',
      'procrastination',
      'priorites',
      'routine',
      'objectifs',
      'gestion du temps',
      'habitudes',
      'motivation',
      'todo',
      'taches',
      'journee',
      'emploi du temps',
    ],
    examples: ['Je n’arrive pas à m’organiser', 'Comment arrêter de procrastiner ?'],
    build: () =>
      reply({
        title: 'Trois priorités, un agenda réaliste',
        intro:
          "Une to-do liste n'est pas un planning. Une tâche sans créneau dans l'agenda n'arrive presque jamais — et c'est là que naît la charge mentale.",
        steps: [
          'Vide ta tête : écris toutes les tâches en vrac, sans les trier.',
          'Choisis 3 priorités maximum pour la journée, dont une qui compte vraiment à tes yeux.',
          "Réserve un créneau avec une heure de début et de fin dans l'agenda : c'est ce qui transforme l'intention en action.",
          'Fais la tâche la plus difficile en premier, quand ton énergie est au plus haut.',
          'Le soir, coche ce qui est fait et reporte explicitement le reste : rien ne reste en suspens dans la tête.',
        ],
        tips: [
          'Deux minutes ? Fais-le tout de suite, sinon ça s’accumule.',
          'Une routine tient si elle est minuscule : 5 minutes au début, pas 1 heure.',
          'Un « non » clair protège tes priorités mieux qu’un agenda parfait.',
        ],
        resources: [
          { label: 'France Travail', detail: 'Ateliers gratuits pour structurer un projet', url: 'https://www.francetravail.fr' },
        ],
        followUps: ['Comment mieux réviser ?', 'Comment gérer mon stress ?', 'Comment organiser la maison ?'],
      }),
  },
  {
    id: 'transport-mobilite',
    category: 'quotidien',
    title: 'Réduire le coût et le temps de tes trajets',
    keywords: [
      'transport',
      'train',
      'bus',
      'metro',
      'velo',
      'permis',
      'voiture',
      'abonnement transport',
      'sncf',
      'covoiturage',
      'trajet',
      'tram',
      'carte de transport',
      'mobilite',
    ],
    examples: ['Comment payer moins cher mes trajets ?', 'Quelles aides pour le permis ?'],
    build: () =>
      reply({
        title: 'Payer moins cher et perdre moins de temps',
        intro:
          "Le bon choix dépend de la fréquence : un abonnement mensuel, des tickets à l'unité et le covoiturage ne se comparent pas sur le même trajet.",
        steps: [
          'Compte tes trajets réels d’un mois, puis compare le coût d’un abonnement et des tickets à l’unité.',
          "Vérifie la prise en charge employeur : la moitié de l'abonnement de transports publics est généralement remboursée.",
          'Pour les longs trajets, réserve tôt et compare les cartes de réduction : le même trajet peut coûter du simple au triple.',
          'Pour le permis, renseigne-toi sur le permis à 1 € par jour et les aides de ta région.',
          'Prévois une solution de secours (vélo, bus) pour les jours de grève ou de panne.',
        ],
        tips: [
          "Le coût complet d'une voiture dépasse souvent 300 € par mois : calcule avant de comparer au train.",
          'Un abonnement annuel est presque toujours moins cher que 12 mensualités.',
          'Le covoiturage domicile-travail est souvent défrayé par l’employeur ou la collectivité.',
        ],
        resources: [
          { label: 'SNCF Connect', detail: 'Trains et cartes de réduction', url: 'https://www.sncf-connect.com' },
          { label: 'Service-public.fr', detail: 'Aides au permis et droits des voyageurs', url: 'https://www.service-public.fr' },
        ],
        followUps: ['Comment faire mon budget transport ?', 'Comment réduire mes dépenses fixes ?', 'Quelles aides pour me déplacer ?'],
      }),
  },
];

export const suggestions = [
  'Comment faire un budget quand on est serré ?',
  'À quelles aides ai-je droit ?',
  'Je n’arrive pas à avoir un rendez-vous chez un médecin',
  'Je dors mal en ce moment',
  'Comment organiser mes repas de la semaine ?',
  'Comment améliorer mon CV ?',
  'Mon propriétaire garde le dépôt de garantie',
  'J’ai reçu un SMS suspect',
  'Je n’arrive pas à m’organiser',
  'Je me sens seul en ce moment',
];

export const emergencyAnswer = {
  type: 'emergency',
  title: 'Ta sécurité d’abord',
  intro:
    "Ce que tu décris est important et tu n'as pas à le porter seul. Si tu es en danger immédiat, appelle maintenant : une personne formée te répondra, 24h/24.",
  figures: [],
  steps: [
    'Danger immédiat, pour toi ou pour quelqu’un d’autre : appelle le 112 (gratuit, depuis n’importe quel téléphone).',
    'Idées suicidaires ou grande détresse : le 3114, numéro national de prévention du suicide, répond 24h/24, gratuitement.',
    'Violences, y compris au sein du couple : le 3919 écoute et oriente, anonymement (7j/7).',
    'Enfant ou adolescent en danger : le 119. Harcèlement scolaire ou en ligne : le 3018.',
    'Si tu peux, ne reste pas seul : contacte une personne de confiance et dis-lui simplement que tu as besoin de compagnie maintenant.',
  ],
  tips: [
    'Si tu es en danger immédiat, éloigne-toi de la source du danger et trouve un lieu sûr avant même d’appeler.',
    'Tu peux appeler sans savoir quoi dire : « je ne vais pas bien » suffit pour être pris en charge.',
    'Ce que tu vis n’est pas de ta faute, et demander de l’aide n’est pas un échec.',
  ],
  resources: [
    { label: '112 — Urgences européennes', detail: 'Gratuit, 24h/24', url: 'tel:112' },
    { label: '3114 — Prévention du suicide', detail: 'Gratuit, 24h/24, confidentiel', url: 'tel:3114' },
    { label: '3919 — Violences femmes info', detail: 'Écoute et orientation, anonyme', url: 'tel:3919' },
    { label: '119 — Enfance en danger', detail: '24h/24', url: 'tel:119' },
    { label: '3018 — Cyberharcèlement', detail: 'Harcèlement en ligne', url: 'tel:3018' },
  ],
  followUps: ['Je veux juste parler à quelqu’un', 'Comment me protéger d’une personne violente ?', 'Comment aider un proche en détresse ?'],
  disclaimer:
    "LEXI n'est pas un service d'urgence et ne remplace pas un professionnel. En cas de danger, appelle le 112.",
};

export const smallTalk = {
  greeting: () =>
    reply({
      title: 'Bonjour 👋',
      intro:
        'Je suis LEXI, ton aide dans la vie. Dis-moi ce qui te préoccupe — budget, démarches, santé, maison, travail, famille — et on avance étape par étape.',
      followUps: suggestions.slice(0, 4),
      disclaimer: '',
    }),
  thanks: () =>
    reply({
      title: 'Avec plaisir 🙂',
      intro: 'Si une étape bloque encore, dis-moi laquelle : on la découpe ensemble.',
      followUps: suggestions.slice(4, 8),
      disclaimer: '',
    }),
  identity: () =>
    reply({
      title: 'Je suis LEXI',
      intro:
        "Je suis une assistante pour le quotidien : je t'aide à clarifier une situation, à trouver le bon interlocuteur et à passer à l'action. Je ne suis ni médecin, ni avocat, ni conseiller financier — je te donne des repères fiables et je t'oriente vers les services officiels.",
      steps: [
        'Décris ta situation en une phrase, même maladroite : je repère le sujet.',
        'Je te propose des étapes concrètes et les ressources officielles utiles.',
        'Tu peux enchaîner les questions : je garde le fil de la conversation.',
      ],
      followUps: suggestions.slice(0, 3),
      disclaimer: '',
    }),
  capabilities: () =>
    reply({
      title: 'Voilà ce que je sais faire',
      intro: 'Je couvre les grands sujets du quotidien, avec des étapes concrètes et des ressources officielles :',
      steps: [
        'Budget, dettes et aides sociales',
        'Démarches administratives et logement',
        'Santé, sommeil, stress et rendez-vous',
        'Maison, repas, ménage et courses',
        'Travail, CV, entretien et études',
        'Famille, relations et solitude',
        'Numérique, arnaques et données personnelles',
        'Organisation, priorités et transports',
      ],
      followUps: suggestions.slice(0, 4),
      disclaimer: '',
    }),
};

export const fallbackAnswer = () =>
  reply({
    title: 'Je n’ai pas encore de fiche sur ce sujet',
    intro:
      "Reformule avec un mot-clé plus précis (budget, aides, médecin, logement, CV, sommeil, arnaque…) ou choisis un sujet ci-dessous : je te donnerai des étapes concrètes.",
    steps: [
      'Décris le problème en une phrase : « je n’arrive pas à… », « je dois… », « qui contacter pour… ».',
      'Précise l’urgence : est-ce que ça doit être réglé aujourd’hui ?',
      'Indique ton contexte si c’est utile (logement, enfant, emploi, santé).',
    ],
    followUps: suggestions.slice(0, 4),
  });

export const followUpAnswer = (intent) =>
  reply({
    title: `On continue sur « ${intent.title} »`,
    intro:
      "Je garde le fil de notre échange. Voici les points sur lesquels on peut avancer maintenant, ou reformule ta question avec un mot-clé plus précis.",
    tips: intent.examples,
    followUps: suggestions.slice(0, 4),
  });

export const categoryById = new Map(categories.map((category) => [category.id, category]));

export function describeIntent(intent) {
  const category = categoryById.get(intent.category);
  return {
    id: intent.id,
    title: intent.title,
    category: intent.category,
    categoryLabel: category?.label ?? '',
    categoryIcon: category?.icon ?? '',
    examples: intent.examples,
  };
}
