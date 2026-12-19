const test = require("node:test");
const assert = require("node:assert/strict");
const Listing = require("../models/listing");
const Booking = require("../models/booking");
const {createBooking} = require("../controllers/bookings");
const {isOwner} = require("../guards");
test("a sample stay accepts a guest reservation but cannot be edited by the guest", async t => {
  const stay = new Listing(require("../init/data").data[0]);
  const guest = new Listing()._id;
  t.mock.method(Listing, "findById", async () => stay);
  t.mock.method(Booking, "findOne", async () => null);
  const save = t.mock.method(Booking.prototype, "save", async () => {});
  const req = {params:{id:stay.id}, user:{_id:guest}, flash(){},
    body:{booking:{checkIn:"2099-06-01",checkOut:"2099-06-03",guests:2}}};
  const res = {locals:{currentUser:req.user}, redirect(path){this.path=path;}};
  await createBooking(req,res);
  assert.equal(res.path, "/bookings");
  assert.equal(save.mock.calls[0].this.totalPrice, stay.price * 2);
  await isOwner(req,res,()=>assert.fail("guest was allowed to edit"));
  assert.equal(res.path, "/listings/" + stay.id);
});
