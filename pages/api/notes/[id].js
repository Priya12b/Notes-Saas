// pages/api/notes/[id].js
import { connect } from '../../../lib/db';
import Note from '../../../models/Note';
import { requireAuth } from '../../../lib/auth';
import { runCors } from '../../../utils/cors';

async function handler(req, res) {
  await runCors(req, res);
  await connect();
  const { id } = req.query;
  const { tenant, user } = req.ctx;

  const note = await Note.findById(id);
  if (!note) return res.status(404).json({ error: 'Note not found' });
  if (note.tenant !== tenant.slug)
    return res.status(403).json({ error: 'Forbidden' });

  if (req.method === 'PUT') {
    const { title, content } = req.body;

    // Validation
    if (!title || !content)
      return res.status(400).json({ error: 'Title and content required' });
    if (title.length > 100)
      return res.status(400).json({ error: 'Title max 100 chars' });
    if (content.length > 500)
      return res.status(400).json({ error: 'Content max 500 chars' });

    try {
      note.title = title;
      note.content = content;
      await note.save();
      return res.json(note);
    } catch (err) {
      console.error(err);
      return res.status(500).json({ error: 'Error updating note' });
    }
  }

  if (req.method === 'DELETE') {
    try {
      await note.deleteOne();
      return res.json({ success: true });
    } catch (err) {
      return res.status(500).json({ error: 'Error deleting note' });
    }
  }

  return res.status(405).json({ error: 'Method not allowed' });
}

export default requireAuth(handler);
