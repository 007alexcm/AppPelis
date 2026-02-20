# Flujos de Autenticación - AppPelis

## 1. Flujo de Registro (Sign Up)

```mermaid
sequenceDiagram
    participant User as Usuario
    participant React as Frontend React
    participant API as Backend API
    participant DB as PostgreSQL
    participant Email as Email Service

    User->>React: Ingresa email, password, nombre
    React->>React: Validación local (email format, password strength)
    React->>API: POST /auth/register {email, password, name}
    
    API->>API: Hash password con bcrypt
    API->>API: Validar email no existente
    API->>DB: INSERT INTO users (email, password_hash, name)
    
    alt Usuario registrado exitosamente
        DB-->>API: User created (id, email)
        API->>Email: Enviar email de bienvenida
        API-->>React: {success: true, message: "Usuario registrado"}
        React->>React: Limpiar form, mostrar éxito
        React->>React: Redirigir a login
        User->>React: Click login
    else Email ya existe
        DB-->>API: Duplicate key error
        API-->>React: {error: "Email ya registrado"}
        React->>React: Mostrar error
    else Validación fallida
        API-->>React: {error: "Contraseña muy débil"}
        React->>React: Mostrar validación error
    end
```

## 2. Flujo de Login

```mermaid
sequenceDiagram
    participant User as Usuario
    participant React as Frontend React
    participant API as Backend API
    participant DB as PostgreSQL

    User->>React: Ingresa email y password
    React->>React: Validación local (no vacío)
    React->>API: POST /auth/login {email, password}
    
    API->>DB: SELECT * FROM users WHERE email = ?
    
    alt Usuario existe
        DB-->>API: User found
        API->>API: Comparar password con bcrypt
        
        alt Password correcto
            API->>API: Generar JWT token (expires: 24h)
            API->>API: Generar Refresh token (expires: 7d)
            API-->>React: {access_token, refresh_token, user}
            React->>React: Guardar tokens en secure storage
            React->>React: Almacenar user data en context
            React->>React: Redirigir a /home
            User->>React: Dashboard cargado
        else Password incorrecto
            API-->>React: {error: "Credenciales inválidas"}
            React->>React: Mostrar error
        end
    else Usuario no existe
        API-->>React: {error: "Credenciales inválidas"}
        React->>React: Mostrar error
    end
```

## 3. Flujo de Refresh Token

```mermaid
sequenceDiagram
    participant React as Frontend React
    participant API as Backend API
    participant DB as PostgreSQL

    React->>React: Access token próximo a expirar
    React->>API: POST /auth/refresh {refresh_token}
    
    API->>API: Validar refresh token (firma, expiración)
    
    alt Token válido
        API->>DB: SELECT * FROM users WHERE id = ?
        DB-->>API: User found
        API->>API: Generar nuevo access token
        API-->>React: {access_token}
        React->>React: Actualizar tokens
    else Token inválido o expirado
        API-->>React: {error: "Sesión expirada"}
        React->>React: Limpiar tokens
        React->>React: Redirigir a login
    end
```

## 4. Flujo de Logout

```mermaid
sequenceDiagram
    participant User as Usuario
    participant React as Frontend React
    participant API as Backend API
    participant Storage as Local Storage

    User->>React: Click Logout
    React->>API: POST /auth/logout {token}
    API->>API: Invalidar token (si se usa blacklist)
    API-->>React: {success: true}
    React->>Storage: Limpiar tokens
    React->>React: Limpiar user context
    React->>React: Redirigir a login
```

## 5. Protección de Rutas

```mermaid
graph TB
    Request["Request Incoming"]
    HasToken{"¿Token en header?"}
    ValidToken{"¿Token válido?"}
    ExpiredToken{"¿Token expirado?"}
    Authenticated["✓ Autenticado"]
    RefreshFlow["Intenta refresh_token"]
    RefreshValid{"¿Refresh válido?"}
    Error401["❌ 401 Unauthorized"]
    Error403["❌ 403 Forbidden"]
    
    Request --> HasToken
    HasToken -->|No| Error401
    HasToken -->|Sí| ValidToken
    ValidToken -->|No| Error401
    ValidToken -->|Sí| ExpiredToken
    ExpiredToken -->|No| Authenticated
    ExpiredToken -->|Sí| RefreshFlow
    RefreshFlow --> RefreshValid
    RefreshValid -->|Sí| Authenticated
    RefreshValid -->|No| Error401
    
    style Authenticated fill:#90EE90,stroke:#333,color:#000
    style Error401 fill:#FF6B6B,stroke:#333,color:#fff
    style Error403 fill:#FF6B6B,stroke:#333,color:#fff
```

## Detalles de Seguridad

### JWT Token Claims
```json
{
  "sub": "user_id",
  "email": "user@example.com",
  "iat": 1234567890,
  "exp": 1234571490,
  "role": "user"
}
```

### Almacenamiento de Tokens
- **Access Token**: Memoria (seguro, se pierde al refresh de página)
- **Refresh Token**: HttpOnly Cookie o Secure Storage (persiste)

### Best Practices Implementadas
1. ✓ Passwords hasheadas con bcrypt (costo 10+)
2. ✓ Tokens con expiración corta (access: 1h, refresh: 7d)
3. ✓ HTTPS obligatorio en producción
4. ✓ CORS configurado strictamente
5. ✓ Rate limiting en endpoints de auth
6. ✓ CSRF protection si usamos cookies
