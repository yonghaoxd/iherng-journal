/**
 * Patch vinext's client router for this static-export site (vinext 1.0.0-beta.9).
 *
 * With `output: 'export'` each page's RSC payload is a static file (/four-steps.txt).
 * vinext strips the ".rsc" suffix from an RSC response URL to find the page it belongs
 * to, but not ".txt", so going back to a page the visit started on (through the
 * prefetch cache) looks like a redirect to "/four-steps.txt": the address bar changes
 * and, for some pages, the browser loads that raw RSC text. Teaching stripRscSuffix
 * about ".txt" in the browser fixes it. Runs before every build and is idempotent;
 * if vinext changes, it warns and leaves the file alone.
 */
import { readFileSync, writeFileSync } from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

const ROOT = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..');
const file = path.join(ROOT, 'node_modules', 'vinext', 'dist', 'server', 'app-rsc-cache-busting.js');
const MARK = '/* iherng: static-export .txt */';
const ORIGINAL = `function stripRscSuffix(pathname) {
	return pathname.endsWith(".rsc") ? pathname.slice(0, -4) : pathname;
}`;
const PATCHED = `function stripRscSuffix(pathname) {
	${MARK}
	if (pathname.endsWith(".rsc")) return pathname.slice(0, -4);
	if (typeof window !== "undefined" && process.env.NODE_ENV === "production" && process.env.__NEXT_CONFIG_OUTPUT === "export") {
		if (pathname.endsWith("/index.txt")) return pathname.slice(0, -9) || "/";
		if (pathname.endsWith(".txt")) return pathname.slice(0, -4);
	}
	return pathname;
}`;

const source = readFileSync(file, 'utf8');
if (source.includes(MARK)) {
  console.log('vinext patch: already applied.');
} else if (source.includes(ORIGINAL)) {
  writeFileSync(file, source.replace(ORIGINAL, PATCHED));
  console.log('vinext patch: taught stripRscSuffix about static-export .txt payloads.');
} else {
  console.warn('vinext patch: stripRscSuffix has changed upstream; check whether the .txt fix is still needed.');
}
