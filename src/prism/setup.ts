import './global.ts';
import Prism from 'prismjs';

// (A bundler may have wrapped Prism up so that it could not do this itself.)
Object.assign(globalThis, { Prism });
