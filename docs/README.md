# 📋 Documentación de Arquitectura - AppPelis

Guía completa de la arquitectura, autenticación, permisos y flujos principales del sistema de recomendación de películas AppPelis.

## 📑 Tabla de Contenidos

### [1. Arquitectura General](./01-arquitectura-general.md)
Diagrama de capas y componentes principales del sistema.

**Incluye:**
- 📊 Diagrama de capas (Frontend → API → Backend → Database → TMDB)
- 🏗️ Componentes principales por capa
- 🔌 Integración con TMDB API
- 💾 Capas de datos y cache

**Lectura recomendada para:** Entender la estructura general del proyecto

---

### [2. Flujos de Autenticación](./02-flujo-autenticacion.md)
Detalle completo de los flujos de registro, login, refresh de tokens y logout.

**Incluye:**
- 🔐 Flujo de Registro (Sign Up)
- 🔓 Flujo de Login con JWT
- 🔄 Flujo de Refresh Token (mantener sesión activa)
- 🚪 Flujo de Logout
- 🛡️ Protección de rutas
- ✅ Best practices de seguridad (bcrypt, HTTPS, CORS, rate limiting)

**Detalles de seguridad:**
- JWT claims estructura
- Almacenamiento seguro de tokens
- Expiración de tokens (access: 1h, refresh: 7d)
- Hash de passwords con bcrypt

**Lectura recomendada para:** Implementar autenticación segura

---

### [3. Modelo de Datos](./03-modelo-datos.md)
Esquema completo de PostgreSQL con relaciones y optimizaciones.

**Incluye:**
- 📊 Diagrama Entidad-Relación (8 tablas principales)
- 🔑 Índices críticos para rendimiento
- 📈 Flujo de actualización de estadísticas
- 🚀 Consultas críticas optimizadas
- ✔️ Constraints y validaciones en BD

**Tablas principales:**
- `users` - Información de usuarios
- `movies` - Catálogo de películas (cacheado desde TMDB)
- `ratings` - Valoraciones de usuarios
- `genres`, `actors`, `directors` - Entidades de películas
- `user_*_stats` - Perfiles de preferencias agregadas

**Lectura recomendada para:** Entender la persistencia de datos

---

### [4. Permisos y Control de Acceso](./04-permisos-roles.md)
Matriz de permisos, autorización a nivel de recurso y validación de entrada.

**Incluye:**
- 🔐 Matriz de permisos por rol
- 📋 Endpoints públicos vs protegidos
- ✅ Autorización a nivel de recurso
- 🛡️ Flujo de validación OWASP (sanitización, validación, autorización)
- 📡 Seguridad en tránsito (HTTPS, CORS, rate limiting)
- 🔒 Política de contraseñas
- 📝 Registro de auditoría (futuro)

**Control de acceso:**
- Público: /auth/register, /auth/login
- Autenticado: Todo lo demás (requiere JWT válido)
- Autorización: Cada usuario solo ve/modifica sus propios datos

**Lectura recomendada para:** Implementar seguridad y autorización

---

### [5. Flujo de Recomendación](./05-flujo-recomendacion.md)
El corazón del sistema: algoritmo de scoring conjunto para maximizar satisfacción conjunta.

**Incluye:**
- 📊 Flujo general de obtención de recomendaciones
- 🧮 Algoritmo de scoring (fórmula matemática)
- 📈 Cálculo paso a paso de scores individuales
- 👥 Cálculo de score grupal (Group Score)
- 🎯 Aplicación de filtros (género, año, duración, rating)
- 💡 Generación de explicaciones personalizadas
- 📋 Estructura de explicación JSON
- 🎛️ Modos de recomendación (Balanced, Rating-Focused, Preference-Focused)
- ⚡ Optimización de rendimiento (target: <2 segundos)

**Fórmula principal:**
```
Group_Score = (Score_A + Score_B) - λ × |Score_A - Score_B|
```
- `Score_A`: Puntuación de usuario A (0.0 - 1.0)
- `Score_B`: Puntuación de usuario B (0.0 - 1.0)
- `λ`: Factor de penalización por desacuerdo (default: 0.5)

