import type { CourseTranslation } from "../types";

export const translation: CourseTranslation = {
  title: "Programação e contratos inteligentes do zero",
  description:
    "Comece sem nenhuma experiência prévia. Aprenda variáveis de estado, funções, parâmetros, segurança aritmética e seu primeiro armazenamento persistente em contrato.",
  difficulty: "Nível 0: Iniciante absoluto",
  modules: {
    "mod-variables-state": {
      title: "Módulo 1: Variáveis, estado e persistência",
      summary:
        "Entenda como o armazenamento persistente do contrato difere da memória efêmera de uma função.",
      lessons: [
        {
          title: "O que é uma variável de estado?",
          explain: [
            "Um contrato inteligente é um programa armazenado em uma blockchain. Uma variável de estado é um valor que o contrato mantém entre chamadas. Você a declara no nível superior do contrato, fora de qualquer função, e ela fica no armazenamento (storage) do contrato on-chain.",
            "Uma variável declarada dentro de uma função é diferente. Ela existe apenas enquanto a função está em execução e depois é descartada.",
            "As variáveis de estado são a memória de longo prazo do contrato: saldos, proprietários e configurações ficam todos ali. Escrever em uma delas custa gas, a taxa paga para executar código on-chain, então armazene apenas o necessário.",
          ],
          exampleCaption:
            "A variável count sobrevive entre chamadas, enquanto next existe apenas dentro de uma chamada.",
          keyPoints: [
            "Variáveis de estado são declaradas fora das funções e persistem on-chain.",
            "Variáveis locais vivem apenas durante uma chamada de função.",
            "Escrever no storage custa gas, então mantenha os dados armazenados pequenos.",
          ],
        },
        {
          title: "Ler o estado com getters view e alterar o estado com setters",
          explain: [
            "Um getter é uma função que retorna um valor armazenado. Em Solidity, você o marca como view, o que é uma promessa de que ele lê o estado, mas nunca o altera. Como nada muda, um app pode chamá-lo diretamente em um nó, de graça, sem enviar uma transação.",
            "Um setter é uma função que altera um valor armazenado. Uma alteração precisa ser registrada por toda a rede, então exige uma transação, custa gas e só tem efeito depois que a transação é incluída em um bloco. Manter os dois tipos separados deixa claro quais chamadas são leituras gratuitas e quais alteram o contrato.",
          ],
          exampleCaption: "Uma função lê o número armazenado e a outra o substitui.",
          keyPoints: [
            "Uma função view lê o estado e não pode modificá-lo.",
            "Leituras podem ser feitas off-chain de graça; escritas exigem transação e gas.",
            "Marcar uma variável como public faz o Solidity criar um getter para você.",
          ],
        },
        {
          title: "Emitir eventos quando o estado muda",
          explain: [
            "Um evento é um registro de log que o contrato grava enquanto uma transação é executada. Os eventos são guardados junto ao registro da transação, não no storage do contrato, por isso são baratos de gravar. Os contratos não conseguem lê-los depois. Eles existem para o mundo externo.",
            "Apps, carteiras e indexadores (serviços que montam bancos de dados pesquisáveis a partir de dados da rede) escutam eventos para saber o que aconteceu sem reler todas as variáveis. Um bom hábito é emitir um evento sempre que um estado importante mudar, incluindo quem fez a mudança e o novo valor. Marcar um campo como indexed permite que os ouvintes filtrem por ele.",
          ],
          exampleCaption: "Cada chamada a set deixa um registro de log que os apps podem escutar.",
          keyPoints: [
            "Eventos são logs para leitores off-chain; contratos não conseguem lê-los.",
            "Emita um evento sempre que um estado importante mudar.",
            "Campos indexed podem ser usados para filtrar eventos.",
          ],
        },
      ],
      quiz: {
        prompt: "Por que funções getter em Solidity usam o modificador `view`?",
        options: [
          "Elas têm permissão para modificar o storage sem pagar gas",
          "Elas prometem não modificar o estado on-chain e podem ser chamadas off-chain sem uma transação",
          "Elas emitem automaticamente um evento a cada leitura",
        ],
        explanation:
          "Funções `view` leem o estado sem escrever no storage, o que permite que chamadas RPC off-chain as executem de graça.",
      },
    },
    "mod-functions-control": {
      title: "Módulo 2: Funções, parâmetros e limites",
      summary:
        "Escreva funções pure, valide entradas e proteja-se contra underflow e divisão por zero.",
      lessons: [
        {
          title: "Parâmetros e valores de retorno de funções",
          explain: [
            "Uma função recebe entradas chamadas parâmetros e pode devolver saídas chamadas valores de retorno. Em Solidity, cada parâmetro e valor de retorno tem um tipo declarado, como uint256 para um número inteiro que nunca é negativo.",
            "Uma função que trabalha apenas com suas entradas, sem ler nem escrever o estado do contrato, é marcada como pure. Funções pure são fáceis de testar porque as mesmas entradas sempre produzem a mesma saída.",
            "Solidity não tem frações. A divisão de dois números inteiros descarta o resto, então 7 dividido por 2 é 3. Dividir por zero interrompe a chamada com um erro.",
          ],
          exampleCaption: "Duas funções pure, uma das quais retorna dois valores nomeados.",
          keyPoints: [
            "Parâmetros e valores de retorno sempre têm tipos explícitos.",
            "Uma função pure não toca no estado do contrato.",
            "A divisão inteira arredonda para baixo e dividir por zero causa revert.",
          ],
        },
        {
          title: "Usar erros personalizados para entradas inválidas",
          explain: [
            "Quando uma função recebe uma entrada que não pode aceitar, ela deve reverter. Um revert interrompe a chamada e desfaz todas as alterações feitas até então, como se a transação nunca tivesse sido executada. Quem chamou ainda paga pelo gas usado até aquele ponto.",
            "Um erro personalizado é um motivo nomeado para o revert. Você o declara uma vez com a palavra-chave error e o dispara com revert. Erros personalizados podem carregar valores, o que ajuda quem chamou a ver exatamente o que deu errado, e custam menos gas que mensagens de texto longas. Verifique as entradas no início da função, antes de alterar qualquer coisa.",
          ],
          exampleCaption:
            "Entradas ruins são rejeitadas com um erro nomeado antes que qualquer cálculo seja feito.",
          keyPoints: [
            "Um revert desfaz todas as mudanças de estado feitas na chamada.",
            "Erros personalizados têm nome, podem carregar dados e são mais baratos que mensagens de texto.",
            "Valide as entradas primeiro e só depois faça o trabalho.",
          ],
        },
        {
          title: "Impor limites em contadores e registros",
          explain: [
            "Um limite é uma fronteira dentro da qual um valor deve permanecer, como um contador que nunca pode passar de um máximo nem ficar abaixo de zero. Desde o Solidity 0.8, a linguagem já reverte quando um número sofre overflow ou underflow no seu tipo, mas os seus próprios limites costumam ser bem mais restritos que os do tipo.",
            "Verifique o limite antes de escrever. Se o novo valor quebraria a regra, reverta com um erro claro. A mesma ideia vale para um registro, que é uma lista armazenada de entradas: rejeite nomes vazios, duplicatas e entradas além de um limite de tamanho. Essas verificações mantêm o estado armazenado válido, não importa quem chame o contrato.",
          ],
          exampleCaption: "O contador nunca consegue sair do intervalo de 0 a 10.",
          keyPoints: [
            "Solidity 0.8 e posteriores revertem em overflow e underflow por padrão.",
            "Imponha seus próprios limites com verificações explícitas e erros claros.",
            "Verifique antes de escrever, para que o estado armazenado seja sempre válido.",
          ],
        },
      ],
      quiz: {
        prompt:
          "O que acontece no Solidity 0.8+ se você subtrair `5 - 10` em `uint256` sem uma proteção?",
        options: [
          "O valor dá a volta silenciosamente para type(uint256).max - 4",
          "Retorna 0",
          "A execução é revertida com um panic de underflow aritmético (ou um erro personalizado, se você verificar antes)",
        ],
        explanation:
          "O Solidity 0.8+ faz aritmética verificada por padrão e reverte em underflow/overflow.",
      },
    },
  },
};
