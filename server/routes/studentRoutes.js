const express = require('express');
const router = express.Router();
const Student = require('../models/students');

const ALLOWED_STATUSES = ['Active', 'Graduated', 'Deferred', 'Suspended'];

router.post('/', async (req, res) => {
  try {
    const { fullName, admissionNumber, email, course, phone } = req.body;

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

router.get('/', async (req, res) => {
  try {
    const page = parseInt(req.query.page, 10) || 1;
    const limit = parseInt(req.query.limit, 10) || 20;
    const skip = (page - 1) * limit;

    const query = {};
    if (req.query.search) {
      query.$or = [
        { fullName: { $regex: req.query.search, $options: 'i' } },
        { admissionNumber: { $regex: req.query.search, $options: 'i' } },
        { course: { $regex: req.query.search, $options: 'i' } },
      ];
    }

    const students = await Student.find(query)
      .sort({ createdAt: -1 })
      .skip(skip)
      .limit(limit);

    const total = await Student.countDocuments(query);

    res.json({ students, total, page, pages: Math.ceil(total / limit) });
  } catch (error) {
    res.status(500).json({ message: error.message });
  }
});

router.put('/:id', async (req, res) => {
  try {
    const { enrollmentStatus } = req.body;
    if (!ALLOWED_STATUSES.includes(enrollmentStatus)) {
      return res.status(400).json({ message: 'Invalid enrollment status' });
    }

    const updatedStudent = await Student.findByIdAndUpdate(
      req.params.id,
      { enrollmentStatus },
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
