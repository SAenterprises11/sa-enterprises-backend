// src/utils/seeder.js
require("dotenv").config({ path: `${__dirname}/../../.env` });
const mongoose = require("mongoose");
const bcrypt = require("bcryptjs");
const Category = require("../models/Category");
const Product = require("../models/Product");
const User = require("../models/User");

const connectDB = async () => {
  await mongoose.connect(process.env.MONGO_URI);
  console.log("✅ MongoDB connected for seeding");
};

const categories = [
  { name: "Pressure Transmitters", description: "High-accuracy pressure measurement for industrial process control", icon: "gauge", subcategories: ["Differential Pressure", "Absolute Pressure", "Gauge Pressure", "Hydrostatic"], sortOrder: 1 },
  { name: "Flow Meters", description: "Precision flow measurement for liquids, gases, and steam", icon: "droplets", subcategories: ["Electromagnetic", "Ultrasonic", "Vortex", "Coriolis", "Rotameter"], sortOrder: 2 },
  { name: "Temperature Sensors", description: "RTDs, thermocouples, and transmitters for any temperature application", icon: "thermometer", subcategories: ["RTD PT100", "Thermocouple", "Temperature Transmitters", "Infrared"], sortOrder: 3 },
  { name: "Level Instruments", description: "Reliable level measurement and control for tanks and vessels", icon: "layers", subcategories: ["Radar", "Ultrasonic", "Float Switch", "Guided Wave Radar"], sortOrder: 4 },
  { name: "Control Valves", description: "Pneumatic and electric actuated valves for process control", icon: "settings", subcategories: ["Globe Valves", "Ball Valves", "Butterfly Valves", "Actuators"], sortOrder: 5 },
  { name: "Analyzers & Gas Detection", description: "Online analysis and gas detection for safety and process optimization", icon: "beaker", subcategories: ["pH Analyzers", "Gas Detectors", "O2 Analyzers", "Moisture Analyzers"], sortOrder: 6 },
];

