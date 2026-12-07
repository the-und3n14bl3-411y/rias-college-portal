const express = require('express');
const router = express.Router();
const Student = require('../models/students');

// @route   POST /api/students
// @desc    Register a new student
router.post('/', async (req, res) => {
  try {
    const { fullName, admissionNumber, email, course, phone } = req.body;

    // Check if student already exists
    const existingStudent = await Student.findOne({
      $or: [{ admissionNumber }, { email }],
    });
    if (existingStudent) {
      return res.status(400).json({ message: 'Student with this admission number or email already exists' });
    }

    const student = await Student.create({
      fullName,
      admissionNumber,
      email,
      course,
      phone,
    });

    res.status(201).json(student);
  } catch (error) {
    res.status(500).json({ message: error.message });
  }
});

// @route   GET /api/students
// @desc    Get students (supports pagination & search by admissionNumber or name)
router.get('/', async (req, res) => {
  try {
    const page = parseInt(req.query.page) || 1;
    const limit = parseInt(req.query.limit) || 20;
    const skip = (page - 1) * limit;

    const query = {};
    if (req.query.search) {
      query.$or = [
        { fullName: { $regex: req.query.search, $options: 'i' } },
        { admissionNumber: { $regex: req.query.search, $options: 'i' } },
      ];
    }

    const students = await Student.find(query)
      .sort({ createdAt: -1 })
      .skip(skip)
      .limit(limit);

    const total = await Student.countDocuments(query);

    res.json({
      students,
      total,
      page,
      pages: Math.ceil(total / limit),
    });
  } catch (error) {
    res.status(500).json({ message: error.message });
  }
});

// @route   PUT /api/students/:id
// @desc    Update student enrollment status
router.put('/:id', async (req, res) => {
  try {
    const updatedStudent = await Student.findByIdAndUpdate(
      req.params.id,
      { enrollmentStatus: req.body.enrollmentStatus },
      { new: true }
    );
    if (!updatedStudent) {
      return res.status(404).json({ message: 'Student not found' });
    }
    res.json(updatedStudent);
  } catch (error) {
    res.status(500).json({ message: error.message });
  }
});

// @route   DELETE /api/students/:id
// @desc    Delete a student record
router.delete('/:id', async (req, res) => {
  try {
    const deleted = await Student.findByIdAndDelete(req.params.id);
    if (!deleted) {
      return res.status(404).json({ message: 'Student not found' });
    }
    res.json({ message: 'Student record deleted' });
  } catch (error) {
    res.status(500).json({ message: error.message });
  }
});


module.exports = router;

