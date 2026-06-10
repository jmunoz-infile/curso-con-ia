Entrevista de Arquitectura socratica:

Es una tecnica donde invertimos el rol de la IA: En lugar de ejecutar ordenes, el modelo actua como Arquitecto senior y nos entrevista con preguntas opcion multiple para extraer las decisiones clave de diseño.

El resultado no es codigo, es un conjunto de artefacto (specs.md, backlog.md) que dirigen todas las tareas.


Proceso
1. Idea vaga: 
2. Entrevista IA:AskUserQUestion para extraer requerimientos
3. Decisiones: El humano elige el stack, alcance y modelo de datos
4. Artefactos: specs.md backlog.md


Actividad 0 : De specs a proyecto Real:

Lanzar la entrevista de especificacion:
Abrir cloude

Responder y Decidir:
Evaluar cada pregunta de claude con criterio tecnico. Cada respuesta se convierte en una linea del contrato

Revisar y aprobar specs.md

La IA ejecuta el scaffolding.
Con todas las specs aprobadas, claude corre los comandos: crea el proyecto, instala las dependencias.


Prompt 0:
Analiza los archivos del proyecto (specs.md, backlog.md, design.md si existen). Identifica TODO lo que necesitas saber para especificar el frontend sin ambigüedad y formula todas tus preguntas en una sola ronda usando 'AskUserQuestion'. No asumas ningún valor por defecto. Con mis respuestas, evalúa si quedan dudas — si las hay, haz una segunda ronda con solo las preguntas pendientes. Cuando tengas certeza total, genera frontend-specs.md en Markdown con: stack y versiones, dependencias, modelo de datos, arquitectura de componentes, estructura de carpetas y reglas de negocio. No escribas código hasta que confirme el documento