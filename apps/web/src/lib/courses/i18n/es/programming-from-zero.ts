import type { CourseTranslation } from "../types";

export const translation: CourseTranslation = {
  title: "Programación y contratos inteligentes desde cero",
  description:
    "Empieza sin ninguna experiencia previa. Aprende variables de estado, funciones, parámetros, seguridad aritmética y tu primer almacenamiento persistente en un contrato.",
  difficulty: "Nivel 0: Principiante absoluto",
  modules: {
    "mod-variables-state": {
      title: "Módulo 1: Variables, estado y persistencia",
      summary:
        "Entiende en qué se diferencia el almacenamiento persistente de un contrato de la memoria efímera de una función.",
      lessons: [
        {
          title: "¿Qué es una variable de estado?",
          explain: [
            "Un contrato inteligente es un programa almacenado en una blockchain. Una variable de estado es un valor que el contrato conserva entre llamadas. La declaras en el nivel superior del contrato, fuera de cualquier función, y vive en el almacenamiento del contrato en la cadena.",
            "Una variable declarada dentro de una función es distinta. Solo existe mientras la función se ejecuta y después se descarta.",
            "Las variables de estado son la memoria a largo plazo del contrato: ahí viven los saldos, los propietarios y los ajustes. Escribir en una cuesta gas, la tarifa que se paga por ejecutar código en la cadena, así que guarda solo lo que necesites.",
          ],
          exampleCaption:
            "La variable count sobrevive entre llamadas, mientras que next solo existe dentro de una llamada.",
          keyPoints: [
            "Las variables de estado se declaran fuera de las funciones y persisten en la cadena.",
            "Las variables locales solo viven lo que dura una llamada a la función.",
            "Escribir en el almacenamiento cuesta gas, así que guarda pocos datos.",
          ],
        },
        {
          title: "Leer el estado con getters view vs. modificarlo con setters",
          explain: [
            "Un getter es una función que devuelve un valor almacenado. En Solidity la marcas como `view`, que es la promesa de que lee el estado pero nunca lo cambia. Como nada cambia, una aplicación puede llamarla directamente en un nodo de forma gratuita, sin enviar una transacción.",
            "Un setter es una función que cambia un valor almacenado. Toda la red debe registrar el cambio, por lo que necesita una transacción, cuesta gas y solo surte efecto cuando la transacción se incluye en un bloque. Mantener separados los dos tipos deja claro qué llamadas son lecturas gratuitas y cuáles cambian el contrato.",
          ],
          exampleCaption: "Una función lee el número almacenado y la otra lo reemplaza.",
          keyPoints: [
            "Una función view lee el estado y no puede modificarlo.",
            "Las lecturas pueden hacerse fuera de la cadena gratis; las escrituras necesitan una transacción y gas.",
            "Marcar una variable como public hace que Solidity cree un getter por ti.",
          ],
        },
        {
          title: "Emitir eventos cuando cambia el estado",
          explain: [
            "Un evento es una entrada de registro que un contrato escribe mientras se ejecuta una transacción. Los eventos se guardan con el registro de la transacción, no en el almacenamiento del contrato, por lo que es barato escribirlos. Los contratos no pueden volver a leerlos. Existen para el mundo exterior.",
            "Las aplicaciones, billeteras e indexadores (servicios que construyen bases de datos consultables a partir de datos de la cadena) escuchan los eventos para saber qué pasó sin releer cada variable. Un buen hábito es emitir un evento cada vez que cambie un estado importante e incluir tanto quién hizo el cambio como el nuevo valor. Marcar un campo como `indexed` permite a quienes escuchan filtrar por él.",
          ],
          exampleCaption:
            "Cada llamada a set deja una entrada de registro que las aplicaciones pueden escuchar.",
          keyPoints: [
            "Los eventos son registros para lectores fuera de la cadena; los contratos no pueden leerlos.",
            "Emite un evento siempre que cambie un estado importante.",
            "Los campos indexados sirven para filtrar eventos.",
          ],
        },
      ],
      quiz: {
        prompt: "¿Por qué las funciones getter en Solidity usan el modificador `view`?",
        options: [
          "Se les permite modificar el almacenamiento sin pagar gas",
          "Prometen no modificar el estado en la cadena y pueden llamarse fuera de la cadena sin una transacción",
          "Emiten automáticamente un evento en cada lectura",
        ],
        explanation:
          "Las funciones `view` leen el estado sin escribir en el almacenamiento, lo que permite que las llamadas RPC fuera de la cadena las ejecuten gratis.",
      },
    },
    "mod-functions-control": {
      title: "Módulo 2: Funciones, parámetros y límites",
      summary:
        "Escribe funciones puras, valida las entradas y protégete contra el underflow y la división entre cero.",
      lessons: [
        {
          title: "Parámetros y valores de retorno de las funciones",
          explain: [
            "Una función recibe entradas llamadas parámetros y puede devolver salidas llamadas valores de retorno. En Solidity, cada parámetro y valor de retorno tiene un tipo declarado, como `uint256` para un número entero que nunca es negativo.",
            "Una función que solo trabaja con sus entradas, y que no lee ni escribe el estado del contrato, se marca como `pure`. Las funciones puras son fáciles de probar porque las mismas entradas siempre dan la misma salida.",
            "Solidity no tiene fracciones. Al dividir dos números enteros se descarta el resto, así que 7 dividido entre 2 es 3. Dividir entre cero detiene la llamada con un error.",
          ],
          exampleCaption: "Dos funciones puras, una de las cuales devuelve dos valores con nombre.",
          keyPoints: [
            "Los parámetros y valores de retorno siempre tienen tipos explícitos.",
            "Una función pure no toca el estado del contrato.",
            "La división entera redondea hacia abajo y dividir entre cero revierte.",
          ],
        },
        {
          title: "Usar errores personalizados para entradas no válidas",
          explain: [
            "Cuando una función recibe una entrada que no puede aceptar, debe revertir. Un revert detiene la llamada y deshace todos los cambios hechos hasta ese momento, como si la transacción nunca se hubiera ejecutado. Quien llama igual paga el gas consumido hasta ese punto.",
            "Un error personalizado es un motivo con nombre para el revert. Lo declaras una vez con la palabra clave `error` y lo lanzas con `revert`. Los errores personalizados pueden llevar valores, lo que ayuda a quien llama a ver exactamente qué falló, y cuestan menos gas que los mensajes de texto largos. Comprueba las entradas al inicio de la función, antes de cambiar nada.",
          ],
          exampleCaption:
            "Las entradas incorrectas se rechazan con un error con nombre antes de hacer cualquier cálculo.",
          keyPoints: [
            "Un revert deshace todos los cambios de estado hechos en la llamada.",
            "Los errores personalizados tienen nombre, pueden llevar datos y son más baratos que los mensajes de texto.",
            "Primero valida las entradas y luego haz el trabajo.",
          ],
        },
        {
          title: "Imponer límites en contadores y registros",
          explain: [
            "Un límite es una frontera que un valor debe respetar, como un contador que nunca puede superar un máximo ni bajar de cero. Desde Solidity 0.8 el lenguaje ya revierte cuando un número desborda su tipo por arriba o por abajo, pero tus propios límites suelen ser mucho más estrictos que los del tipo.",
            "Comprueba el límite antes de escribir. Si el nuevo valor rompería la regla, revierte con un error claro. La misma idea se aplica a un registro, que es una lista almacenada de entradas: rechaza nombres vacíos, duplicados y entradas que superen un tamaño máximo. Estas comprobaciones mantienen válido el estado almacenado sin importar quién llame al contrato.",
          ],
          exampleCaption: "El contador nunca puede salir del rango de 0 a 10.",
          keyPoints: [
            "Solidity 0.8 y posteriores revierten por defecto ante overflow y underflow.",
            "Impón tus propios límites con comprobaciones explícitas y errores claros.",
            "Comprueba antes de escribir para que el estado almacenado sea siempre válido.",
          ],
        },
      ],
      quiz: {
        prompt:
          "¿Qué ocurre en Solidity 0.8+ si restas `5 - 10` en `uint256` sin ninguna protección?",
        options: [
          "Da la vuelta en silencio hasta type(uint256).max - 4",
          "Devuelve 0",
          "Revierte con un panic de underflow aritmético (o con un error personalizado si lo compruebas antes)",
        ],
        explanation:
          "Solidity 0.8+ realiza aritmética comprobada por defecto y revierte ante underflow u overflow.",
      },
    },
  },
};
