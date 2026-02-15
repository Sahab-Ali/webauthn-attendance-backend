require("dotenv").config();
const express = require("express");
const mongoose = require("mongoose");
const cors = require("cors");
const authRoutes = require("./routes/authRoutes");
const attendanceRoutes = require("./routes/attendanceRoutes");

const app = express();

app.use(
  cors({
    origin: "https://webauthn-attendance-frontend-rynd.vercel.app", // allow your frontend
    methods: ["GET", "POST", "PUT", "DELETE"],
    credentials: true, // if you use cookies/auth headers
  }),
);

app.use(express.json());

app.use(express.json());

// routes
app.use("/api/auth", authRoutes);
app.use("/api/attendance", attendanceRoutes);

// Test route
app.get("/", (req, res) => {
  res.send("API is running...");
});

// Connect MongoDB
mongoose
  .connect(process.env.MONGO_URI)
  .then(() => {
    console.log("MongoDB Connected");
    app.listen(process.env.PORT, () =>
      console.log(`Server running on port ${process.env.PORT}`),
    );
  })
  .catch((err) => console.log(err));
