import js from '@eslint/js';
import globals from 'globals';

export default [
    js.configs.recommended,
    {
        files: ['angular-web-notification.js', 'test/**/*.js', 'test/**/*.mjs'],
        languageOptions: {
            ecmaVersion: 2022,
            sourceType: 'module',
            globals: {
                ...globals.browser,
                ...globals.node,
                ...globals.mocha,
                angular: 'readonly',
                assert: 'readonly',
                inject: 'readonly'
            }
        }
    }
];
