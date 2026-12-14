const mongoose = require('mongoose');

const todoSchema = new mongoose.Schema(
    {
        title: {
            type: String,
            required: [true, 'ამოცანის სათაური სავალდებულოა'],
            trim: true
        },
        description: {
            type: String,
            required: true,
            trim: true
        },
        completed: {
            type: Boolean,
            default: false
        }
    },
    {
        collection: 'Todos',
        timestamps: true
    }
);

const Todo = mongoose.model('Todo', todoSchema, 'Todos');

module.exports = Todo;
