const express = require('express');
const jwt = require('jsonwebtoken');
const Auth = require('../models/Auth');
const authenticateToken = require('../middleware/auth');

const router = express.Router();

/**
 * ქმნის ხელმოწერილ JWT ტოკენს ავტორიზებული მომხმარებლისთვის.
 */
function signToken(user) {
    const jwtSecret = process.env.JWT_SECRET;
    if (!jwtSecret) {
        throw new Error('JWT_SECRET არ არის მითითებული .env ფაილში');
    }

    return jwt.sign(
        {
            id: user._id,
            email: user.email,
            role: user.role
        },
        jwtSecret,
        { expiresIn: process.env.JWT_EXPIRES_IN || '7d' }
    );
}

// 1. მომხმარებლის რეგისტრაცია: POST /api/auth/register
router.post('/register', async (req, res) => {
    try {
        const { firstName, lastName, name, email, password, role } = req.body;

        if (typeof email !== 'string' || typeof password !== 'string' || !email.trim() || !password) {
            return res.status(400).json({ message: 'ელ-ფოსტა და პაროლი სავალდებულოა' });
        }

        if (password.length < 6) {
            return res.status(400).json({ message: 'პაროლი უნდა შეიცავდეს მინიმუმ 6 სიმბოლოს' });
        }

        if (Buffer.byteLength(password, 'utf8') > 72) {
            return res.status(400).json({ message: 'პაროლი არ უნდა აღემატებოდეს 72 ბაიტს' });
        }

        const normalizedEmail = email.trim().toLowerCase();
        const existingUser = await Auth.findOne({ email: normalizedEmail });

        if (existingUser) {
            return res.status(409).json({ message: 'მომხმარებელი ამ ელ-ფოსტით უკვე რეგისტრირებულია' });
        }

        const newUser = new Auth({
            firstName: firstName || name,
            lastName,
            email: normalizedEmail,
            password,
            ...(role ? { role } : {})
        });

        const savedUser = await newUser.save();
        const token = signToken(savedUser);

        res.status(201).json({
            message: 'რეგისტრაცია წარმატებით დასრულდა',
            token,
            user: savedUser
        });
    } catch (error) {
        if (error.name === 'ValidationError') {
            return res.status(400).json({ message: error.message });
        }
        if (error.code === 11000) {
            return res.status(409).json({ message: 'მომხმარებელი ამ ელ-ფოსტით უკვე რეგისტრირებულია' });
        }
        res.status(500).json({ message: 'სერვერის შეცდომა', error: error.message });
    }
});

// 2. მომხმარებლის ავტორიზაცია (Login): POST /api/auth/login
router.post('/login', async (req, res) => {
    try {
        const { email, password } = req.body;

        if (typeof email !== 'string' || typeof password !== 'string' || !email.trim() || !password) {
            return res.status(400).json({ message: 'ელ-ფოსტა და პაროლი სავალდებულოა' });
        }

        const normalizedEmail = email.trim().toLowerCase();
        const user = await Auth.findOne({ email: normalizedEmail }).select('+password');

        if (!user || !(await user.comparePassword(password))) {
            return res.status(401).json({ message: 'არასწორი ელ-ფოსტა ან პაროლი' });
        }

        const token = signToken(user);

        res.status(200).json({
            message: 'ავტორიზაცია წარმატებით შესრულდა',
            token,
            user
        });
    } catch (error) {
        res.status(500).json({ message: 'სერვერის შეცდომა', error: error.message });
    }
});

// 3. ავტორიზებული მომხმარებლის პროფილის მიღება: GET /api/auth/me
router.get('/me', authenticateToken, async (req, res) => {
    try {
        const user = await Auth.findById(req.user.id);

        if (!user) {
            return res.status(404).json({ message: 'მომხმარებელი ვერ მოიძებნა' });
        }

        res.status(200).json({ user });
    } catch (error) {
        res.status(500).json({ message: 'სერვერის შეცდომა', error: error.message });
    }
});

module.exports = router;
