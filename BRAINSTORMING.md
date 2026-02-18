# BRAINSTORMING -- MVP APP DE RECOMENDACIÓN CONJUNTA DE PELÍCULAS

## 1. Concepto del MVP

Aplicación web que permite:

-   Registrar películas vistas.
-   Valorar películas (1--5).
-   Construir automáticamente un perfil de preferencias.
-   Generar recomendaciones conjuntas entre dos usuarios.
-   Explicar por qué se recomienda cada película.

Se elimina toda funcionalidad social del MVP (comentarios, seguidores,
gamificación, etc.).

------------------------------------------------------------------------

## 2. Problema que resuelve

Maximizar la satisfacción conjunta de dos usuarios al elegir una
película, minimizando el desacuerdo.

------------------------------------------------------------------------

## 3. Funcionalidades del MVP

### Usuarios

-   Registro / Login seguro.
-   Historial de películas vistas.
-   Sistema de valoración (1--5 estrellas).

### Perfil automático

-   Media de rating por género.
-   Top 5 actores mejor valorados.
-   Top 3 directores mejor valorados.

### Recomendación conjunta

Entrada: - Usuario A. - Usuario B. - Filtros opcionales (género, año,
duración). - Modo de recomendación (equilibrado, priorizar rating,
priorizar gustos habituales, etc.).

Proceso: 1. Excluir películas ya vistas por cualquiera. 2. Aplicar
filtros. 3. Calcular score individual por usuario. 4. Combinar scores
con penalización por desacuerdo. 5. Devolver Top 10 ordenado. 6. Generar
explicación automática.

------------------------------------------------------------------------

## 4. Modelo de Recomendación

### Score individual

score_user =\
(afinidad_genero \* Wg)\
+ (afinidad_actor \* Wa)\
+ (afinidad_director \* Wd)\
+ (rating_global_normalizado \* Wr)

Donde: - Afinidad género = media de rating del usuario en ese género. -
Afinidad actor = media de rating en películas con ese actor. - Afinidad
director = media de rating en películas de ese director. - Rating global
normalizado = rating externo / 10.

### Score grupal

score_group =\
(score_A + score_B)\
- λ \* \|score_A - score_B\|

λ = factor de penalización por desacuerdo.

------------------------------------------------------------------------

## 5. Arquitectura propuesta

Frontend: - React.

Backend: - Node.js + Express (o Django).

Base de datos: - PostgreSQL.

API externa: - TMDB (con sistema de cache local).

Flujo: Cliente → Backend → Base de datos\
Backend → API externa (solo si la película no está cacheada)

------------------------------------------------------------------------

## 6. Diseño de Base de Datos (mínimo)

-   users
-   movies
-   genres
-   movie_genres
-   actors
-   movie_actors
-   directors
-   movie_directors
-   user_movie (relación usuario--película con rating)
-   user_genre_stats
-   user_actor_stats
-   user_director_stats

Las métricas agregadas se actualizan cuando el usuario añade/modifica un
rating.

------------------------------------------------------------------------

## 7. Consideraciones técnicas importantes

-   Hash seguro de contraseñas (bcrypt).
-   Uso de JWT o sistema de sesiones.
-   Validación de input.
-   Indexación por género para optimizar búsquedas.
-   Exclusión temprana de películas vistas.
-   Sistema de cache para evitar abuso de API externa.
-   Explicabilidad obligatoria en cada recomendación.

------------------------------------------------------------------------

## 8. Decisiones clave del MVP

-   Recomendación en tiempo real optimizada.
-   Top 10 resultados en lugar de una sola película.
-   Posibilidad de cambiar modos de recomendación (internamente cambia
    pesos).
-   Sin funcionalidades sociales.
-   Sistema basado en similitud ponderada (no IA compleja).

------------------------------------------------------------------------

## 9. Diferenciación

El núcleo del producto no es el tracking personal, sino la recomendación
conjunta optimizada para minimizar conflicto.

------------------------------------------------------------------------

## 10. Alcance controlado

Se excluye del MVP: - Comentarios. - Seguidores. - Gamificación. -
Eventos. - Recomendaciones para más de 2 usuarios.

Se prioriza: - Modelo matemático sólido. - Arquitectura limpia. -
Rendimiento. - Seguridad. - Explicabilidad.
