# Plan: hablar con una IA dentro de la aplicación

Estado: **construido (opción A)** el 21/12/2026. Worker `cpbv-asistente` en la cuenta gratuita de Cloudflare del usuario, modelo `@cf/zai-org/glm-4.7-flash` con el razonamiento apagado (con él encendido devolvía respuestas vacías). Código en `servicios/chat-worker.js`.

## Qué se quiere
Escribir una pregunta en el asistente y que una IA conteste ahí mismo, con los datos del calendario abierto. Y que pueda manejar la aplicación: «hazme el calendario de 2028» y que lo genere. Gratis siempre, para todo el mundo, sin riesgo de cobro.

## Qué no se puede
- **Incrustar ChatGPT o Gemini tal cual.** Sus webs no se dejan meter dentro de otra.
- **La API gratuita de Gemini.** Para usuarios del Espacio Económico Europeo exige el servicio de pago.
- **La IA que trae Chrome.** Solo en ordenador, y necesita 22 GB libres.
- **Poner una clave en el código.** El repositorio es público: cualquiera la copiaría.

## Las dos opciones
| | A. Intermediario en Cloudflare | B. Cada uno con su cuenta de OpenRouter |
|---|---|---|
| Quién necesita cuenta | Solo quien mantiene la aplicación, una gratuita | Cada persona |
| Coste | 0 €. El plan gratuito no pide tarjeta; al llegar al tope da error, no cobra | 0 € con los modelos gratuitos |
| Tope | 10.000 unidades al día entre todos: unas 500 preguntas (estimación) | 50 preguntas al día por persona |
| Para quien pregunta | Escribir y ya | Registrarse y volver |
| Datos | Pasan por Cloudflare | Pasan por OpenRouter y el proveedor del modelo |

**Recomendada: la A.** Al llegar al tope, el asistente vuelve a lo de ahora.

## Que maneje la aplicación
La IA no toca nada directamente. Elige una acción de una lista cerrada y la ejecuta el código de la aplicación:

| Acción | Necesita que la persona acepte |
|---|---|
| Abrir un calendario, un día o un subíndice | No |
| Revisar y explicar un fallo | No |
| Generar uno o varios años | No: crea calendarios nuevos, no pisa ninguno |
| Cambiar un día | Sí, enseñando antes el efecto |
| Borrar | No se le da |

El motor sigue siendo quien reparte y comprueba. La IA no calcula turnos.

Sin IA ya funciona lo básico: «genera el calendario de 2028», «enséñame e31».

## Pasos
1. Cuenta gratuita de Cloudflare (la abre el usuario, sin tarjeta).
2. Intermediario de unas cien líneas: solo acepta peticiones de esta web, limita por persona y no guarda nada.
3. Conectar el asistente con la lista de acciones.
4. Prueba: veinte preguntas reales con respuesta conocida. Si acierta menos de dieciocho, no se publica.

## Riesgos
- Los modelos gratuitos se equivocan más que los de pago. Por eso los datos los pone el motor y la IA solo los explica.
- Cloudflare puede cambiar su plan gratuito. Sin tarjeta puesta no puede cobrar: dejaría de contestar.
- Aviso en pantalla: no escribir datos personales.

## Fuentes
- Cloudflare, unidades gratuitas y qué pasa al agotarlas: https://developers.cloudflare.com/workers-ai/platform/pricing/
- Cloudflare, plan gratuito sin tarjeta: https://www.cloudflare.com/product/workers-ai/
- OpenRouter, 50 peticiones al día y 20 por minuto: https://openrouter.zendesk.com/hc/en-us/articles/39501163636379
- Google, servicio de pago obligatorio para usuarios del EEE (texto de octubre de 2025; confirmar el vigente antes de construir): https://ai.google.dev/gemini-api/terms-archive/terms_10_07_25
- Chrome, solo ordenador y 22 GB libres: https://developer.chrome.com/docs/modern-web-guidance/guides/built-in-ai/language-model
