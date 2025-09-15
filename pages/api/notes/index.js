// import { connect } from '../../../lib/db';
// import Note from '../../../models/Note';
// import { requireAuth } from '../../../lib/auth';
// import { runCors } from '../../../utils/cors';

// async function handler(req, res) {
//   await runCors(req, res);
//   await connect();

//   const { tenant } = req.ctx;

//   if (req.method === 'GET') {
//     // Pagination params
//     const page = parseInt(req.query.page || '1');
//     const limit = parseInt(req.query.limit || '5'); // 5 per page
//     const skip = (page - 1) * limit;

//     const total = await Note.countDocuments({ tenant: tenant.slug });
//     const notes = await Note.find({ tenant: tenant.slug })
//       .sort({ createdAt: -1 })
//       .skip(skip)
//       .limit(limit);

//     return res.json({
//       notes,
//       total,
//       page,
//       totalPages: Math.ceil(total / limit),
//     });
//   }

//   if (req.method === 'POST') {
//     const { title, content } = req.body;
//     if (!title || !content) return res.status(400).json({ error: 'Title and content required' });

//     const note = await Note.create({ title, content, tenant: tenant.slug, authorEmail: req.ctx.user.email });
//     return res.json(note);
//   }

//   return res.status(405).end();
// }

// export default requireAuth(handler);



// pages/api/notes/index.js
import { connect } from '../../../lib/db';
import Note from '../../../models/Note';
import Tenant from '../../../models/Tenant';
import { requireAuth } from '../../../lib/auth';
import { runCors } from '../../../utils/cors';

async function handler(req, res) {
  await runCors(req, res);
  await connect();

  const { tenant, user } = req.ctx;

  // ---------------------------
  // GET /api/notes
  // ---------------------------
  if (req.method === 'GET') {
    const page = parseInt(req.query.page || '1');
    const limit = parseInt(req.query.limit || '5');
    const skip = (page - 1) * limit;

    const total = await Note.countDocuments({ tenant: tenant.slug });
    const notes = await Note.find({ tenant: tenant.slug })
      .sort({ createdAt: -1 })
      .skip(skip)
      .limit(limit);

    return res.json({
      notes,
      total,
      page,
      totalPages: Math.ceil(total / limit),
    });
  }

  // ---------------------------
  // POST /api/notes
  // ---------------------------
  if (req.method === 'POST') {
    const { title, content } = req.body;

    if (!title || !content) {
      return res.status(400).json({ error: 'Title and content required' });
    }

    // Fetch tenant from DB to check plan
    const dbTenant = await Tenant.findOne({ slug: tenant.slug });
    if (!dbTenant) return res.status(404).json({ error: 'Tenant not found' });

    // Free plan limit: max 3 notes
    if (dbTenant.plan === 'free') {
      const count = await Note.countDocuments({ tenant: tenant.slug });
      if (count >= 3) {
        return res.status(403).json({ error: 'Free plan limit reached (3 notes)' });
      }
    }

    // Create note with author info
    try {
      const note = await Note.create({
        title,
        content,
        tenant: tenant.slug,
        authorId: user._id,
        authorEmail: user.email,
      });
      return res.status(201).json(note);
    } catch (err) {
      console.error(err);
      return res.status(500).json({ error: 'Error creating note' });
    }
  }

  return res.status(405).json({ error: 'Method not allowed' });
}

export default requireAuth(handler);
