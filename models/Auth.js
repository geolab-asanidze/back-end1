const mongoose = require('mongoose');
const bcrypt = require('bcryptjs');

const authSchema = new mongoose.Schema(
    {
        firstName: {
            type: String,
            trim: true
        },
        lastName: {
            type: String,
            trim: true
        },
        email: {
            type: String,
            required: [true, 'ელ-ფოსტა სავალდებულოა'],
            unique: true,
            trim: true,
            lowercase: true,
            match: [/^\S+@\S+\.\S+$/, 'გთხოვთ მიუთითოთ ვალიდური ელ-ფოსტა']
        },
        password: {
            type: String,
            required: [true, 'პაროლი სავალდებულოა'],
            minlength: [6, 'პაროლი უნდა შეიცავდეს მინიმუმ 6 სიმბოლოს'],
            select: false // სტანდარტული query-ებისას პაროლის ჰეში არ დაბრუნდება
        },
        role: {
            type: String,
            enum: {
                values: ['user', 'admin'],
                message: 'როლი უნდა იყოს user ან admin'
            },
            default: 'user',
            trim: true,
            lowercase: true
        }
    },
    {
        collection: 'Auth', // ზუსტად 'Auth' ქოლექშენის გამოყენება
        timestamps: true,
        toJSON: {
            transform: (_doc, ret) => {
                delete ret.password;
                delete ret.__v;
                return ret;
            }
        }
    }
);

// პაროლის ავტომატური დაჰეშვა შენახვამდე (მხოლოდ მაშინ, თუ პაროლი შეიცვალა)
authSchema.pre('save', async function () {
    if (!this.isModified('password')) return;
    const salt = await bcrypt.genSalt(12);
    this.password = await bcrypt.hash(this.password, salt);
});

// შეყვანილი პაროლის შედარება ბაზაში შენახულ ჰეშთან
authSchema.methods.comparePassword = async function (candidatePassword) {
    return bcrypt.compare(candidatePassword, this.password);
};

const Auth = mongoose.model('Auth', authSchema, 'Auth');

module.exports = Auth;
