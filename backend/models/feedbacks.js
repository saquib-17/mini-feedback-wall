const mongoose = require('mongoose');

const FeedbackSchema = new mongoose.Schema(
  {
    username: {
      type: String,
      required: true,
      trim: true,
      maxlength: 50
    },
    message: {
      type: String,
      required: true,
      trim: true,
      maxlength: 500
    }
  },
  { timestamps: { createdAt: true, updatedAt: false } }
);

module.exports = mongoose.model('Feedback', FeedbackSchema);


