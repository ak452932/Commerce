const express = require('express');
const connectDB = require('./db/connectdb');
const studentRoutes = require('./routes/test');
const nodemailer=require('nodemailer');
const bodyParser = require('body-parser');
const otpgenerator = require('otp-generator');
const app = express();
const cors = require('cors');
app.use(cors());
const PORT = process.env.PORT || 8000;
app.use(bodyParser.json());
//app.use(express.json());




app.use(express.urlencoded({ extended: true }));
const DATABASE_URL = 'mongodb+srv://ak452932:dtsQGKsqofJpPUBA@cluster0.64ixf.mongodb.net/?retryWrites=true&w=majority&appName=Cluster0';
//mongodb+srv://username:my@pass@cluster.mongodb.net/db
// Middleware to parse JSON requests



connectDB(DATABASE_URL)
app.use(express.json());


app.use('/', studentRoutes);

app.listen(PORT, () => {
    console.log(`Server is running on http://localhost:${PORT}`);
});