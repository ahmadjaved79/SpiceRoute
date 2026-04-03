import express from 'express';
import bcrypt from 'bcryptjs';
import { supabase } from '../config/supabase.js';
import { authenticate, authorize } from '../middleware/auth.js';

const router = express.Router();

// GET /api/staff
router.get('/', authenticate, authorize('owner', 'manager'), async (req, res) => {
  try {
    const { data, error } = await supabase
      .from('users')
      .select('id, name, email, role, phone, avatar, is_active, tables_assigned, created_at')
      .neq('role', 'customer')
      .order('role');
    if (error) return res.status(500).json({ error: error.message });
    res.json(data);
  } catch (err) {
    res.status(500).json({ error: err.message });
  }
});

// PATCH /api/staff/:id
router.patch('/:id', authenticate, authorize('owner', 'manager'), async (req, res) => {
  try {
    const { password, ...rest } = req.body;
    const updateData = { ...rest, updated_at: new Date().toISOString() };
    if (password) updateData.password_hash = await bcrypt.hash(password, 10);

    const { data, error } = await supabase
      .from('users')
      .update(updateData)
      .eq('id', req.params.id)
      .select('id, name, email, role, phone, is_active')
      .single();
    if (error) return res.status(400).json({ error: error.message });
    res.json(data);
  } catch (err) {
    res.status(500).json({ error: err.message });
  }
});

// PATCH /api/staff/:id/toggle-active
router.patch('/:id/toggle-active', authenticate, authorize('owner'), async (req, res) => {
  try {
    const { data: current } = await supabase.from('users').select('is_active').eq('id', req.params.id).single();
    const { data, error } = await supabase
      .from('users')
      .update({ is_active: !current.is_active })
      .eq('id', req.params.id)
      .select('id, name, is_active')
      .single();
    if (error) return res.status(400).json({ error: error.message });
    res.json(data);
  } catch (err) {
    res.status(500).json({ error: err.message });
  }
});

export default router;
