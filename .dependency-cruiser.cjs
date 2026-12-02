/** @type {import('dependency-cruiser').IConfiguration} */
module.exports = {
  forbidden: [
    {
      name: 'core-no-framework-or-dom',
      comment:
        'src/core/ e src/contracts/ devem permanecer TypeScript puro, sem importar UI/infra nem react, next, react-chessboard ou lucide-react (contracts incluído para fechar o vazamento transitivo core -> contracts -> framework).',
      severity: 'error',
      from: {
        path: '^src/(core|contracts)/',
      },
      to: {
        path: [
          '^src/(features|shared|adapters|app)/',
          '(?:^|/)node_modules/(react|react-dom|next|react-chessboard|lucide-react)(?:/|$)',
          // Infra de persistência/auth/cache: instalada (caminho em node_modules) ...
          '(?:^|/)node_modules/(drizzle-orm|drizzle-kit|postgres|pg|better-auth|@better-auth/[^/]+|@types/(?:pg|better-auth)|@tanstack/react-query)(?:/|$)',
          // ... ou ainda não instalada (couldNotResolve: o "path" é o nome do módulo como importado).
          '^(drizzle-orm|drizzle-kit|postgres|pg|better-auth|@better-auth/[^/]+|@types/(?:pg|better-auth)|@tanstack/react-query)(?:/|$)',
        ],
      },
    },
    {
      name: 'no-cross-feature',
      comment: 'Fatias verticais em src/features/* não podem importar outras fatias.',
      severity: 'error',
      from: {
        path: '^src/features/([^/]+)/',
      },
      to: {
        path: '^src/features/([^/]+)/',
        pathNot: '^src/features/$1/',
      },
    },
    {
      name: 'features-no-direct-adapters',
      comment:
        'src/features/ deve consumir portas de src/core ou src/contracts, nunca adapters diretamente.',
      severity: 'error',
      from: {
        path: '^src/features/',
      },
      to: {
        path: '^src/adapters/',
      },
    },
    {
      name: 'adapters-no-features',
      comment: 'src/adapters/ implementa portas de src/contracts; nunca depende de fatias de UI.',
      severity: 'error',
      from: {
        path: '^src/adapters/',
      },
      to: {
        path: '^src/features/',
      },
    },
    {
      name: 'adapters-no-app',
      comment:
        'src/adapters/ implementa portas e é injetado pelo Composition Root (src/app); nunca importa src/app (inversão de dependência, evita ciclos adapter -> container -> adapter).',
      severity: 'error',
      from: {
        path: '^src/adapters/',
      },
      to: {
        path: '^src/app/',
      },
    },
    {
      name: 'shared-no-features-or-adapters',
      comment: 'src/shared/ não pode depender de features, adapters ou app.',
      severity: 'error',
      from: {
        path: '^src/shared/',
      },
      to: {
        path: '^src/(features|adapters|app)/',
      },
    },
    {
      name: 'no-circular',
      comment: 'Dependências circulares em src/ são proibidas.',
      severity: 'error',
      from: {
        path: '^src/',
      },
      to: {
        circular: true,
      },
    },
  ],
  options: {
    doNotFollow: {
      path: 'node_modules',
    },
    tsPreCompilationDeps: true,
    tsConfig: {
      fileName: 'tsconfig.json',
    },
    enhancedResolveOptions: {
      exportsFields: ['exports'],
      conditionNames: ['import', 'require', 'node', 'default', 'types'],
      mainFields: ['module', 'main', 'types', 'typings'],
    },
  },
};
