# 📡 Referencia de Diagramas para Agentes - AppPelis

**Documento transversal para todos los agentes y desarrolladores.**

Este archivo centraliza la referencia de toda la documentación arquitectónica de AppPelis, facilitando el acceso a diagramas y especificaciones técnicas desde cualquier contexto.

---

## 🎯 Ubicación Central de Diagramas

Todos los diagramas están en **`docs/`** en formato Markdown con sintaxis Mermaid.

### Mapeo Rápido por Tema

| Tema | Archivo | Diagrama Clave |
|------|---------|-----------------|
| **Arquitectura General** | `docs/01-arquitectura-general.md` | Capas (Frontend→Backend→DB→TMDB) |
| **Autenticación** | `docs/02-flujo-autenticacion.md` | JWT, Register, Login, Refresh |
| **Base de Datos** | `docs/03-modelo-datos.md` | ER con 8 tablas, índices, queries |
| **Seguridad & Permisos** | `docs/04-permisos-roles.md` | OWASP, matriz permisos, CRUD |
| **Recomendaciones** | `docs/05-flujo-recomendacion.md` | Scoring grupal, algoritmo, explicaciones |
| **Resumen Visual** | `docs/00-resumen-visual.md` | Vista 50K pies, journey, stack |
| **Referencia Rápida** | `docs/QUICK-REFERENCE.md` | Endpoints, SQL, JWT, tips |

---

## 🔍 Búsqueda por Caso de Uso

### "Necesito entender cómo funciona la autenticación"
→ **`docs/02-flujo-autenticacion.md`**
- Incluye: Registro, Login, JWT claims, Refresh Token
- Diagramas: 5 secuencias (register, login, refresh, logout, rutas protegidas)

### "¿Cómo se calcula la recomendación conjunta?"
→ **`docs/05-flujo-recomendacion.md`**
- Incluye: Fórmula matemática, scoring individual/grupal, explicaciones
- Diagramas: Flujo completo, cálculo paso a paso, modos, optimización
- **Fórmula clave**: `Group_Score = (Score_A + Score_B) - λ × |Score_A - Score_B|`

### "¿Qué endpoints debe tener la API?"
→ **`docs/QUICK-REFERENCE.md`** (sección "API Endpoints Rápida")
- Incluye: Todos los endpoints con métodos HTTP, body, response
- También ver: `docs/04-permisos-roles.md` (autorización)

### "¿Cuál es el schema de PostgreSQL?"
→ **`docs/03-modelo-datos.md`**
- Incluye: Diagrama ER, 8 tablas, constraints, índices, queries críticas
- Flujos: Cómo se actualiza perfil de usuario cuando hace rating

### "¿Cuáles son los requisitos de seguridad?"
→ **`docs/04-permisos-roles.md`**
- Incluye: Matriz de permisos, validación OWASP, rate limiting, política de passwords
- También: `docs/QUICK-REFERENCE.md` (checklist seguridad)

### "Necesito visión general de todo el sistema"
→ **`docs/00-resumen-visual.md`**
- Incluye: Vista panorámica, stack, flujo usuario, KPIs, checklist implementación

### "¿Cómo funciona el stack tecnológico?"
→ **`docs/01-arquitectura-general.md`**
- Incluye: React, Express/Django, PostgreSQL, TMDB, componentes por capa

---

## 📚 Lectura Recomendada por Rol

### 👨‍💼 **Product Manager / Líder de Proyecto**
1. `docs/00-resumen-visual.md` - Entender el flujo usuario
2. `docs/05-flujo-recomendacion.md` - Cómo funciona el algoritmo
3. `docs/01-arquitectura-general.md` - Stack y componentes

### 👨‍💻 **Desarrollador Frontend**
1. `docs/01-arquitectura-general.md` - Capas y componentes
2. `docs/02-flujo-autenticacion.md` - Flujos de auth
3. `docs/QUICK-REFERENCE.md` - API endpoints
4. `docs/05-flujo-recomendacion.md` - Estructura de respuestas