const seedDB = async () => {
  await connectDB();

  console.log("🗑️  Clearing existing data...");
  await Promise.all([Category.deleteMany(), Product.deleteMany(), User.deleteMany()]);

  // ── Seed Categories ────────────────────────────────────────
  console.log("📂 Seeding categories...");
  const createdCategories = await Category.insertMany(categories);
  const catMap = Object.fromEntries(createdCategories.map((c) => [c.name, c._id]));

  // ── Seed Admin User ────────────────────────────────────────
  console.log("👤 Seeding admin user...");
  await User.create({
    name: "Admin User",
    email: "admin@industrialmart.in",
    password: "Admin@1234",
    role: "admin",
  });

  await User.create({
    name: "Manager User",
    email: "manager@industrialmart.in",
    password: "Manager@1234",
    role: "manager",
  });

  // ── Seed Products ──────────────────────────────────────────
  console.log("📦 Seeding products...");
  const products = [
    {
      name: "Rosemount 3051 Pressure Transmitter",
      productCode: "3051CD1A22A1AM5",
      brand: "Rosemount",
      category: catMap["Pressure Transmitters"],
      subcategory: "Differential Pressure",
      price: 85000,
      originalPrice: 94000,
      gstRate: 18,
      shortDescription: "Industry's most reliable pressure transmitter with ±0.04% accuracy",
      description: "The Rosemount 3051 Pressure Transmitter is the industry's most reliable pressure transmitter, with over 5 million installed worldwide. It delivers unmatched accuracy, stability, and reliability in the most demanding industrial environments.",
      features: ["Industry-leading ±0.04% accuracy", "5-year stability guarantee", "Coplanar and traditional mounting", "SIL 2/3 capable"],
      applications: ["Differential pressure flow measurement", "Level measurement", "Custody transfer", "Safety instrumented systems"],
      specifications: [
        { key: "Measurement Type", value: "Differential, Absolute, Gauge", group: "General" },
        { key: "Accuracy", value: "±0.04% of span", group: "Performance" },
        { key: "Stability", value: "±0.1% URL for 5 years", group: "Performance" },
        { key: "Output Signal", value: "4-20 mA HART", group: "Electrical" },
        { key: "Process Temperature", value: "-40°C to 121°C", group: "Environmental" },
        { key: "Enclosure Rating", value: "IP66/68, NEMA 4X", group: "Mechanical" },
        { key: "Communication", value: "HART 7, WirelessHART", group: "Electrical" },
      ],
      inStock: true,
      stockQuantity: 25,
      rating: 4.8,
      reviewCount: 124,
      badge: "bestseller",
      isFeatured: true,
      tags: ["HART", "SIL2", "differential-pressure", "flow"],
    },
    {
      name: "Endress+Hauser Promag 10W Electromagnetic Flowmeter",
      productCode: "10W40-AB0C1AA0AAAA",
      brand: "Endress+Hauser",
      category: catMap["Flow Meters"],
      subcategory: "Electromagnetic",
      price: 125000,
      originalPrice: 140000,
      gstRate: 18,
      shortDescription: "Cost-effective electromagnetic flowmeter for water and wastewater",
      description: "The Promag 10W is a cost-effective electromagnetic flowmeter for water and wastewater applications, combining high measurement performance with simple operation.",
      features: ["Empty pipe detection", "Bidirectional measurement", "Integrated data logger", "No pressure drop"],
      applications: ["Water and wastewater treatment", "Irrigation systems", "Industrial water supply", "Cooling water systems"],
      specifications: [
        { key: "Measurement Principle", value: "Electromagnetic (Faraday's Law)", group: "General" },
        { key: "Accuracy", value: "±0.5% of reading", group: "Performance" },
        { key: "Nominal Diameter", value: "DN 15 to DN 300", group: "Mechanical" },
        { key: "Flow Velocity", value: "0.01 to 10 m/s", group: "Performance" },
        { key: "Output Signal", value: "4-20 mA / Pulse / Status", group: "Electrical" },
        { key: "Enclosure Rating", value: "IP67 / NEMA 4", group: "Mechanical" },
      ],
      inStock: true,
      stockQuantity: 12,
      rating: 4.7,
      reviewCount: 89,
      badge: "new",
      isFeatured: true,
      tags: ["electromagnetic", "flow", "water", "wastewater"],
    },
    {
      name: "WIKA TR10-A RTD Temperature Sensor",
      productCode: "TR10-A-PT100-4W-6X100",
      brand: "WIKA",
      category: catMap["Temperature Sensors"],
      subcategory: "RTD PT100",
      price: 12500,
      gstRate: 18,
      shortDescription: "Precision PT100 RTD with Class A tolerance for industrial use",
      description: "The WIKA TR10-A is a precision resistance thermometer (RTD) designed for industrial temperature measurement with exceptional accuracy and long-term reliability.",
      features: ["Class A accuracy", "Spring-loaded insert", "Ceramic insulation", "Mineral oxide insulated"],
      applications: ["Chemical and petrochemical plants", "Food and beverage processing", "HVAC systems", "Pharmaceutical manufacturing"],
      specifications: [
        { key: "Sensor Type", value: "PT100 / PT1000", group: "General" },
        { key: "Tolerance Class", value: "Class A (±0.15°C at 0°C)", group: "Performance" },
        { key: "Temperature Range", value: "-200°C to +600°C", group: "Performance" },
        { key: "Connection Type", value: "2-wire, 3-wire, 4-wire", group: "Electrical" },
        { key: "Ingress Protection", value: "IP65", group: "Mechanical" },
      ],
      inStock: true,
      stockQuantity: 50,
      rating: 4.6,
      reviewCount: 203,
      tags: ["RTD", "PT100", "temperature", "Class-A"],
    },
  ];

  await Product.insertMany(products);

  console.log(`
✅ Seeding complete!
   📂 ${createdCategories.length} categories
   📦 ${products.length} products
   👤 2 users (admin + manager)

🔑 Admin login:
   Email: admin@industrialmart.in
   Password: Admin@1234

🔑 Manager login:
   Email: manager@industrialmart.in
   Password: Manager@1234
  `);

  mongoose.connection.close();
};

const clearDB = async () => {
  await connectDB();
  await Promise.all([Category.deleteMany(), Product.deleteMany(), User.deleteMany()]);
  console.log("🗑️  Database cleared");
  mongoose.connection.close();
};

const arg = process.argv[2];
if (arg === "--clear") {
  clearDB();
} else {
  seedDB();
}
