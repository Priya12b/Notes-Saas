// /models/Note.js
import mongoose from 'mongoose';
const NoteSchema = new mongoose.Schema({
  title: { type: String, required: true },
  content: { type: String },
  tenant: { type: String, required: true }, // tenant slug
  authorEmail: { type: String, required: true }, // simple trace
  authorId: { type: String, required: true }, // ADD THIS LINE
  createdAt: { type: Date, default: Date.now },
  updatedAt: { type: Date, default: Date.now }
});
NoteSchema.pre('save', function(next){ this.updatedAt = Date.now(); next(); });
export default mongoose.models.Note || mongoose.model('Note', NoteSchema);