### 🛠️ **Desarrollador Backend**
1. `docs/01-arquitectura-general.md` - Stack general
2. `docs/03-modelo-datos.md` - Schema y optimizaciones
3. `docs/02-flujo-autenticacion.md` - Implementación JWT
4. `docs/04-permisos-roles.md` - Validación y autorización
5. `docs/05-flujo-recomendacion.md` - Lógica del motor
6. `docs/QUICK-REFERENCE.md` - Testing y debugging

### 🔐 **Security Engineer**
1. `docs/04-permisos-roles.md` - Permisos y autorización
2. `docs/02-flujo-autenticacion.md` - Auth security
3. `docs/QUICK-REFERENCE.md` - Checklist de seguridad
4. `docs/03-modelo-datos.md` - Constraints y validaciones

### 🗄️ **DBA / Data Engineer**
1. `docs/03-modelo-datos.md` - Schema completo
2. `docs/05-flujo-recomendacion.md` - Consultas de scoring
3. `docs/QUICK-REFERENCE.md` - Índices críticos

### 🎨 **UI/UX Designer**
1. `docs/00-resumen-visual.md` - Journey de usuario
2. `docs/02-flujo-autenticacion.md` - Flujos de auth
3. `docs/05-flujo-recomendacion.md` - Estructura de explicaciones

---

## 🔗 Relaciones Entre Documentos

```
00-RESUMEN-VISUAL (Entrada)
    ├─→ 01-ARQUITECTURA (Capas)
    │    ├─→ 02-AUTENTICACIÓN (Auth layer)
    │    ├─→ 03-MODELO-DATOS (Data layer)
    │    └─→ 05-RECOMENDACIÓN (Business logic)
    │
    ├─→ 04-PERMISOS (Security cross-cutting)
    │    ├─→ 02-AUTENTICACIÓN (JWT validation)
    │    └─→ 03-MODELO-DATOS (Constraints)
    │
    └─→ QUICK-REFERENCE (Implementación)
         ├─→ Endpoints (02, 04, 05)
         ├─→ JWT (02)
         ├─→ SQL queries (03)
         ├─→ Scoring (05)
         └─→ Security checklist (04)
```

---

## 🎯 Decisiones Técnicas Documentadas

### 1. **Autenticación: JWT vs Sessions**
- **Decisión**: JWT con access token corto (1h) + refresh token (7d)
- **Ubicación**: `docs/02-flujo-autenticacion.md`, `docs/QUICK-REFERENCE.md`
- **Justificación**: Stateless, escalable para APIs

### 2. **Algoritmo de Recomendación**
- **Fórmula**: `Group_Score = (Score_A + Score_B) - λ × |Score_A - Score_B|`
- **Ubicación**: `docs/05-flujo-recomendacion.md`
- **Parámetros**: Pesos (Wgenre=0.3, Wactor=0.25, Wd=0.2, Wr=0.25), λ=0.5
- **Justificación**: Balance entre satisfacción conjunta y consenso

### 3. **Modelo de Datos: Tablas de Agregación**
- **Decisión**: `user_genre_stats`, `user_actor_stats`, `user_director_stats`
- **Ubicación**: `docs/03-modelo-datos.md`
- **Justificación**: Precálculo de perfiles para scoring rápido

### 4. **Caching de Recomendaciones**
- **Decisión**: 1 minuto TTL, invalidar en nuevo rating
- **Ubicación**: `docs/05-flujo-recomendacion.md`
- **Justificación**: Target <2 segundos

### 5. **Stack Tecnológico**
- **Frontend**: React (SPA)
- **Backend**: Node.js + Express o Django (por decidir)
- **Database**: PostgreSQL (ACID, normalizacion)
- **Cache**: Redis o memoria (por decidir)
- **Ubicación**: `docs/01-arquitectura-general.md`, `docs/00-resumen-visual.md`

---

## 🚀 Cómo Usar Esta Referencia

### Para Agentes/Claude Code
1. **Buscar by tema**: Usar tabla "Búsqueda por Caso de Uso"
2. **Entender flujo completo**: Leer "Resumen Visual" primero
3. **Implementar feature**: Seguir "Lectura Recomendada por Rol"
4. **Debugging**: Consultar `QUICK-REFERENCE.md`

