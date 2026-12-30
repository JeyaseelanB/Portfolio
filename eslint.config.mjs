/* Author: Jeyaseelan B */
import { dirname } from 'node:path';
import { fileURLToPath } from 'node:url';
import { FlatCompat } from '@eslint/eslintrc';

/**
 * ESLint 9 flat config.
 *
 * `eslint-config-next` is still shipped in eslintrc shape, so it is brought
 * across with FlatCompat rather than imported directly — this is the form the
 * Next docs give for v9, not a workaround.
 */
const compat = new FlatCompat({ baseDirectory: dirname(fileURLToPath(import.meta.url)) });

const config = [
  {
    ignores: [
      '.next/**',
      '.next-dev/**',
      'out/**',
      'build/**',
      'node_modules/**',
      'next-env.d.ts',
    ],
  },
  ...compat.extends('next/core-web-vitals', 'next/typescript'),
  {
    /* next.config.js is CommonJS — Next loads it with `require`, so it has to
       `require` its own imports. The no-require rule is a TypeScript rule and
       `next/typescript` applies it to every file; it is correct everywhere
       except here.

       scripts/ is the same case for the same reason: the audit harness is
       plain CommonJS Node run directly with `node`, never bundled and never
       shipped. The rest of the ruleset still applies to it — only the module
       syntax it cannot use is lifted. */
    files: ['*.js', '*.cjs', 'scripts/**/*.js'],
    rules: {
      '@typescript-eslint/no-require-imports': 'off',
    },
  },
  {
    rules: {
      /* The reveal system hands plain markup an index-based key in a few
         places where the list is a static literal that cannot reorder. */
      'react/no-array-index-key': 'off',
    },
  },
];

export default config;
