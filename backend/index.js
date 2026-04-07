const express = require('express');
const cors = require('cors');
const dotenv = require('dotenv');
const { PrismaClient } = require('@prisma/client');
const { Pool } = require('pg');
const { PrismaPg } = require('@prisma/adapter-pg');

dotenv.config();

const app = express();

const pool = new Pool({ 
  connectionString: process.env.DATABASE_URL,
  ssl: { rejectUnauthorized: false }
});
const adapter = new PrismaPg(pool);
const prisma = new PrismaClient({ adapter });

const PORT = process.env.PORT || 8080;

app.use(cors());
app.use(express.json());

// Basic health check
app.get('/api/health', (req, res) => {
  res.json({ 
    status: 'Operational', 
    timestamp: new Date(), 
    project: 'Precision Inventory Intelligence API' 
  });
});

// GET all products
app.get('/api/products', async (req, res) => {
  try {
    const products = await prisma.product.findMany({
      include: { category: true },
      orderBy: { createdAt: 'desc' }
    });
    res.json(products);
  } catch (error) {
    console.error('Prisma Error (Products):', error);
    res.status(500).json({ error: 'Failed to fetch products' });
  }
});

// CREATE a product
app.post('/api/products', async (req, res) => {
  const { name, sku, price, stockQuantity, categoryId } = req.body;
  try {
    const newProduct = await prisma.product.create({
      data: {
        name,
        sku,
        price: parseFloat(price),
        stockQuantity: parseInt(stockQuantity) || 0,
        categoryId: categoryId || null
      }
    });
    res.status(201).json(newProduct);
  } catch (error) {
    console.error('Prisma POST Error:', error);
    res.status(400).json({ error: error.message || 'Failed to create product.' });
  }
});

// UPDATE a product
app.put('/api/products/:id', async (req, res) => {
  const { name, sku, price, stockQuantity, categoryId } = req.body;
  try {
    const updated = await prisma.product.update({
      where: { id: req.params.id },
      data: {
        name,
        sku,
        price: parseFloat(price),
        stockQuantity: parseInt(stockQuantity) || 0,
        categoryId: categoryId || undefined
      }
    });
    res.status(200).json(updated);
  } catch (error) {
    console.error('Prisma PUT Error:', error);
    res.status(400).json({ error: error.message || 'Failed to update product' });
  }
});

// DELETE a product
app.delete('/api/products/:id', async (req, res) => {
  try {
    await prisma.product.delete({
      where: { id: req.params.id }
    });
    res.status(200).json({ success: true });
  } catch (error) {
    res.status(500).json({ error: 'Failed to delete product' });
  }
});

// GET all categories
app.get('/api/categories', async (req, res) => {
  try {
    const categories = await prisma.category.findMany();
    res.json(categories);
  } catch (error) {
    console.error('Prisma Error (Categories):', error);
    res.status(500).json({ error: 'Failed to fetch categories' });
  }
});

// GET all sales
app.get('/api/sales', async (req, res) => {
  try {
    const sales = await prisma.sale.findMany({
      include: {
        items: { include: { product: true } }
      },
      orderBy: { createdAt: 'desc' }
    });
    res.json(sales);
  } catch (error) {
    console.error('Prisma Error (Sales):', error);
    res.status(500).json({ error: 'Failed to fetch sales' });
  }
});

// CREATE a sale
app.post('/api/sales', async (req, res) => {
  let { userId, items, totalAmount, taxAmount, paymentMethod, customerName } = req.body;
  
  try {
    if (!userId) {
      const admin = await prisma.user.findFirst({ where: { role: 'ADMIN' } });
      if (admin) userId = admin.id;
    }

    const result = await prisma.$transaction(async (tx) => {
      // 1. Create the sale
      const sale = await tx.sale.create({
        data: {
          userId: userId || undefined, // will throw if undefined, which is fine
          totalAmount,
          taxAmount,
          paymentMethod,
          customerName,
          items: {
            create: items.map(item => ({
              productId: item.productId,
              quantity: item.quantity,
              unitPrice: item.unitPrice
            }))
          }
        }
      });

      // 2. Decrement stock for each item
      for (const item of items) {
        await tx.product.update({
          where: { id: item.productId },
          data: {
            stockQuantity: {
              decrement: item.quantity
            }
          }
        });
      }

      return sale;
    });

    res.status(201).json(result);
  } catch (error) {
    console.error("Sale Error: ", error.message);
    res.status(500).json({ error: 'Failed to process sale' });
  }
});

app.listen(PORT, () => {
  console.log(`🚀 Precision Server running at http://localhost:${PORT}`);
});
