const mongoose = require('mongoose');

const admissionCounterSchema = new mongoose.Schema(
  {
    _id: {
      type: Number,
      required: true,
    },
    sequence: {
      type: Number,
      required: true,
      min: 0,
    },
  },
  {
    versionKey: false,
  }
);

module.exports = mongoose.model('AdmissionCounter', admissionCounterSchema);
