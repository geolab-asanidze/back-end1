require('dotenv').config();
const express = require('express');
const cors = require('cors');
const mongoose = require('mongoose');
const User = require('./models/User');
const authRoutes = require('./routes/auth');
const todoRoutes = require('./routes/todos');
const authenticateToken = require('./middleware/auth');

const app = express();
const port = process.env.PORT || 3001;

// MongoDB-სთან დაკავშირება (Portfolio ბაზა)
const mongoURI = process.env.MONGODB_URI;

if (mongoURI) {
    mongoose.connect(mongoURI, {
        dbName: 'Portfolio'
    })
        .then(() => console.log('MongoDB (Portfolio ბაზასთან) კავშირი წარმატებით დამყარდა'))
        .catch(err => console.error('MongoDB-სთან დაკავშირების შეცდომა:', err));
} else {
    console.log('გაფრთხილება: MONGODB_URI არ არის მითითებული .env ფაილში');
}

const allowedOrigins = process.env.ALLOWED_ORIGINS
    ? process.env.ALLOWED_ORIGINS.split(',').map(origin => origin.trim())
    : ['http://localhost:5173'];

app.use(cors({
    origin: allowedOrigins
}));

app.use(express.json());

// ლოგირების middleware (უნდა იყოს როუტებამდე, რომ ყველა რექვესთზე იმუშაოს)
app.use((req, res, next) => {
    const time = new Date().toISOString();
    console.log(`[${time}] ${req.method} ${req.originalUrl}`);
    next();
});

// ავტორიზაციისა და რეგისტრაციის როუტები
app.use('/api/auth', authRoutes);

// Todo ამოცანების როუტები (Gemini ინტეგრაციით)
app.use('/api/todos', todoRoutes);

// ავტორიზაციის გარდი: /api/users მეთოდებზე წვდომა მხოლოდ დალოგინებულ მომხმარებლებს
app.use('/api/users', authenticateToken);

// 1. ყველა იუზერის წამოღება (მაქსიმუმ 20 იუზერი ერთ ჯერზე)
app.get('/api/users', async (req, res) => {
    try {
        const page = parseInt(req.query.page) || 1;
        const requestedLimit = parseInt(req.query.limit) || 20;
        // ერთ ჯერზე მაქსიმუმ 20 იუზერი
        const limit = Math.min(Math.max(requestedLimit, 1), 20);
        const skip = (page - 1) * limit;

        const users = await User.find().skip(skip).limit(limit);
        res.status(200).json(users);
    } catch (error) {
        res.status(500).json({ message: "სერვერის შეცდომა", error: error.message });
    }
});

// 2. კონკრეტული იუზერის წამოღება ID-ის მიხედვით
app.get('/api/users/:id', async (req, res) => {
    try {
        const { id } = req.params;

        // შემოწმება: არის თუ არა ვალიდური MongoDB ObjectId
        if (!mongoose.Types.ObjectId.isValid(id)) {
            return res.status(400).json({ message: "არასწორი ID ფორმატი" });
        }

        const user = await User.findById(id);

        if (!user) {
            return res.status(404).json({ message: "მომხმარებელი ვერ მოიძებნა" });
        }

        res.status(200).json(user);
    } catch (error) {
        res.status(500).json({ message: "სერვერის შეცდომა", error: error.message });
    }
});



// 3. ახალი მომხმარებლის შექმნა (POST)
app.post('/api/users', async (req, res) => {
    try {
        const { firstName, lastName, age, position, email, name } = req.body;

        const newUser = new User({
            firstName: firstName || name,
            lastName,
            age: Number(age),
            position,
            email
        });

        const savedUser = await newUser.save();
        res.status(201).json(savedUser);
    } catch (error) {
        if (error.name === 'ValidationError') {
            return res.status(400).json({ message: error.message });
        }
        res.status(500).json({ message: "სერვერის შეცდომა", error: error.message });
    }
});

// 4. მომხმარებლის განახლება (PUT) ID-ის მიხედვით
app.put('/api/users/:id', async (req, res) => {
    try {
        const { id } = req.params;

        // შემოწმება: არის თუ არა ვალიდური MongoDB ObjectId
        if (!mongoose.Types.ObjectId.isValid(id)) {
            return res.status(400).json({ message: "არასწორი ID ფორმატი" });
        }

        const { firstName, lastName, age, position, email, name } = req.body;

        const updatedUser = await User.findByIdAndUpdate(
            id,
            {
                firstName: firstName || name,
                lastName,
                age: age !== undefined ? Number(age) : undefined,
                position,
                email
            },
            {
                new: true, // აბრუნებს უკვე განახლებულ ობიექტს
                runValidators: true // უზრუნველყოფს სქემის ვალიდაციების გაშვებას (მაგ. ასაკი > 18)
            }
        );

        if (!updatedUser) {
            return res.status(404).json({ message: "მომხმარებელი ვერ მოიძებნა" });
        }

        res.status(200).json(updatedUser);
    } catch (error) {
        if (error.name === 'ValidationError') {
            return res.status(400).json({ message: error.message });
        }
        res.status(500).json({ message: "სერვერის შეცდომა", error: error.message });
    }
});

// 5. მომხმარებლის წაშლა ID-ის მიხედვით
app.delete('/api/users/:id', async (req, res) => {
    try {
        const { id } = req.params;

        // შემოწმება: არის თუ არა ვალიდური MongoDB ObjectId
        if (!mongoose.Types.ObjectId.isValid(id)) {
            return res.status(400).json({ message: "არასწორი ID ფორმატი" });
        }

        const deletedUser = await User.findByIdAndDelete(id);

        if (!deletedUser) {
            return res.status(404).json({ message: "მომხმარებელი ვერ მოიძებნა" });
        }

        res.status(200).json({
            message: "მომხმარებელი წარმატებით წაიშალა",
            user: deletedUser
        });
    } catch (error) {
        res.status(500).json({ message: "სერვერის შეცდომა", error: error.message });
    }
});

app.listen(port, () => {
    console.log(`Example app listening on port ${port}`)
})