**Lectura recomendada para:** Implementar el algoritmo de recomendación

---

## 🚀 Guía Rápida de Implementación

### Orden sugerido de lectura según rol:

#### 👨‍💼 **Líder de Proyecto**
1. Arquitectura General
2. Flujo de Recomendación
3. Permisos y Control de Acceso

#### 👨‍💻 **Desarrollador Frontend**
1. Arquitectura General
2. Flujos de Autenticación
3. Flujo de Recomendación (para entender requests/responses)

#### 🛠️ **Desarrollador Backend**
1. Arquitectura General
2. Modelo de Datos
3. Flujos de Autenticación
4. Permisos y Control de Acceso
5. Flujo de Recomendación

#### 🔐 **Security Engineer**
1. Permisos y Control de Acceso
2. Flujos de Autenticación
3. Modelo de Datos (constraints)

#### 🗄️ **DBA**
1. Modelo de Datos
2. Flujo de Recomendación (para entender queries)

---

## 📌 Puntos Clave a Recordar

### Seguridad
- ✅ **Autenticación**: JWT con tokens de corta duración
- ✅ **Autorización**: Verificar propietario en backend (no confiar en cliente)
- ✅ **Validación**: Sanitizar + Validar + TypeCheck + Autorizar
- ✅ **HTTPS**: Obligatorio en producción
- ✅ **Rate Limiting**: Proteger endpoints de abuso

### Rendimiento
- ⚡ **Target**: <2 segundos para top 10 recomendaciones
- 💾 **Cache**: 1 minuto para resultados (invalidar al nuevo rating)
- 🗃️ **Índices**: En user_id, movie_id, género, actor, director
- 🚀 **Pre-filter**: Excluir películas vistas antes de scoring

### Algoritmo
- 📊 **Scoring individual**: Suma ponderada de afinidades
- 👥 **Scoring grupal**: Balance entre satisfacción y consenso
- 🎯 **Parámetro λ**: Controla peso del desacuerdo (default 0.5)
- 💡 **Explicaciones**: Personalizadas y legibles para usuario

### Datos
- 🔄 **Actualización de stats**: Transaccional (consistencia)
- 🗂️ **Normalización**: Evitar redundancia, facilitar queries
- 📱 **Escalabilidad**: Prepared statements, índices, caching

---

## 🔗 Referencias Externas

- [CLAUDE.md](../CLAUDE.md) - Instrucciones del proyecto
- [Constitution](../.specify/memory/constitution.md) - Principios de gobierno
- [Security Guidelines](../.specify/memory/security-guidelines.md) - Guía de seguridad detallada
- [BRAINSTORMING.md](../BRAINSTORMING.md) - Concepto original del proyecto

---

## 📝 Notas de Versionado

- **v1.0** (Febrero 2026): Documentación inicial completa
  - 5 diagramas arquitectónicos en Mermaid
  - Cobertura completa de autenticación
  - Modelo de datos normalizado
  - Permisos y OWASP compliance
  - Algoritmo de recomendación detallado

---

## ❓ Preguntas Frecuentes

**P: ¿Por qué usar JWT en lugar de sesiones?**
A: JWT es stateless, escalable y apropiado para APIs modernas. Ver [Flujos de Autenticación](./02-flujo-autenticacion.md).

**P: ¿Cómo garantizar <2 segundos?**
A: Pre-filter en BD, scoring vectorizado, caching inteligente. Ver [Flujo de Recomendación](./05-flujo-recomendacion.md).

**P: ¿Qué ocurre si un usuario intenta ver datos de otro?**
A: Backend verifica que user_id del JWT coincida con el recurso. Retorna 403 Forbidden. Ver [Permisos y Control de Acceso](./04-permisos-roles.md).

**P: ¿Cómo escalar a millones de películas?**
A: Índices en BD, caching, y búsqueda de películas no vistas optimizada. Ver [Modelo de Datos](./03-modelo-datos.md).

---

**Última actualización:** Febrero 19, 2026
