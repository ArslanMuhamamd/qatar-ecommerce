import mongoose from "mongoose";
import Order from "../models/Order.js";
import { deliveryDays, requestedWindow } from "./deliveryWindows.js";
import { defaults, available, checkPrice } from "./deliveryPolicy.js";

const store = () => mongoose.connection.db.collection("deliverySettings");
const key = { _id: "store" };
export async function readSettings() {
  const row = await store().findOne(key) ?? await store().findOneAndUpdate(key, {
    $setOnInsert: { policy: defaults(), version: 0, sequence: 0 },
  }, { upsert: true, returnDocument: "after", includeResultMetadata: false });
  return { policy: row.policy, version: row.version };
}
export async function saveSettings(policy, version) {
  const result = await store().updateOne({ ...key, version }, { $set: { policy }, $inc: {version:1} });
  return result.matchedCount === 1;
}
export async function quoteDays(policy, now = new Date()) {
  const days = deliveryDays(now);
  const counts = new Map();
  if (Object.values(policy.limits).some(Boolean)) {
    const rows = await Order.aggregate([
      { $match: { orderStatus: { $ne:"cancelled" }, "delivery.requestedWindow": {
        $gte: days[0].date, $lt: days.at(-1).date + "Z" } } },
      { $group: { _id:"$delivery.requestedWindow", count:{ $sum:1 } } },
    ]);
    for (const row of rows) counts.set(row._id, row.count);
  }
  return available(days, policy, counts);
}

// Take a common write lock inside the order transaction. Concurrent checkouts
// retry with a fresh snapshot before counting the final space in a window.
export async function reserveDelivery(session, delivery, cents, now = new Date()) {
  const row = await store().findOneAndUpdate(key, { $inc: { sequence:1 } },
    { session, returnDocument:"after", includeResultMetadata:false });
  const invalid = message => Object.assign(new Error(message), {statusCode:400, deliveryChanged:true});
  if (!row) throw invalid("Refresh delivery options.");
  const {policy} = row;
  const value = delivery.requestedWindow;
  let fee;
  try {
    fee = checkPrice(policy, delivery.area, cents, delivery.expectedFee);
    requestedWindow(value, available(deliveryDays(now), policy, new Map()));
  } catch (error) { throw invalid(error.message); }
  if (value) {
    const limit = policy.limits[value.slice(11)];
    if (limit && await Order.countDocuments({
      "delivery.requestedWindow":value, orderStatus:{$ne:"cancelled"},
    }).session(session) >= limit) throw invalid("This window is full.");
  }
  return fee;
}
