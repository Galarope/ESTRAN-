import { defineConfig, type Plugin } from 'vitest/config';

/** Tout le jeu dans un seul index.html : il s'ouvre aussi d'un double-clic. */
const single = (): Plugin => ({
  name: 'un-seul-fichier',
  apply: 'build',
  enforce: 'post',
  generateBundle(_, bundle) {
    const html = bundle['index.html'];
    if (html?.type !== 'asset') return;
    let page = String(html.source);
    for (const [name, f] of Object.entries(bundle)) if (f.type === 'chunk') {
      const code = f.code.replace(/<\/script/g, '<\\/script');
      page = page.replace(/<script type="module"[^>]*src="[^"]*"[^>]*><\/script>/, '').replace('</body>', () => `<script type="module">${code}</script>\n</body>`);
      delete bundle[name];
    }
    html.source = page;
  },
});

export default defineConfig({
  base: './',
  plugins: [single()],
  build: { target: 'es2022' },
  test: { include: ['tests/**/*.test.ts'], environment: 'node', testTimeout: 60_000 },
});
