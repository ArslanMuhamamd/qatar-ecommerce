import express from "express";
import mongoose from "mongoose";
import Product from "../models/Product.js";
import adminAuth from "../middleware/adminAuth.js";
import { initialCatalog, today, published, updateCatalog } from "../utils/occasionCatalog.js";

const router = express.Router();
const store = () => mongoose.connection.db.collection("occasionCatalog");
const key = { _id:"store" };
export async function catalog() {
  return await store().findOne(key) || {version:0, rows:initialCatalog()};
}
router.use((req,res,next) => { res.set("Cache-Control","no-store"); next(); });
router.get("/", async (req,res) => {
  const {rows} = await catalog();
  res.json(published(rows).map(({id,en,ar,icon,color}) => ({id,en,ar,icon,color})));
});
router.get("/admin", adminAuth, async (req,res) => {
  const {rows,version} = await catalog();
  const products = await Product.find().select("name occasions isActive").sort({name:1}).lean();
  res.json({rows,version,products,day:today()});
});
const validList = ids => Array.isArray(ids) && ids.every(id => typeof id === "string" && /^[a-f0-9]{24}$/.test(id))
  && new Set(ids).size === ids.length;
const conflict = () => Object.assign(Error("The catalog changed. Reload before saving."),{statusCode:409});
router.put("/admin", adminAuth, async (req,res) => {
  const {row,create,version,position,previous,selected} = req.body || {};
  if (!validList(previous) || !validList(selected) || !Number.isSafeInteger(version))
    return res.status(400).json({message:"Invalid assignment list."});
  const current = await catalog();
  if (version !== current.version) return res.status(409).json({message:conflict().message});
  let rows;
  try { rows = updateCatalog(current.rows,row,create,position); }
  catch (err) { return res.status(400).json({message:err.message}); }

  // Initialize before entering the transaction, including on a fresh replica set.
  await store().updateOne(key,{$setOnInsert:{version:0,rows:initialCatalog()}},{upsert:true});
  try {
    await mongoose.connection.transaction(async session => {
      const write = await store().updateOne({...key,version},{$set:{rows},$inc:{version:1}},{session});
      if (!write.matchedCount) throw conflict();
      const existing = await Product.find({occasions:row.id}).select("_id").session(session).lean();
      const before = new Set(previous);
      const after = new Set(selected);
      if (existing.length !== before.size || existing.some(item => !before.has(String(item._id)))) throw conflict();
      const add = selected.filter(id => !before.has(id));
      const remove = previous.filter(id => !after.has(id));
      if (add.length) {
        const saved = await Product.updateMany({_id:{$in:add}},{$addToSet:{occasions:row.id}},{session});
        if (saved.matchedCount !== add.length) throw conflict();
      }
      if (remove.length) await Product.updateMany({_id:{$in:remove}},{$pull:{occasions:row.id}},{session});
    });
    res.json({version:version+1});
  } catch (err) {
    if (err.statusCode === 409) return res.status(409).json({message:err.message});
    throw err;
  }
});
export default router;
