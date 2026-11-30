const mongoose = require('mongoose');

const userSchema = new mongoose.Schema(
    {
        firstName: {
            type: String,
            required: [true, 'სახელი სავალდებულოა'],
            trim: true
        },
        lastName: {
            type: String,
            required: [true, 'გვარი სავალდებულოა'],
            trim: true
        },
        age: {
            type: Number,
            required: [true, 'ასაკი სავალდებულოა'],
            validate: {
                validator: function (value) {
                    return value > 18; // ასაკი უნდა იყოს 18-ზე მეტი
                },
                message: 'ასაკი უნდა იყოს 18-ზე მეტი'
            }
        },
        position: {
            type: String,
            required: [true, 'პოზიცია სავალდებულოა'],
            trim: true
        },
        email: {
            type: String,
            required: false,
            trim: true,
            lowercase: true
        }
    },
    {
        collection: 'Users', // ზუსტად 'Users' ქოლექშენის გამოყენება
        timestamps: true // ავტომატურად ამატებს createdAt და updatedAt ველებს
    }
);

const User = mongoose.model('User', userSchema, 'Users');

module.exports = User;
