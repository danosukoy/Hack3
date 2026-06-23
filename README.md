# TropelCare Control Room

Consola operativa para gestionar Tropeles en la colonia Tuckersoft.

## Integrantes y Códigos

> Completar con nombre y código de cada integrante

## Instalación

```bash
npm install
```

## Variables de Entorno

Crear `.env.local` con:

```env
VITE_API_BASE_URL=https://hackaton-20261-front-587720740455.us-east1.run.app/api/v1
```

## Comandos

```bash
npm run dev        # Desarrollo
npm run build      # Build de producción
npm run typecheck  # Verificar tipos TypeScript
npm run preview    # Preview del build
```

## Deploy

> Link del deploy

## Decisiones Técnicas

- **React Router**: `useSearchParams` como única fuente de verdad para filtros y paginación — permite compartir URL y restaurar estado al recargar.
- **Race conditions**: Cada fetch de Tropeles crea un `AbortController`; cuando cambian los filtros, el request anterior se cancela.
- **Infinite scroll**: `IntersectionObserver` con sentinel div. Flag `inFlightRef` garantiza una sola request en vuelo. Deduplicación por `Set<id>`.
- **Autenticación**: Token JWT en `localStorage`; restauración vía `GET /auth/me` en mount del `AuthProvider`.
- **Scrollytelling**: Panel izquierdo sticky + secciones de scroll en la derecha. `IntersectionObserver` detecta la etapa activa. CSS Scroll-driven Animations con `@supports` + fallback. View Transition API en navegación de vuelta. Teclado: ↑↓ PageUp/Down/Home/End.
- **Accesibilidad**: `prefers-reduced-motion` detectado con `matchMedia` y aplicado a todas las transiciones. ARIA labels en todos los elementos interactivos. Navegación por teclado completa.
