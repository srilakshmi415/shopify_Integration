
import express from 'express';
import axios from 'axios';
import cors from 'cors';
import dotenv from 'dotenv';
import multer from 'multer';

dotenv.config();

const app = express();
app.use(cors());
app.use(express.json({ limit: '15mb' })); // JSON payload limit

const upload = multer(); // multer memory storage for form-data file buffer

const SHOPIFY_STORE = process.env.SHOPIFY_STORE;
const SHOPIFY_API_VERSION = process.env.SHOPIFY_API_VERSION || '2023-04';
const SHOPIFY_ACCESS_TOKEN = process.env.SHOPIFY_ACCESS_TOKEN;

const SHOPIFY_BASE_URL = `https://${SHOPIFY_STORE}/admin/api/${SHOPIFY_API_VERSION}`;
const HEADERS = {
  'X-Shopify-Access-Token': SHOPIFY_ACCESS_TOKEN,
  'Content-Type': 'application/json',
};

// 1. List products
app.get('/shopify/products', async (req, res) => {
  try {
    const response = await axios.get(`${SHOPIFY_BASE_URL}/products.json`, { headers: HEADERS });
    res.json({
      message: '✅ Products fetched successfully',
      count: response.data.products.length,
      products: response.data.products,
    });
  } catch (error) {
    console.error('❌ Error fetching products:', error.response?.data || error.message);
    res.status(500).json({
      error: 'Failed to fetch products',
      details: error.response?.data || error.message,
    });
  }
});

// 2. Create product with details
app.post('/shopify/products', async (req, res) => {
  try {
    const productData = req.body;
    const response = await axios.post(`${SHOPIFY_BASE_URL}/products.json`, { product: productData }, { headers: HEADERS });
    res.status(201).json({
      message: '✅ Product created successfully',
      product: response.data.product,
    });
  } catch (error) {
    console.error('❌ Error creating product:', error.response?.data || error.message);
    res.status(500).json({
      error: 'Failed to create product',
      details: error.response?.data || error.message,
    });
  }
});

// 3. Delete product by ID
app.delete('/shopify/products/:id', async (req, res) => {
  try {
    const { id } = req.params;
    await axios.delete(`${SHOPIFY_BASE_URL}/products/${id}.json`, { headers: HEADERS });
    res.json({ message: `🗑️ Product ${id} deleted successfully` });
  } catch (error) {
    console.error('❌ Error deleting product:', error.response?.data || error.message);
    res.status(500).json({
      error: 'Failed to delete product',
      details: error.response?.data || error.message,
    });
  }
});

// 4. Upload product image via multipart/form-data with 'image' file field
app.post('/shopify/products/:id/image-upload', upload.single('image'), async (req, res) => {
  try {
    const productId = req.params.id;

    if (!req.file) {
      return res.status(400).json({ error: 'No image file uploaded with field name "image"' });
    }

    const base64String = req.file.buffer.toString('base64');

    const imagePayload = {
      image: {
        attachment: base64String,
        alt: req.body.alt || 'Uploaded image',
        filename: req.file.originalname,
      },
    };

    const response = await axios.post(
      `${SHOPIFY_BASE_URL}/products/${productId}/images.json`,
      imagePayload,
      { headers: HEADERS }
    );

    res.status(201).json({
      message: '✅ Image uploaded successfully',
      image: response.data.image,
    });
  } catch (error) {
    console.error('❌ Error uploading image:', error.response?.data || error.message);
    res.status(500).json({
      error: 'Failed to upload image',
      details: error.response?.data || error.message,
    });
  }
});

const PORT = process.env.PORT || 3000;
app.listen(PORT, () => console.log(`🚀 Shopify API running on http://localhost:${PORT}`));
