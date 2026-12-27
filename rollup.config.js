import resolve from '@rollup/plugin-node-resolve';
import commonjs from '@rollup/plugin-commonjs';
import babel from '@rollup/plugin-babel';
import terser from '@rollup/plugin-terser';
import postcss from 'rollup-plugin-postcss';
import path from 'node:path';

const onwarn = (warning, warn) => {
  if (warning.code === 'CIRCULAR_DEPENDENCY' && /node_modules/.test(warning.message || '')) return;
  warn(warning);
};

const resolvePlugin = resolve({
  browser: true,
  preferBuiltins: false
});

const sassUse = {
  sass: {
    silenceDeprecations: ['legacy-js-api']
  }
};

const postcssExtract = postcss({
  extract: 'somarkdown.css',
  minimize: false,
  sourceMap: true,
  extensions: ['.css', '.scss'],
  use: sassUse,
});

const postcssIgnore = postcss({
  extract: false,
  inject: false,
  minimize: false,
  sourceMap: false,
  extensions: ['.css', '.scss'],
  use: sassUse,
});

const browserCompatPlugin = {
  name: 'browser-compat-replacements',
  resolveId(source, importer) {
    if (!importer) return null;
    const normalizedImporter = importer.replace(/\\/g, '/');
    if (normalizedImporter.endsWith('/src/core/somarkdown.js') && source === '../utils/dom.js') {
      return path.resolve('src/utils/dom.browser.js');
    }
    if (normalizedImporter.endsWith('/src/plugins/index.js') && source === './html-table/index.js') {
      return path.resolve('src/plugins/html-table/index.browser.js');
    }
    return null;
  }
};

export default [
  // ESM build (browser bundlers)
  {
    input: 'src/index.bundle.js',
    onwarn,
    output: {
      file: 'dist/somarkdown.js',
      format: 'es',
      sourcemap: true
    },
    plugins: [
      resolvePlugin,
      commonjs(),
      postcssExtract,
      babel({ babelHelpers: 'bundled' })
    ]
  },
  // ESM build (Node), uses linkedom in place of the browser DOM
  {
    input: 'src/index.js',
    external: ['linkedom'],
    onwarn,
    output: {
      file: 'dist/somarkdown.node.js',
      format: 'es',
      sourcemap: true
    },
    plugins: [
      resolve({ exportConditions: ['node'], preferBuiltins: true }),
      commonjs(),
      babel({ babelHelpers: 'bundled' })
    ]
  },
  // Development build (UMD)
  {
    input: 'src/index.bundle.js',
    onwarn,
    output: {
      file: 'dist/somarkdown.umd.js',
      format: 'umd',
      name: 'SoMarkDown',
      sourcemap: true,
      globals: {
        'markdown-it': 'markdownit',
        'katex': 'katex',
        'highlight.js': 'hljs',
        'smiles-drawer': 'SmilesDrawer'
      }
    },
    plugins: [
      resolvePlugin,
      browserCompatPlugin,
      commonjs(),
      postcssIgnore,
      babel({ babelHelpers: 'bundled' }),
    ]
  },
  // Production build (Minified UMD)
  {
    input: 'src/index.bundle.js',
    onwarn,
    output: {
      file: 'dist/somarkdown.umd.min.js',
      format: 'umd',
      name: 'SoMarkDown',
      sourcemap: true,
      globals: {
        'markdown-it': 'markdownit',
        'katex': 'katex',
        'highlight.js': 'hljs',
        'smiles-drawer': 'SmilesDrawer'
      }
    },
    plugins: [
      resolvePlugin,
      browserCompatPlugin,
      commonjs(),
      postcssIgnore,
      babel({ babelHelpers: 'bundled' }),
      terser()
    ]
  }
];
