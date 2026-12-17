// Rebuilds bludtag.bundle.js (the double-click version) from the js/ folder.
// Only needed after you edit a file in js/.   Needs Node.js:   npm i esbuild   then   node build-bundle.mjs
import { build } from 'esbuild';
await build({
  entryPoints: ['js/main.js'],
  bundle: true,
  format: 'iife',
  target: 'es2020',
  alias: {
    three: './vendor/three.module.min.js',
    'three/addons': './vendor/jsm',
    'three-mesh-bvh': './vendor/three-mesh-bvh.module.js',
  },
  outfile: 'bludtag.bundle.js',
  logLevel: 'info',
});
