const express = require('express');
const router = express.Router();
const Student = require('../models/students');
const AdmissionCounter = require('../models/admissionCounter');

const ALLOWED_STATUSES = ['Active', 'Graduated', 'Deferred', 'Suspended'];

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

// Allocate numbers through a database counter so simultaneous applications get unique numbers.
async function generateNextAdmissionNumber() {
  const currentYear = new Date().getFullYear();
  const prefix = `RIAS/${currentYear}/`;
  let counter = await AdmissionCounter.findById(currentYear);

  if (!counter) {
    const existingStudents = await Student.find({
      admissionNumber: { $regex: `^${prefix}` },
    }).select('admissionNumber').lean();
    const highestSequence = existingStudents.reduce((highest, student) => {
      const match = student.admissionNumber.match(/^RIAS\/\d{4}\/(\d+)$/);
      return match ? Math.max(highest, Number(match[1])) : highest;
    }, 0);

    try {
      await AdmissionCounter.create({ _id: currentYear, sequence: highestSequence });
    } catch (error) {
      if (error.code !== 11000) {
        throw error;
      }
    }
  }

  const updatedCounter = await AdmissionCounter.findByIdAndUpdate(
    currentYear,
    { $inc: { sequence: 1 } },
    { new: true }
  );

  return `${prefix}${String(updatedCounter.sequence).padStart(3, '0')}`;
}

// @route   POST /api/students
// @desc    Register a new student with an auto-allocated admission number
router.post('/', async (req, res) => {
  try {
    const { fullName, email, course, phone } = req.body;
    const normalizedEmail = email?.trim().toLowerCase();

    const existingStudent = await Student.findOne({ email: normalizedEmail });
    if (existingStudent) {
      return res.status(400).json({
        message: `This email is already registered under admission number ${existingStudent.admissionNumber}`,
      });
    }

    const admissionNumber = await generateNextAdmissionNumber();

    const student = await Student.create({
      fullName,
      admissionNumber,
      email: normalizedEmail,
      course,
      phone,
    });

    res.status(201).json(student);
  } catch (error) {
    if (error.code === 11000) {
      return res.status(409).json({ message: 'A student with this email is already registered' });
    }
    res.status(500).json({ message: error.message });
  }
});

module.exports = router;
