import mongoose from 'mongoose';
const webhookEventSchema = new mongoose.Schema({
  provider: { type: String, default: 'razorpay', index: true },
  eventId: { type: String, required: true, unique: true, index: true },
  eventType: { type: String, default: '' }, processedAt: { type: Date, default: Date.now },
}, { timestamps: true });
export const WebhookEvent = mongoose.model('WebhookEvent', webhookEventSchema);
