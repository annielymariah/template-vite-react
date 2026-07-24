# template-vite

Template mínimo de **React + TypeScript + Vite** com estrutura feature-based (estilo Rocketseat), React Router e client HTTP Axios desacoplado do React.

## Stack

- React 19
- TypeScript
- Vite 8
- React Router
- Axios
- React Compiler
- ESLint
- Context API (scaffold — sem lógica de produto ainda)

## Como usar

```bash
npm install
cp .env.example .env
npm run dev
```

## Scripts

| Comando | Descrição |
| --- | --- |
| `npm run dev` | Sobe o servidor de desenvolvimento |
| `npm run build` | Gera o build de produção |
| `npm run preview` | Pré-visualiza o build |
| `npm run lint` | Roda o ESLint |

## Alias

Imports usam `@/` apontando para `src/`:

```ts
import { get } from '@/services/api'
import { AppProviders } from '@/context'
```

## Estrutura

```text
src/
├── assets/
├── components/
├── context/
│   ├── auth/
│   ├── theme/
│   ├── notification/
│   ├── loading/
│   └── index.tsx          # AppProviders
├── features/
├── hooks/
├── pages/
├── routes/
├── services/
│   └── api/
│       ├── client.ts
│       ├── types.ts
│       ├── utils.ts
│       └── index.ts
├── styles/
│   ├── variables.css
│   └── global.css
├── types/
├── utils/
├── App.tsx
└── main.tsx
```

## Glossário de pastas

| Pasta | Representa |
| --- | --- |
| `public/` | Arquivos estáticos servidos na raiz (favicon, robots, etc.) |
| `src/assets/` | Imagens, ícones e mídia importados no código |
| `src/components/` | Blocos de UI **genéricos e reutilizáveis**, sem regra de negócio (Button, Input, Modal shell) |
| `src/context/` | Contextos React para estado global — um Provider por domínio (auth, theme, notification, loading) |
| `src/features/` | **Módulos por domínio** (Auth, Dashboard...) — agrupa lógica de negócio, hooks, types e UI específica daquele domínio |
| `src/hooks/` | Hooks personalizados compartilhados |
| `src/pages/` | Páginas ligadas às rotas da aplicação |
| `src/routes/` | Configuração do React Router (`createBrowserRouter`) |
| `src/services/` | Integrações externas; `api/` concentra o client HTTP |
| `src/services/api/` | Axios client, interceptors e helpers de requisição |
| `src/styles/` | Estilos globais e design tokens (`variables.css`) |
| `src/types/` | Entidades de domínio compartilhadas entre 2+ features |
| `src/utils/` | Funções auxiliares puras (formatação, helpers) |

### Features vs Components

**Feature não é “componente com lógica”.** Feature é um **módulo vertical por domínio** — um pacote que pode conter UI, hooks, types e integrações daquele pedaço do produto.

| | `components/` | `features/<domínio>/` |
| --- | --- | --- |
| **Papel** | UI reutilizável, genérica | Fatia de produto (Auth, Pedidos, Dashboard...) |
| **Lógica de negócio** | Não (ou mínima) | Sim — hooks, fluxos, chamadas de API do domínio |
| **Quem usa** | Várias features | Só aquele domínio |
| **Exemplo** | `Button`, `Input`, `Modal` | `features/auth/` com login, sessão, formulário |

Exemplo de uma feature completa:

```text
features/auth/
├── components/      # UI específica (LoginForm) — só Auth usa
├── hooks/           # useLogin, useSession
├── types.ts         # LoginRequest, LoginResponse
└── authService.ts   # chamadas /auth/* (opcional)
```

A lógica fica **no módulo**, não só dentro de um componente.

### Fronteira `components/` vs `features/*/components`

- **`src/components/`** — UI usada por **mais de uma** feature; sem regras de negócio acopladas.
- **`src/features/<feature>/components/`** — UI **específica daquele domínio** (ex.: `LoginForm` em Auth).

```tsx
// src/components/Button.tsx — genérico
<Button onClick={onClick}>Entrar</Button>

// src/features/auth/components/LoginForm.tsx — conhece Auth
// useLogin(), valida credenciais, redireciona após login...
```

### Onde ficam os types

| Local | O que guarda | Exemplo |
| --- | --- |
| `src/services/api/types.ts` | Contratos genéricos do client HTTP | `ApiResponse<T>`, `ApiError`, `PaginationParams` |
| `src/types/` | Entidades de domínio compartilhadas entre 2+ features | `User`, `Product` |
| `src/features/<feature>/types.ts` | Request/response específicos da feature | `LoginRequest`, `CreateUserPayload` |

## Contextos (scaffold)

Pastas prontas em `context/` com a convenção **Context + Provider + hook** por domínio. O `AppProviders` em `context/index.tsx` agrega providers sem pyramid of doom no `main.tsx`.

| Contexto | Quando implementar |
| --- | --- |
| `auth/` | Sessão, token, login/logout, rotas protegidas |
| `theme/` | Tema claro/escuro dinâmico |
| `notification/` | Toasts / feedback global |
| `loading/` | Loading global com contador de requests |

Contextos condicionais (Modal, Permission/RBAC, Tenant) **não** entram no scaffold — avaliar por projeto.

**Importante:** o client Axios **não** importa Context. Token via `setAuthTokenGetter()` (registrado pelo AuthProvider) ou fallback `localStorage` (`auth_token`). Toast/loading ficam na camada de UI.

## Services API

```ts
import { get, post } from '@/services/api'

const users = await get<User[]>('/users')
await post('/users', { name: 'Ana' })
```

Env (`.env.example`):

```env
VITE_API_URL=http://localhost:3333
VITE_DEBUG_MODE=false
```

Helpers disponíveis: `get`, `post`, `put`, `patch`, `del`, `upload`, `download`, `withTimeout`, `getPaginated`, `getCached`, `clearCache`.

## Próximos passos (fora deste template)

- Implementar Auth/Theme/Notification/Loading
- Features de exemplo e componentes UI
- Validação (Zod/Yup) quando houver forms
- Estratégia de refresh token / 401
- Testes (Vitest)
