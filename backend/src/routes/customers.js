import express from 'express';
import bcrypt from 'bcryptjs';
import jwt from 'jsonwebtoken';
import { supabase } from '../config/supabase.js';

const router = express.Router();

// POST /api/customers/register
router.post('/register', async (req, res) => {
  try {
    const { name, email, password, phone, address } = req.body;
    if (!name || !email || !password) return res.status(400).json({ error: 'Name, email, password required' });
    const password_hash = await bcrypt.hash(password, 10);
    const { data, error } = await supabase
      .from('customers')
      .insert([{ name, email: email.toLowerCase(), password_hash, phone, address }])
      .select('id, name, email, phone, address, loyalty_points, total_orders, created_at')
      .single();
    if (error) return res.status(400).json({ error: error.message });
    const token = jwt.sign({ id: data.id, email: data.email, role: 'customer', name: data.name }, process.env.JWT_SECRET, { expiresIn: '7d' });
    res.status(201).json({ token, user: { ...data, role: 'customer' } });
  } catch (err) { res.status(500).json({ error: err.message }); }
});

// POST /api/customers/login
router.post('/login', async (req, res) => {
  try {
    const { email, password } = req.body;
    if (!email || !password) return res.status(400).json({ error: 'Email and password required' });
    const { data: customer, error } = await supabase
      .from('customers').select('*').eq('email', email.toLowerCase()).eq('is_active', true).single();
    if (error || !customer) return res.status(401).json({ error: 'Invalid credentials' });
    const valid = await bcrypt.compare(password, customer.password_hash);
    if (!valid) return res.status(401).json({ error: 'Invalid credentials' });
    const token = jwt.sign({ id: customer.id, email: customer.email, role: 'customer', name: customer.name }, process.env.JWT_SECRET, { expiresIn: '7d' });
    const { password_hash, ...safe } = customer;
    res.json({ token, user: { ...safe, role: 'customer' } });
  } catch (err) { res.status(500).json({ error: err.message }); }
});

// GET /api/customers/:id/orders
router.get('/:id/orders', async (req, res) => {
  try {
    const { data, error } = await supabase
      .from('orders')
      .select('*, order_items(*)')
      .eq('customer_email', req.params.id)
      .order('created_at', { ascending: false });
    if (error) return res.status(500).json({ error: error.message });
    res.json(data);
  } catch (err) { res.status(500).json({ error: err.message }); }
});

// GET /api/customers/:id/loyalty
router.get('/:id/loyalty', async (req, res) => {
  try {
    const { data, error } = await supabase
      .from('loyalty_transactions')
      .select('*')
      .eq('customer_id', req.params.id)
      .order('created_at', { ascending: false })
      .limit(20);
    if (error) return res.status(500).json({ error: error.message });
    res.json(data);
  } catch (err) { res.status(500).json({ error: err.message }); }
});

export default router;
