// backend/server.js
require('dotenv').config();
const express = require('express');
const mongoose = require('mongoose');
const cors = require('cors');
const cloudinary = require('cloudinary').v2;
const multer = require('multer');

const app = express();

// Middleware
app.use(cors());
app.use(express.json());

// --- MONGODB CONNECTION ---
mongoose.connect(process.env.MONGO_URI)
    .then(() => console.log('MongoDB connected...'))
    .catch(err => console.error(err));

// --- CLOUDINARY CONFIG ---
cloudinary.config({
    cloud_name: process.env.CLOUDINARY_CLOUD_NAME,
    api_key: process.env.CLOUDINARY_API_KEY,
    api_secret: process.env.CLOUDINARY_API_SECRET,
});

// --- VIDEO MODEL/SCHEMA ---
const videoSchema = new mongoose.Schema({
    title: String,
    description: String,
    videoUrl: String, // URL from Cloudinary
    publicId: String, // Public ID from Cloudinary
});
const Video = mongoose.model('Video', videoSchema);

// --- MULTER SETUP (for handling file uploads in memory) ---
const storage = multer.memoryStorage();
const upload = multer({ storage });

// --- API ROUTES ---
// GET all videos
app.get('/api/videos', async (req, res) => {
    try {
        const videos = await Video.find();
        res.json(videos);
    } catch (error) {
        res.status(500).json({ message: 'Error fetching videos' });
    }
});

// POST a new video
app.post('/api/upload', upload.single('video'), async (req, res) => {
    const { title, description } = req.body;

    // Multer adds a 'file' object to the request. We upload its buffer to Cloudinary.
    const fileStr = req.file.buffer.toString('base64');
    const uploadResponse = await cloudinary.uploader.upload(`data:${req.file.mimetype};base64,${fileStr}`, {
        resource_type: 'video', // Important for video files
    });

    // Save video details to MongoDB
    const newVideo = new Video({
        title,
        description,
        videoUrl: uploadResponse.secure_url,
        publicId: uploadResponse.public_id,
    });

    await newVideo.save();
    res.status(201).json(newVideo);
});

// --- START SERVER ---
const PORT = process.env.PORT || 5000;
app.listen(PORT, () => {
    console.log(`Server running on port ${PORT}`);
}); 