const test = require("node:test");
const assert = require("node:assert/strict");
process.env.NODE_ENV = "production";
delete process.env.ATLASDB_URL;
const app = require("../app");

test("sample mode renders listings and details without allowing writes", async t => {
  const server = app.listen(0, "127.0.0.1");
  await require("node:events").once(server, "listening");
  t.after(() => server.close());
  const base = "http://127.0.0.1:" + server.address().port;
  for (const route of ["/listings", "/listings/1", "/listings?category=Rooms"]) {
    const res = await fetch(base + route);
    assert.equal(res.status, 200);
    assert.match(await res.text(), /Sample stays/);
  }
  const post = await fetch(base + "/bookings", {method:"POST"});
  assert.equal(post.status, 503);
});
