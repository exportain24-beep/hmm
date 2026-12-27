export async function resolve(spec, ctx, next) {
  try { return await next(spec, ctx); } catch (e) {
    if (spec.startsWith('.') && !/\.\w+$/.test(spec)) { for (const ext of ['.ts', '.tsx', '/index.ts']) { try { return await next(spec + ext, ctx); } catch {} } }
    throw e;
  }
}
