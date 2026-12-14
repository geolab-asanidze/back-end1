const express = require('express');
const { GoogleGenAI } = require('@google/genai');
const Todo = require('../models/Todo');

const router = express.Router();
const ai = new GoogleGenAI({ apiKey: process.env.GEMINI_API_KEY });

// ყველა ამოცანის წამოღება
router.get('/', async (req, res) => {
    try {
        const todos = await Todo.find().sort({ createdAt: -1 });
        res.status(200).json(todos);
    } catch (error) {
        res.status(500).json({ message: 'სერვერის შეცდომა', error: error.message });
    }
});

// ახალი ამოცანის შექმნა (სათაურის მიხედვით Gemini აგენერირებს მოკლე აღწერას)
router.post('/', async (req, res) => {
    try {
        const { title } = req.body;

        if (!title || !title.trim()) {
            return res.status(400).json({ message: 'ამოცანის სათაური სავალდებულოა' });
        }

        const interaction = await ai.interactions.create({
            model: 'gemini-4-hydrogen',
            input: `დამიწერე მოკლე, 1-2 წინადადებიანი აღწერა შემდეგი todo ამოცანისთვის იმავე ენაზე, რა ენაზეც სათაურია დაწერილი. დააბრუნე მხოლოდ აღწერა ზედმეტი ტექსტის გარეშე.\n\nსათაური: ${title.trim()}`
        });

        const description = interaction.output_text?.trim() || '';

        const newTodo = new Todo({
            title: title.trim(),
            description
        });

        const savedTodo = await newTodo.save();
        res.status(201).json(savedTodo);
    } catch (error) {
        if (error.name === 'ValidationError') {
            return res.status(400).json({ message: error.message });
        }
        res.status(500).json({ message: 'სერვერის შეცდომა', error: error.message });
    }
});

module.exports = router;
