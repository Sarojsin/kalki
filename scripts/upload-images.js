const cloudinary = require("cloudinary").v2;
const { MongoClient } = require("mongodb");
require("dotenv").config({ path: ".env.local" });

cloudinary.config({
  cloud_name: process.env.CLOUDINARY_CLOUD_NAME,
  api_key: process.env.CLOUDINARY_API_KEY,
  api_secret: process.env.CLOUDINARY_API_SECRET,
});

const uri = process.env.MONGO_URI;

async function uploadAndUpdate() {
  const client = new MongoClient(uri);
  try {
    await client.connect();
    const db = client.db("kalki-store");

    // Upload images
    console.log("Uploading wai_wai.png...");
    const waiResult = await cloudinary.uploader.upload("wai_wai.png", {
      folder: "kalki-store/products",
      public_id: "wai-wai-chicken",
    });
    console.log("wai_wai.png uploaded:", waiResult.secure_url);

    console.log("Uploading current.png...");
    const currentResult = await cloudinary.uploader.upload("current.png", {
      folder: "kalki-store/products",
      public_id: "spicy-chili-varieties",
    });
    console.log("current.png uploaded:", currentResult.secure_url);

    // Update products
    const products = db.collection("products");

    await products.updateOne(
      { name_en: "Wai Wai Chicken / Classic Chicken" },
      { $set: { imageUrl: waiResult.secure_url, updatedAt: new Date() } }
    );
    console.log("Updated Wai Wai Chicken imageUrl");

    await products.updateOne(
      { name_en: "Spicy & Chili Varieties" },
      { $set: { imageUrl: currentResult.secure_url, updatedAt: new Date() } }
    );
    console.log("Updated Spicy & Chili Varieties imageUrl");

    console.log("Done! Images uploaded and products updated.");
  } catch (error) {
    console.error("Error:", error);
  } finally {
    await client.close();
  }
}

uploadAndUpdate();
