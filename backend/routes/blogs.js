const express = require('express');
const router = express.Router();
const Blog = require('../models/Blog');
const { protect } = require('../middleware/auth');

// ─────────────────────────────────────────
// @route   GET /api/blogs
// @desc    Get all blogs (newest first)
// @access  Public
// ─────────────────────────────────────────
router.get('/', async (req, res) => {
  try {
    const { category, limit = 20, page = 1 } = req.query;
    const filter = category ? { category } : {};

    const blogs = await Blog.find(filter)
      .populate('author', 'username email')
      .sort({ createdAt: -1 })
      .limit(Number(limit))
      .skip((Number(page) - 1) * Number(limit));

    const total = await Blog.countDocuments(filter);

    res.status(200).json({
      blogs,
      total,
      page: Number(page),
      pages: Math.ceil(total / Number(limit)),
    });
  } catch (error) {
    res.status(500).json({ message: 'Error fetching blogs.' });
  }
});

// ─────────────────────────────────────────
// @route   GET /api/blogs/:id
// @desc    Get single blog by ID
// @access  Public
// ─────────────────────────────────────────
router.get('/:id', async (req, res) => {
  try {
    const blog = await Blog.findById(req.params.id).populate('author', 'username email');
    if (!blog) {
      return res.status(404).json({ message: 'Blog not found.' });
    }
    res.status(200).json(blog);
  } catch (error) {
    if (error.name === 'CastError') {
      return res.status(400).json({ message: 'Invalid blog ID.' });
    }
    res.status(500).json({ message: 'Error fetching blog.' });
  }
});

// ─────────────────────────────────────────
// @route   POST /api/blogs
// @desc    Create a new blog
// @access  Private (JWT required)
// ─────────────────────────────────────────
router.post('/', protect, async (req, res) => {
  const { title, content, category, coverImage } = req.body;

  if (!title || !content) {
    return res.status(400).json({ message: 'Title and content are required.' });
  }

  try {
    const blog = await Blog.create({
      title,
      content,
      category: category || 'General',
      coverImage: coverImage || '',
      author: req.user._id,
    });

    const populatedBlog = await blog.populate('author', 'username email');

    res.status(201).json({
      message: 'Blog created successfully!',
      blog: populatedBlog,
    });
  } catch (error) {
    if (error.name === 'ValidationError') {
      const messages = Object.values(error.errors).map((e) => e.message);
      return res.status(400).json({ message: messages.join('. ') });
    }
    res.status(500).json({ message: 'Error creating blog.' });
  }
});

// ─────────────────────────────────────────
// @route   PUT /api/blogs/:id
// @desc    Update a blog (author only)
// @access  Private
// ─────────────────────────────────────────
router.put('/:id', protect, async (req, res) => {
  try {
    const blog = await Blog.findById(req.params.id);

    if (!blog) {
      return res.status(404).json({ message: 'Blog not found.' });
    }

    // Authorization: only the author can edit
    if (blog.author.toString() !== req.user._id.toString()) {
      return res.status(403).json({ message: 'Not authorized to edit this blog.' });
    }

    const { title, content, category, coverImage } = req.body;
    if (title) blog.title = title;
    if (content) blog.content = content;
    if (category) blog.category = category;
    if (coverImage !== undefined) blog.coverImage = coverImage;

    const updatedBlog = await blog.save();
    await updatedBlog.populate('author', 'username email');

    res.status(200).json({ message: 'Blog updated successfully!', blog: updatedBlog });
  } catch (error) {
    if (error.name === 'CastError') {
      return res.status(400).json({ message: 'Invalid blog ID.' });
    }
    res.status(500).json({ message: 'Error updating blog.' });
  }
});

// ─────────────────────────────────────────
// @route   DELETE /api/blogs/:id
// @desc    Delete a blog (author only)
// @access  Private
// ─────────────────────────────────────────
router.delete('/:id', protect, async (req, res) => {
  try {
    const blog = await Blog.findById(req.params.id);

    if (!blog) {
      return res.status(404).json({ message: 'Blog not found.' });
    }

    // Authorization: only the author can delete
    if (blog.author.toString() !== req.user._id.toString()) {
      return res.status(403).json({ message: 'Not authorized to delete this blog.' });
    }

    await blog.deleteOne();
    res.status(200).json({ message: 'Blog deleted successfully.' });
  } catch (error) {
    if (error.name === 'CastError') {
      return res.status(400).json({ message: 'Invalid blog ID.' });
    }
    res.status(500).json({ message: 'Error deleting blog.' });
  }
});

module.exports = router;
