import type { CourseTranslation } from "../types";

export const translation: CourseTranslation = {
  title: "Programmation et smart contracts à partir de zéro",
  description:
    "Commencez sans aucune expérience. Découvrez les variables d'état, les fonctions, les paramètres, la sécurité arithmétique et votre premier stockage persistant dans un contrat.",
  difficulty: "Niveau 0 : grand débutant",
  modules: {
    "mod-variables-state": {
      title: "Module 1 : variables, état et persistance",
      summary: "Comprenez en quoi le stockage persistant d'un contrat diffère de la mémoire éphémère d'une fonction.",
      lessons: [
        {
          title: "Qu'est-ce qu'une variable d'état ?",
          explain: [
            "Un smart contract est un programme stocké sur une blockchain. Une variable d'état est une valeur que le contrat conserve d'un appel à l'autre. Vous la déclarez au niveau supérieur du contrat, en dehors de toute fonction, et elle réside dans le stockage du contrat sur la chaîne.",
            "Une variable déclarée à l'intérieur d'une fonction est différente. Elle n'existe que pendant l'exécution de la fonction, puis elle est supprimée.",
            "Les variables d'état sont la mémoire à long terme du contrat : les soldes, les propriétaires et les réglages s'y trouvent. Écrire dans l'une d'elles coûte du gas, les frais payés pour exécuter du code sur la chaîne ; ne stockez donc que ce qui est nécessaire.",
          ],
          exampleCaption: "La variable count survit d'un appel à l'autre, tandis que next n'existe que pendant un seul appel.",
          keyPoints: [
            "Les variables d'état sont déclarées en dehors des fonctions et persistent sur la chaîne.",
            "Les variables locales ne vivent que le temps d'un appel de fonction.",
            "Écrire dans le stockage coûte du gas : limitez les données conservées.",
          ],
        },
        {
          title: "Lire l'état avec des getters view ou le modifier avec des setters",
          explain: [
            "Un getter est une fonction qui renvoie une valeur stockée. En Solidity, vous la marquez view, ce qui est une promesse qu'elle lit l'état sans jamais le modifier. Comme rien ne change, une application peut l'appeler directement sur un nœud, gratuitement, sans envoyer de transaction.",
            "Un setter est une fonction qui modifie une valeur stockée. Une modification doit être enregistrée par tout le réseau : elle nécessite donc une transaction, coûte du gas et ne prend effet qu'une fois la transaction incluse dans un bloc. Séparer les deux types de fonctions montre clairement quels appels sont des lectures gratuites et lesquels modifient le contrat.",
          ],
          exampleCaption: "Une fonction lit le nombre stocké et l'autre le remplace.",
          keyPoints: [
            "Une fonction view lit l'état et ne peut pas le modifier.",
            "Les lectures peuvent se faire hors chaîne gratuitement ; les écritures nécessitent une transaction et du gas.",
            "Déclarer une variable public amène Solidity à créer un getter pour vous.",
          ],
        },
        {
          title: "Émettre des événements quand l'état change",
          explain: [
            "Un événement est une entrée de journal qu'un contrat écrit pendant l'exécution d'une transaction. Les événements sont stockés avec l'enregistrement de la transaction, et non dans le stockage du contrat : ils sont donc peu coûteux à écrire. Les contrats ne peuvent pas les relire. Ils sont destinés au monde extérieur.",
            "Les applications, les portefeuilles et les indexeurs (des services qui construisent des bases de données interrogeables à partir des données de la chaîne) écoutent les événements pour savoir ce qui s'est passé sans relire chaque variable. Une bonne habitude consiste à émettre un événement à chaque changement d'état important, en y incluant l'auteur de la modification et la nouvelle valeur. Marquer un champ indexed permet aux auditeurs de filtrer sur ce champ.",
          ],
          exampleCaption: "Chaque appel à set laisse une entrée de journal que les applications peuvent écouter.",
          keyPoints: [
            "Les événements sont des journaux pour les lecteurs hors chaîne ; les contrats ne peuvent pas les lire.",
            "Émettez un événement à chaque changement d'état important.",
            "Les champs indexed peuvent servir à filtrer les événements.",
          ],
        },
      ],
      quiz: {
        prompt: "Pourquoi les fonctions getter en Solidity utilisent-elles le modificateur `view` ?",
        options: [
          "Elles sont autorisées à modifier le stockage sans payer de gas",
          "Elles promettent de ne pas modifier l'état sur la chaîne et peuvent être appelées hors chaîne sans transaction",
          "Elles émettent automatiquement un événement à chaque lecture",
        ],
        explanation:
          "Les fonctions `view` lisent l'état sans écrire dans le stockage, ce qui permet aux appels RPC hors chaîne de les exécuter gratuitement.",
      },
    },
    "mod-functions-control": {
      title: "Module 2 : fonctions, paramètres et bornes",
      summary: "Écrivez des fonctions pures, validez les entrées et protégez-vous contre le sous-dépassement et la division par zéro.",
      lessons: [
        {
          title: "Paramètres et valeurs de retour des fonctions",
          explain: [
            "Une fonction reçoit des entrées appelées paramètres et peut renvoyer des sorties appelées valeurs de retour. En Solidity, chaque paramètre et chaque valeur de retour a un type déclaré, par exemple uint256 pour un nombre entier jamais négatif.",
            "Une fonction qui ne travaille qu'avec ses entrées, sans lire ni écrire l'état du contrat, est marquée pure. Les fonctions pures sont faciles à tester, car les mêmes entrées donnent toujours la même sortie.",
            "Solidity n'a pas de fractions. La division de deux nombres entiers abandonne le reste : 7 divisé par 2 donne 3. Une division par zéro arrête l'appel avec une erreur.",
          ],
          exampleCaption: "Deux fonctions pures, dont l'une renvoie deux valeurs nommées.",
          keyPoints: [
            "Les paramètres et les valeurs de retour ont toujours des types explicites.",
            "Une fonction pure ne touche pas à l'état du contrat.",
            "La division entière arrondit vers le bas et la division par zéro provoque un revert.",
          ],
        },
        {
          title: "Utiliser des erreurs personnalisées pour les entrées invalides",
          explain: [
            "Lorsqu'une fonction reçoit une entrée qu'elle ne peut pas accepter, elle doit effectuer un revert. Un revert arrête l'appel et annule toutes les modifications effectuées jusque-là, comme si la transaction n'avait jamais été exécutée. L'appelant paie tout de même le gas consommé jusqu'à ce point.",
            "Une erreur personnalisée est un motif nommé pour le revert. Vous la déclarez une fois avec le mot-clé error et la déclenchez avec revert. Les erreurs personnalisées peuvent transporter des valeurs, ce qui aide l'appelant à voir exactement ce qui n'a pas fonctionné, et elles coûtent moins de gas que de longs messages texte. Vérifiez les entrées au début de la fonction, avant de modifier quoi que ce soit.",
          ],
          exampleCaption: "Les entrées incorrectes sont rejetées avec une erreur nommée avant tout calcul.",
          keyPoints: [
            "Un revert annule toutes les modifications d'état effectuées pendant l'appel.",
            "Les erreurs personnalisées sont nommées, peuvent transporter des données et coûtent moins cher que des messages texte.",
            "Validez d'abord les entrées, puis effectuez le travail.",
          ],
        },
        {
          title: "Imposer des bornes aux compteurs et aux registres",
          explain: [
            "Une borne est une limite qu'une valeur ne doit pas franchir, par exemple un compteur qui ne peut jamais dépasser un maximum ni descendre sous zéro. Depuis Solidity 0.8, le langage effectue déjà un revert lorsqu'un nombre dépasse la capacité de son type, dans un sens ou dans l'autre, mais vos propres limites sont généralement bien plus strictes que celles du type.",
            "Vérifiez la borne avant d'écrire. Si la nouvelle valeur enfreint la règle, effectuez un revert avec une erreur claire. La même idée s'applique à un registre, c'est-à-dire une liste d'entrées stockée : rejetez les noms vides, les doublons et les entrées au-delà d'une limite de taille. Ces vérifications gardent l'état stocké valide, quel que soit l'appelant du contrat.",
          ],
          exampleCaption: "Le compteur ne peut jamais sortir de l'intervalle de 0 à 10.",
          keyPoints: [
            "Solidity 0.8 et les versions ultérieures effectuent par défaut un revert en cas de dépassement ou de sous-dépassement.",
            "Imposez vos propres limites avec des vérifications explicites et des erreurs claires.",
            "Vérifiez avant d'écrire afin que l'état stocké soit toujours valide.",
          ],
        },
      ],
      quiz: {
        prompt: "Que se passe-t-il en Solidity 0.8+ si vous calculez `5 - 10` sur un `uint256` sans protection ?",
        options: [
          "La valeur boucle silencieusement jusqu'à type(uint256).max - 4",
          "Le résultat est 0",
          "L'exécution effectue un revert avec un panic de sous-dépassement arithmétique (ou une erreur personnalisée si la vérification a lieu avant)",
        ],
        explanation:
          "Solidity 0.8+ effectue par défaut une arithmétique vérifiée et provoque un revert en cas de sous-dépassement ou de dépassement.",
      },
    },
  },
};
