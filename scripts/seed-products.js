const { MongoClient } = require("mongodb");

const uri = process.env.MONGO_URI || "mongodb+srv://dhamisagar781_db_user:1vmJ9D4e3HaswRqs@kalki.xfoixsl.mongodb.net/kalki-store?retryWrites=true&w=majority";

async function seed() {
  const client = new MongoClient(uri);
  try {
    await client.connect();
    const db = client.db("kalki-store");

    // Create category first
    const categories = db.collection("categories");
    const categoryResult = await categories.insertOne({
      name_en: "Noodles",
      name_ne: "नूडल्स",
      slug: "noodles",
      imageUrl: "",
      sortOrder: 1,
      active: true,
      createdAt: new Date(),
      updatedAt: new Date(),
    });
    const categoryId = categoryResult.insertedId;
    console.log("Category created:", categoryId);

    // Create products
    const products = db.collection("products");
    await products.insertMany([
      {
        name_en: "Wai Wai Chicken / Classic Chicken",
        name_ne: "वाई वाई चिकन / क्लासिक चिकन",
        description_en: "The signature savory, garlicky, umami-forward brown noodle with seasoning and seasoned oil (sold in standard and jumbo sizes, plus the 75g Wai Wai Classic pack)",
        description_ne: "सिग्नेचर स्वादिष्ट, लसुनयुक्त, उमामी-अगाडिको ब्राउन नूडल मसाला र सिजनिंग तेलसहित (स्टान्डर्ड र जम्बो आकारमा, साथै ७५जी वाई वाई क्लासिक प्याकमा)",
        categoryId: categoryId.toString(),
        price: 20,
        unit: "1 pc",
        imageUrl: "",
        inStock: true,
        featured: true,
        sortOrder: 1,
        active: true,
        createdAt: new Date(),
        updatedAt: new Date(),
      },
      {
        name_en: "Spicy & Chili Varieties",
        name_ne: "मसलेदार र चिल्ली किस्महरू",
        description_en: "3X Spicy Noodles (brown pack, chicken flavor with vegetables)",
        description_ne: "३एक्स मसालेदार नूडल्स (ब्राउन प्याक, चिकन स्वाद तरकारीसहित)",
        categoryId: categoryId.toString(),
        price: 235,
        unit: "1 pc",
        imageUrl: "",
        inStock: true,
        featured: false,
        sortOrder: 2,
        active: true,
        createdAt: new Date(),
        updatedAt: new Date(),
      },
    ]);
    console.log("Products created successfully");
  } catch (error) {
    console.error("Seed error:", error);
  } finally {
    await client.close();
  }
}

seed();
