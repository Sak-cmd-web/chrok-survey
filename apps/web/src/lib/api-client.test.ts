import { describe, it } from 'node:test';
import assert from 'node:assert/strict';
import { buildAdminFilterQueryString } from './api-client';

describe('buildAdminFilterQueryString', () => {
  it('omits empty values and trims populated filters', () => {
    const qs = buildAdminFilterQueryString({
      status: 'Pending',
      province: ' Phnom Penh ',
      search: '',
      page: 2,
    });
    assert.equal(qs, 'status=Pending&province=Phnom+Penh&page=2');
  });
});
