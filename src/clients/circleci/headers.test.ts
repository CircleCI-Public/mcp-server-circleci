import { describe, expect, it } from 'vitest';

import { PACKAGE_VERSION } from '../../lib/packageVersion.js';
import { createCircleCIHeaders } from './index.js';

describe('createCircleCIHeaders', () => {
  it('sends the package version in the User-Agent', () => {
    const headers = new Headers(createCircleCIHeaders({ token: 't' }));
    expect(headers.get('User-Agent')).toBe(
      `CircleCI-MCP-Server/${PACKAGE_VERSION}`,
    );
  });
});
