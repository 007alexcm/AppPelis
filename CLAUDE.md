# CLAUDE.md

This file provides guidance to Claude Code (claude.ai/code) when working with code in this repository.

## Project Overview

**AppPelis** is a movie recommendation web application designed to generate joint recommendations for two users, maximizing mutual satisfaction while minimizing disagreement. The core value proposition is optimizing movie selection for couples or pairs, not social features.

**Current Status**: Initial planning phase. Architecture and tech stack defined in constitution, implementation not yet started.

## Development Workflow

This project uses **speckit** for structured feature development. Follow this sequence:

1. `/specify` - Create feature specification from requirements
2. `/clarify` - Ask targeted questions to resolve ambiguities
3. `/plan` - Generate technical implementation plan
4. `/tasks` - Create actionable task list with dependencies
5. `/implement` - Execute implementation
6. `/analyze` - Validate consistency across artifacts

Each feature MUST have spec.md, plan.md, and tasks.md before implementation begins.

## Planned Architecture

### Tech Stack (MVP)
- **Frontend**: React (component-based UI)
- **Backend**: Node.js + Express OR Django (to be decided in first feature plan)
- **Database**: PostgreSQL (normalized schema)
- **External API**: TMDB with local caching layer
- **Auth**: JWT or session-based (to be decided)

### Recommendation Algorithm
Joint recommendations use weighted scoring:
- Individual score = (genre_affinity × Wg) + (actor_affinity × Wa) + (director_affinity × Wd) + (external_rating × Wr)
- Group score = (score_A + score_B) - λ × |score_A - score_B|
- λ penalizes disagreement between users

### Database Design
Core tables: users, movies, genres, actors, directors, movie_genres, movie_actors, movie_directors, user_movie (ratings), user_genre_stats, user_actor_stats, user_director_stats

Aggregated stats tables update when users add/modify ratings.

## Constitution Principles

All implementations MUST comply with `.specify/memory/constitution.md` (v1.1.0):

1. **MVP-First**: Social features (comments, followers, gamification) are OUT OF SCOPE
2. **Explainability is Mandatory**: Every recommendation needs human-readable explanation
3. **Performance**: Real-time generation (<2s for Top 10), indexed queries, cached TMDB calls, early exclusion of watched movies
4. **Security by Default**: 9 principles (IV.A-IV.I) - authentication & authorization, input validation, PII handling, secret management, API security, secure communication, data protection at rest, error handling, separation of responsibilities. See `.specify/memory/security-guidelines.md` for implementation guidance.
5. **Clean Architecture**: Clear separation between React frontend, backend business logic, PostgreSQL persistence, and TMDB service layer
6. **Data-Driven**: Configurable weights for recommendation modes (balanced, rating-focused, preference-focused)

## MVP Scope

**Included**:
- User registration/login with secure auth
- Movie rating system (1-5 stars)
- Automatic preference profiling (genres, actors, directors)
- Joint recommendation for 2 users with Top 10 results
- Optional filters (genre, year, duration)
- Recommendation explanation for each result

**Explicitly Excluded**:
- Social features (comments, followers, events)
- Gamification
- Recommendations for >2 users
- Advanced AI/ML models (use weighted similarity algorithm)

## Key Files

- `BRAINSTORMING.md` - Initial product concept and requirements
- `.specify/memory/constitution.md` - Project principles and governance (v1.1.0)
- `.specify/memory/security-guidelines.md` - Security implementation guide for Constitution Section IV (9 principles)
- `.specify/templates/*.md` - Templates for spec, plan, tasks, checklist
- `.specify/templates/security-checklist-template.md` - Security code review checklist
- `.mcp.json` - MCP server configuration (serena)

## Notes

- Testing is optional for MVP unless explicitly requested in feature specs
- Any deviation from constitution principles MUST be justified in plan.md Complexity Tracking section
- Plan documents MUST include "Constitution Check" section validating compliance with all principles, including detailed security gates table for Section IV
- Security requirements (SR-###) MUST be documented in spec.md for all features
- Security validation phase (TSEC tasks) MUST be included in tasks.md
- Backend framework choice (Express vs Django) will be decided during first implementation planning
