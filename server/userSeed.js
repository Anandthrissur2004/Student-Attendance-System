import mongoose from "mongoose";
import User from "./models/User.js";
import bcrypt from "bcrypt";
import connectDB from "./db/db.js";

const seedUsers = async () => {
  try {
    await connectDB();

    // Optional: clear existing users
    await User.deleteMany();

    const hashedPassword = await bcrypt.hash("password123", 10);

    const user = new User({
      name: "Anand Krishna",
      email: "anand@gmail.com",
      password: hashedPassword,
      role: "admin",
      faceData: "faceDataPlaceholder",
    });

    await user.save();

    console.log("✅ User seeded successfully");
    process.exit();

  } catch (error) {
    console.error("❌ Error seeding users:", error);
    process.exit(1);
  }
};

seedUsers();