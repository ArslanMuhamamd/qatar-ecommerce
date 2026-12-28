import express from "express";
import mongoose from "mongoose";
import adminAuth from "../middleware/adminAuth.js";
import { defaults, published, validate } from "../utils/socialLinks.mjs";

const router = express.Router();
const store = () => mongoose.connection.db.collection("storeSocialLinks");
const read = async () => await store().findOne({_id:"store"}) || {rows:defaults(),version:0};
router.use((req,res,next) => { res.set("Cache-Control","no-store"); next(); });
router.get("/", async (req,res) => res.json(published((await read()).rows)));
router.get("/admin", adminAuth, async (req,res) => {
  const {rows,version} = await read();
  res.json({rows,version});
});
router.put("/admin", adminAuth, async (req,res) => {
  const {rows,version} = req.body || {};
  if (!Number.isSafeInteger(version) || version < 0) return res.sendStatus(400);
  let links;
  try { links = validate(rows); }
  catch (error) { return res.status(400).json({message:error.message}); }
  await store().updateOne({_id:"store"},{$setOnInsert:{version:0,rows:defaults()}},{upsert:true});
  const result = await store().updateOne({_id:"store",version},{$set:{rows:links},$inc:{version:1}});
  if (!result.matchedCount) return res.status(409).json({message:"Settings changed. Reload and try again."});
  res.json({rows:links,version:version+1});
});
export default router;
