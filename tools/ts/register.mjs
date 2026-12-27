// Run the pipeline CLI with plain Node 22 when npm/tsx cannot be installed:
//   node --import ./tools/ts/register.mjs --experimental-transform-types --no-warnings src/pipeline/cli.ts validate --stream promo
import {register} from 'node:module';
register(new URL('./hooks.mjs', import.meta.url));
