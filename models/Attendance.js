const mongoose = require("mongoose");

const attendanceSchema = new mongoose.Schema({
  userId: {
    type: mongoose.Schema.Types.ObjectId,
    ref: "User",
    required: true,
  },
  date: {
    type: String, // YYYY-MM-DD
    required: true,
  },
  checkIn: Date,
  checkOut: Date,
  lastScanTime: Date,
});

module.exports = mongoose.model("Attendance", attendanceSchema);
