import mongoose from 'mongoose';


const UrlSchema = new mongoose.Schema(
{
shortId: { type: String, required: true, unique: true, index: true },
longUrl: { type: String, required: true },
clicks: { type: Number, default: 0 },
lastAccessedAt: { type: Date },
expiresAt: { type: Date },
},
{ timestamps: true }
);


UrlSchema.index({ expiresAt: 1 }, { expireAfterSeconds: 0 }); // TTL for auto-expiry when expiresAt is set


export default mongoose.model('Url', UrlSchema);