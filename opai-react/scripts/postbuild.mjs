// GitHub Pages and similar hosts show 404.html for unknown URLs; serving the app there makes /login work.
import { copyFileSync } from 'node:fs';
copyFileSync('dist/index.html', 'dist/404.html');
console.log('postbuild: dist/404.html written');
