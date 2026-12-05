/** Only the existing built QA runner's private TLS loopback origin is allowed.
 * The caller must supply its own allocated origin, not an origin read from the page.
 */
import assert from 'node:assert/strict';
export function assertLocalAuditFixture(pageUrl,fixtureOrigin){
  const match=typeof fixtureOrigin==='string'&&/^https:\/\/127\.0\.0\.1:([1-9]\d{0,4})$/.exec(fixtureOrigin);
  assert.ok(match&&Number(match[1])<=65535,'Expected exact disposable HTTPS loopback fixture');
  assert.equal(pageUrl.origin,fixtureOrigin,'Refuse any other origin');
  assert.equal(pageUrl.username,'','Unexpected URL credentials');
  assert.equal(pageUrl.password,'','Unexpected URL credentials');
}
