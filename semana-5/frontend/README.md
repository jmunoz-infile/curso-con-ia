# Mini-Jira Frontend

Sistema de gestión de proyectos tipo Jira, minimalista y educativo.

## Requisitos

- Node.js 18.x LTS o superior
- npm 9.x o superior

## Instalación

```bash
npm install
```

## Desarrollo

```bash
npm run dev
```

El servidor de desarrollo estará disponible en `http://localhost:5173`

## Construcción

```bash
npm run build
```

## Testing

### Tests Unitarios e Integración
```bash
npm test
```

### Cobertura
```bash
npm test -- --coverage
```

## Linting y Formato

### Verificar código
```bash
npm run lint
```

### Arreglar automáticamente
```bash
npm run lint:fix
```

### Formatear código
```bash
npm run format
```

## Stack Tecnológico

- **React** 18.2.x - Framework UI
- **TypeScript** 5.3.x - Type safety
- **Vite** 5.x - Build tool
- **Redux Toolkit** 1.9.x - Estado global
- **RTK Query** 1.9.x - Caching de datos
- **Material-UI** 5.x - Componentes UI
- **React Router** 6.x - Routing
- **React Hook Form** 7.x - Gestión de formularios
- **Zod** 3.x - Validación
- **Socket.io** 4.x - WebSocket tiempo real
- **Jest** 29.x - Testing

## Estructura de Carpetas

```
src/
├── api/              # Configuración de API client
├── components/       # Componentes React
│   ├── common/       # Componentes reutilizables
│   ├── features/     # Componentes de features
│   └── layouts/      # Layouts
├── pages/            # Páginas/rutas principales
├── store/            # Redux store
│   ├── slices/       # Redux slices
│   └── api/          # RTK Query endpoints
├── hooks/            # Custom hooks
├── types/            # TypeScript types
├── utils/            # Utilidades
├── styles/           # Estilos globales y tema
└── context/          # React Context
```

## Variables de Entorno

Ver `.env.example` para la lista completa. Copia a `.env.local`:

```bash
cp .env.example .env.local
```

**Importante**: Asegúrate que `.env.local` no está en git.

## API

Se espera que el backend esté disponible en `http://localhost:3000/api/v1`

Documentación de API contract: Ver `frontend-specs.md`

## Features Principales

- ✅ Autenticación con JWT
- ✅ Tablero Kanban (drag & drop)
- ✅ Gestión de tareas y subtareas
- ✅ Comentarios en tiempo real
- ✅ Sprints y planificación
- ✅ Control de roles (Admin, PM, Dev, Viewer)
- ✅ Equipos y asignaciones
- ✅ Historial de cambios (audit log)
- ✅ Notificaciones
- ✅ Responsive design

## Recursos

- [Frontend Specs](./frontend-specs.md)
- [React Docs](https://react.dev)
- [MUI Docs](https://mui.com)
- [Redux Docs](https://redux.js.org)
