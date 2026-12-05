import {loadUK} from "../lib/uk-readings.js";
export default async function handler(req,res) {
  res.setHeader("Cache-Control","public,s-maxage=600,stale-while-revalidate=900");
  res.json(await loadUK());
}
