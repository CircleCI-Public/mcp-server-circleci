import { createRequire } from 'node:module';

/**
 * The version from this package's package.json, read at runtime because
 * package.json sits outside tsconfig's rootDir. Resolves from both src/lib
 * (tests) and dist/lib (npm and Docker), which are two levels below the root.
 */
function readPackageVersion(): string {
  try {
    const require = createRequire(import.meta.url);
    const { version } = require('../../package.json') as { version?: string };
    return version ?? 'unknown';
  } catch {
    return 'unknown';
  }
}

export const PACKAGE_VERSION = readPackageVersion();