### Para Nuevos Desarrolladores
1. Empezar con `docs/00-resumen-visual.md` (15 min)
2. Ir a documento según rol/función (30-60 min)
3. Tener `docs/QUICK-REFERENCE.md` abierto al codificar

### Para Code Review
- Usar `docs/04-permisos-roles.md` - OWASP checklist
- Usar `docs/03-modelo-datos.md` - Validaciones en BD
- Usar `docs/05-flujo-recomendacion.md` - Lógica correcta

---

## 📊 Matriz de Cobertura

| Aspecto | Documentado | Ubicación |
|---------|-------------|-----------|
| **Arquitectura de Capas** | ✅ Completo | 01 |
| **Autenticación JWT** | ✅ Completo | 02, QUICK-REF |
| **Base de Datos** | ✅ Completo | 03, QUICK-REF |
| **Permisos & OWASP** | ✅ Completo | 04, QUICK-REF |
| **Algoritmo Recomendación** | ✅ Completo | 05, QUICK-REF |
| **API Endpoints** | ✅ Completo | QUICK-REF |
| **Deploy & DevOps** | ⏳ Futuro | (en DEPLOYMENT.md) |
| **Testing** | ⏳ Futuro | (en spec de testing) |

---

## 🔄 Mantener Esta Referencia Actualizada

**Cada vez que se actualice documentación:**
1. Revisar esta tabla
2. Actualizar números de versión en docs/
3. Actualizar links si cambian nombres
4. Validar que "Búsqueda por Caso de Uso" siga siendo precisa

**Versión actual**: 1.0 (Febrero 19, 2026)

---

## 💡 Tips para Agentes

### Al Explorar el Código
- Primero leer `docs/03-modelo-datos.md` para entender las tablas
- Luego `docs/01-arquitectura-general.md` para ubicar archivos
- Usar `QUICK-REFERENCE.md` para queries y endpoints

### Al Implementar Features
- Validar contra `docs/04-permisos-roles.md` (seguridad)
- Revisar `docs/05-flujo-recomendacion.md` si toca scoring
- Usar estructura JSON en `QUICK-REFERENCE.md` como spec

### Al Hacer Code Review
- Checklist: `docs/QUICK-REFERENCE.md` (sección Security)
- Validar queries: `docs/03-modelo-datos.md`
- Verificar permisos: `docs/04-permisos-roles.md`

### Al Debugging
- Performance: `docs/05-flujo-recomendacion.md` (sección Optimización)
- Auth: `docs/02-flujo-autenticacion.md`
- Data: `docs/03-modelo-datos.md`
- API: `docs/QUICK-REFERENCE.md`

---

## 📍 Documentación Relacionada en Repo

- **CLAUDE.md** - Instrucciones para Claude Code
- **BRAINSTORMING.md** - Concepto original
- **.specify/memory/constitution.md** - Principios del proyecto (v1.1.0)
- **.specify/memory/security-guidelines.md** - Guía de seguridad detallada
- **DEPLOYMENT.md** - Deployment y DevOps
- **README.md** - Sobre el proyecto

---

## 🎓 Ejemplos de Búsqueda

**Pregunta**: "¿Cómo valido que un user_id sea válido?"
→ Respuesta: `docs/04-permisos-roles.md` (Flujo de Autorización en Rating)

**Pregunta**: "¿Cuál es el timeout para recomendaciones?"
→ Respuesta: `docs/05-flujo-recomendacion.md` (Optimización, target: <2 segundos)

**Pregunta**: "¿Qué índices son críticos?"
→ Respuesta: `docs/03-modelo-datos.md` (Índices Críticos para Rendimiento)

**Pregunta**: "¿Cómo se estructura una explicación?"
→ Respuesta: `docs/05-flujo-recomendacion.md` (Estructura de Explicación)

**Pregunta**: "¿Rate limiting?"
→ Respuesta: `docs/04-permisos-roles.md` (Seguridad en Tránsito)

---

**Este documento es la brújula de la documentación técnica de AppPelis.**

Última actualización: Febrero 19, 2026
Versión: 1.0
