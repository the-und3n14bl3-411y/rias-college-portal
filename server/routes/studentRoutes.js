const express = require('express');
const router = express.Router();
const Student = require('../models/students');

const escapeRegex = (value) => value.replace(/[.*+?^${}()|[\]\\]/g, '\\$&');

// @route   POST /api/students
// @desc    Register a new student
router.post('/', async (req, res) => {
  try {
    const { fullName, admissionNumber, email, course, phone } = req.body;

    if (![fullName, admissionNumber, email, course].every((value) => typeof value === 'string' && value.trim())) {
      return res.status(400).json({ message: 'Full name, admission number, email, and course are required.' });
    }
    if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email.trim())) {
      return res.status(400).json({ message: 'Enter a valid email address.' });
    }
    if (
      fullName.trim().length > 120
      || admissionNumber.trim().length > 40
      || email.trim().length > 254
      || course.trim().length > 120
      || (phone !== undefined && typeof phone !== 'string')
      || (typeof phone === 'string' && phone.trim().length > 30)
    ) {
      return res.status(400).json({ message: 'One or more student fields exceed the allowed length.' });
    }

    const normalizedEmail = email.trim().toLowerCase();
    const normalizedAdmissionNumber = admissionNumber.trim();

    // Check if student already exists
    const existingStudent = await Student.findOne({
      $or: [{ admissionNumber: normalizedAdmissionNumber }, { email: normalizedEmail }],
    });
    if (existingStudent) {
      return res.status(409).json({ message: 'A student with this admission number or email already exists.' });
    }

    const student = await Student.create({
      fullName: fullName.trim(),
      admissionNumber: normalizedAdmissionNumber,
      email: normalizedEmail,
      course: course.trim(),
      phone: typeof phone === 'string' ? phone.trim() : '',
    });

    res.status(201).json({ message: 'Student registered.' });
  } catch (error) {
    if (error.code === 11000) {
      return res.status(409).json({ message: 'A student with this admission number or email already exists.' });
    }
    if (error.name === 'ValidationError') {
      return res.status(400).json({ message: error.message });
    }
    console.error('Student registration failed:', { name: error.name, code: error.code });
    res.status(500).json({ message: 'Unable to register student.' });
  }
});

// @route   GET /api/students
// @desc    Get students (supports pagination & search by admissionNumber or name)
router.get('/', async (req, res) => {
  try {
    const requestedPage = Number.parseInt(req.query.page, 10) || 1;
    if (!Number.isSafeInteger(requestedPage)) {
      return res.status(400).json({ message: 'Page number is invalid.' });
    }
    const page = Math.max(requestedPage, 1);
    const limit = Math.min(Math.max(Number.parseInt(req.query.limit, 10) || 20, 1), 100);
    const skip = (page - 1) * limit;

    const query = {};
    if (req.query.search) {
      const search = escapeRegex(String(req.query.search).trim());
      if (search.length > 120) {
        return res.status(400).json({ message: 'Search text must be 120 characters or fewer.' });
      }
      query.$or = [
        { fullName: { $regex: search, $options: 'i' } },
        { admissionNumber: { $regex: search, $options: 'i' } },
      ];
    }

    const students = await Student.find(query)
      .select('fullName admissionNumber course enrollmentStatus -_id -__v')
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
    console.error('Student directory request failed:', { name: error.name, code: error.code });
    res.status(500).json({ message: 'Unable to load student records.' });
  }
});

module.exports = router;
