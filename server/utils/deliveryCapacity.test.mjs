import test from "node:test";
import assert from "node:assert/strict";
import { MongoMemoryReplSet } from "mongodb-memory-server";
import mongoose from "mongoose";
import Order from "../models/Order.js";
import { readSettings, saveSettings, reserveDelivery, quoteDays } from "./deliveryStore.js";

test("two simultaneous orders for the last space, then cancellation", async () => {
  const replica = await MongoMemoryReplSet.create({replSet:{count:1}});
  try {
    await mongoose.connect(replica.getUri("delivery_capacity_test"));
    await Order.init();
    const {policy, version} = await readSettings();
    policy.limits["09:00–12:00"] = 1;
    assert.equal(await saveSettings(policy,version),true);
    assert.equal(await saveSettings(policy,version),false);
    const now = new Date("2026-12-31T00:00:00Z");
    const delivery = {area:"Doha",expectedFee:policy.fees.Doha,requestedWindow:"2026-12-31 09:00–12:00"};
    async function place(orderNumber) {
      await mongoose.connection.transaction(async session => {
        await reserveDelivery(session, delivery, 9000, now);
        await Order.collection.insertOne({delivery,orderNumber,orderStatus:"pending"}, {session});
      });
    }
    const results = await Promise.allSettled([place(123456),place(123457)]);
    assert.equal(results.filter(r => r.status === "fulfilled").length,1);
    assert.equal(results.find(r => r.status === "rejected").reason.message,"This window is full.");
    assert.equal((await quoteDays(policy,now))[0].slots.length,3);
    await Order.collection.updateOne({orderStatus:"pending"},{$set:{orderStatus:"cancelled"}});
    assert.equal((await quoteDays(policy,now))[0].slots.length,4);
    await place(123458);
  } finally {
    await mongoose.disconnect();
    await replica.stop();
  }
});
