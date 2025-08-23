import express from 'express';
import mongoose from 'mongoose';
import cors from 'cors';
import helmet from 'helmet';
import morgan from 'morgan';
import urlRouter from './routes/urlRoutes.js';


const app = express();


// Middlewares
app.use(helmet());
app.use(cors());
app.use(express.json());
app.use(morgan('dev'));


// Health check
app.get('/health', (req, res) => {
res.json({ ok: true, ts: new Date().toISOString() });
});


// Routes
app.use('/', urlRouter);


// Replace this with your own MongoDB Atlas URI
const MONGO_URI = 'mongodb+srv://barikron9:RonA71312@cluster0.6vasrko.mongodb.net/?retryWrites=true&w=majority&appName=Cluster0';
const PORT = 5000;


try {
await mongoose.connect(MONGO_URI, {
serverSelectionTimeoutMS: 10000,
});
console.log('MongoDB connected');
app.listen(PORT, () => console.log(`Server running on port ${PORT}`));
} catch (err) {
console.error('MongoDB connection error:', err.message);
process.exit(1);
}