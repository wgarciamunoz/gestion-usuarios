# Architectural Governance & Compliance Rules (Banco Contactar)

Este documento define las directrices y estándares de diseño de software obligatorios para todo el desarrollo en este workspace, inspirados en el marco metodológico de **awesome-architecture**. Todo agente de IA (incluido Antigravity) y desarrollador debe seguir estas reglas sin excepción.

---

## 1. Zero Trust Security & Secret Shielding

*   **Regla Obligatoria:** Queda terminantemente prohibido retornar credenciales en texto plano, tokens de larga duración o secretos de clientes (`ClientSecret`, `PrivateKey`, etc.) en respuestas HTTP destinadas a clientes públicos (Single Page Applications, aplicaciones móviles o APIs no autenticadas).
*   **Implementación:** 
    *   Todo endpoint de consulta (GET) para entidades de configuración (como proveedores de identidad GAM) debe proyectar un DTO que enmascare el secreto devolviendo `"••••••••••••••••••••••••"` si está configurado en base de datos, o `null` si no lo está.
    *   Todo endpoint de actualización (PUT/PATCH) debe verificar si el secreto enviado coincide con la máscara `"••••••••••••••••••••••••"`. De ser así, se debe omitir la actualización de dicho campo para no sobreescribir el valor real en la persistencia.

---

## 2. Multi-tenancy & Repository Isolation (GeneXus GAM Style)

*   **Regla Obligatoria:** Ningún caso de uso, servicio de infraestructura o endpoint de API debe exponer o manipular datos de un repositorio (tenant) diferente al contexto de la petición activa.
*   **Implementación:**
    *   El aislamiento a nivel de base de datos se debe garantizar de forma transparente en Entity Framework Core mediante **Global Query Filters** (`HasQueryFilter`) en el `DbContext`, utilizando un servicio inyectado de contexto (`ICurrentRepositoryProvider`).
    *   Queda desaconsejado el filtrado manual ad-hoc en las consultas de Mediator para evitar errores humanos en el desarrollo de nuevos features.

---

## 3. C4 Model for Architecture Documentation

*   **Regla Obligatoria:** Toda documentación técnica que describa la estructura física, lógica o de red de la plataforma debe adherirse al estándar **C4 Model** (Context, Containers, Components, Code).
*   **Implementación:**
    *   El archivo principal de arquitectura ([Arquitectura-Clean-Architecture-BancoContactar.md](file:///d:/Development/Personal/Codex/gestion-usuarios/docs/Arquitectura-Clean-Architecture-BancoContactar.md)) debe mantenerse actualizado estructurando la vista del sistema en estos niveles, utilizando diagramas Mermaid premium para su visualización interactiva.

---

## 4. Persistent Memory Integration (agentmemory)

*   **Regla Obligatoria:** Toda decisión de diseño arquitectónico no trivial, cambios en el esquema de base de datos, namespaces clave de Clean Architecture o convenciones del equipo deben ser persistidas en el motor de memoria semántica local.
*   **Implementación:**
    *   El agente debe enviar un `POST` al endpoint `/agentmemory/observe` de la API de `agentmemory` local (`http://localhost:3111`) detallando la decisión tomada bajo el proyecto `gestion-usuarios`, para garantizar la persistencia de contexto entre sesiones de chat.
