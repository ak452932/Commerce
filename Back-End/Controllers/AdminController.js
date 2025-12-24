const nodemailer = require("nodemailer");
//const sendgridTransport = require("nodemailer-sendgrid-transport");
const otpGenerator = require("otp-generator");
const bcrypt = require("bcryptjs");
const User = require("../models/user");
const TeamMember = require("../models/Teammember");
const Addticket=require("../models/Addticketmodels")
const Product=require('../models/product')
const jwt=require("jsonwebtoken");
const axios = require('axios');
const { generatejwttoken } = require("../utils/authUtils");
require("dotenv").config();
const JWT_SECRET = process.env.JWT_SECRET;
//const bcrypt=require('bcrypt');



const otpStore = {};

//const DefaultEmail="akhilesh.kumar@unipartsgroup.com";

const transporter = nodemailer.createTransport({

  //   sendgridTransport({
//     auth: {
//       api_key: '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'
//     }
//   })
       host: 'smtp.gmail.com',
  port: 465, // Use 587 for TLS if preferred
  secure: true, // true for 465, false for 587
  auth: {
    user: 'akhileshkumar545232@gmail.com',       // Your Gmail address
    pass: 'eadk lser qsrl xejw'           // Gmail App Password
  }

});

// Ensure the transporter is working

// Battery reminder







// Handle user signup and send OTP
exports.signupUser = async (req, res) => {
  console.log("Received signup request:", req.body);
  try {
    const { name, email, password, confirmPassword,role } = req.body;

    if (!name || !email || !password || !confirmPassword || !role) {
      return res.status(400).json({ message: "All fields are required" });
    }

    if (password !== confirmPassword) {
      return res.status(400).json({ message: "Passwords do not match" });
    }

    const existingUser = await User.findOne({ email });
    if (existingUser) {
      return res.status(409).json({ message: "Email already registered" });
    }

    const otp = otpGenerator.generate(6, {
      upperCase: false,
      digits: true,
      specialChars: false
    });
    
//     const otp = Math.floor(100000 + Math.random() * 900000);
// console.log(otp); // e.g., 738291

    otpStore[email] = { otp, name, password,role, timestamp: Date.now() };

    // If email service is unavailable, fall back gracefully
    try {
      await transporter.sendMail({
        from: "akhileshkumar545232@gmail.com", // ✅ Use verified domain email
        to: email,
        subject: "Your OTP Code",
        html: `<p>Hi ${name},</p><p>Your OTP is <strong>${otp}</strong>. It expires in 5 minutes.
        <h3> Best Regards.</h3>
     <h3>Team Servicehub</h3>
     </p>`
      });
    } catch (emailErr) {
      console.error("Email sending failed:", emailErr);
      return res.status(500).json({ message: "Failed to send OTP email" });
    }

    console.log(otp)
    res.status(200).json({ message: "OTP sent to your email" });
  } catch (err) {
    console.error("Signup error:", err);
    res.status(500).json({ message: "Server error" });
  }
};

// Handle OTP verification and user creation
exports.verifyOtp = async (req, res) => {
  try {
    const { email, otp } = req.body;
    const record = otpStore[email];

    if (!record) {
      return res.status(404).json({ message: "No OTP record found" });
    }

    const isExpired = Date.now() - record.timestamp > 5 * 60 * 1000;
    if (isExpired) {
      delete otpStore[email];
      return res.status(400).json({ message: "OTP expired" });
    }

    if (otp !== record.otp) {
      return res.status(400).json({ message: "Invalid OTP" });
    }

    const hashedPassword = await bcrypt.hash(record.password, 10);

    const user = new User({
      name: record.name,
      email,
      password: hashedPassword,
      role:record.role,
      isVerified: true,
    });

    await user.save();
    delete otpStore[email];
    // Generate JWT token
    const token = jwt.sign(
      { userId: user._id, role: user.role },
      JWT_SECRET,
      { expiresIn: "1h" }
    );



    res.status(200).json({ message: "User registered successfully", token ,role:user.role});
  } catch (err) {
    console.error("OTP verification error:", err);
    res.status(500).json({ message: "Server error" });
  }
};


exports.loginUser = async (req, res) => {
  try {
    const { email, password } = req.body;
    console.log("Login attempt with:", User.find());

    const user = await User.findOne({ email });
    if (!user) return res.status(404).json({ message: "User not found" });

    const isMatch = await bcrypt.compare(password, user.password);
    if (!isMatch) return res.status(401).json({ message: "Invalid credentials" });

    // Generate JWT token with role and userId
    const token = jwt.sign(
      { userId: user._id, role: user.role },
      JWT_SECRET,
      { expiresIn: "1m" }
    );

    // Print token to console
    console.log("Generated JWT token:", token);



    // Remove password before sending user data
    const sanitizedUser = user.toObject();
    delete sanitizedUser.password;

     res.status(200).json({
      message: "Login successful",
      user: sanitizedUser,
      token,
    });

  } catch (err) {
    console.error("Login error:", err);
    res.status(500).json({ message: "Server error" });
  }
};

// Add a new team member
exports.addTeamMember = async (req, res) => {
  console.log("Adding team member with data:", req.body);
const { name, role, description, imageUrl } = req.body;
  const newMember = new TeamMember({ name, role, description, imageUrl });
  await newMember.save();
  res.status(201).json({ message: 'Team member added' });

}

exports.getTeamMembers = async (req, res) => {
  const members = await TeamMember.find();  
  console.log("Retrieved team members:", members);
  res.status(200).json(members);
}
exports.forgotPassword = async (req, res) => {
  const { email } = req.body;
  console.log("Forgot password request for:", email);

  try {
    const user = await User.findOne({ email });
    if (!user) {
      return res.status(404).json({ message: "User not found" });
    }
    const otp = otpGenerator.generate(6, {
      upperCase: false,
      digits: true,
      specialChars: false
    });

    otpStore[email] = { otp, timestamp: Date.now() };
    console.log("Generated OTP:", otp);
    await transporter.sendMail({
      from: "akhileshkumar545232@gmail.com", // ✅ Use verified domain email
      to: email,
      subject: "Password Reset OTP",
      html: `<p>Your OTP for password reset is <strong>${otp}</strong>. It
expires in 5 minutes.
     <h3> Best Regards.</h3>
     <h3>Team Servicehub</h3>

</p>`
    });
    res.status(200).json({ message: "OTP sent to your email" });
  } catch (err) {
    console.error("Forgot password error:", err);
    res.status(500).json({ message: "Server error" });
  }
}
exports.resetPassword = async (req, res) => {
  const { email, otp, newPassword } = req.body;
  console.log("Reset password request for:", email);

  try {
    const record = otpStore[email];
    if (!record) {
      return res.status(404).json({ message: "No OTP record found" });
    }

    const isExpired = Date.now() - record.timestamp > 5 * 60 * 1000;
    if (isExpired) {
      delete otpStore[email];
      return res.status(400).json({ message: "OTP expired" });
    }

    if (otp !== record.otp) {
      return res.status(400).json({ message: "Invalid OTP" });
    }

    const hashedPassword = await bcrypt.hash(newPassword, 10);
    await User.updateOne({ email }, { password: hashedPassword });
    delete otpStore[email];

    res.status(200).json({ message: "Password reset successful" });
  } catch (err) {
    console.error("Reset password error:", err);
    res.status(500).json({ message: "Server error" });
  }
}

exports.addProduct = async (req, res) => {
  const { name, description, price, imageUrl } = req.body;
  console.log("Adding product with data:", req.body);

  try {
    const newProduct = new Product({ name, description, price, imageUrl });
    await newProduct.save();
    res.status(201).json({ message: "Product added successfully" });
  } catch (err) {
    console.error("Add product error:", err);
    res.status(500).json({ message: "Server error" });
  }
}
exports.getProducts = async (req, res) => {
  try {
    const products = await Product.find();
    res.status(200).json(products);
  } catch (err) {
    console.error("Get products error:", err);
    res.status(500).json({ message: "Server error" });
  }
}

exports.deleteproduct=async(req,res)=>{
try {
    console.log('Received ID:', req.params.id); // 👈 This should show in terminal
    const { id } = req.params;

    // Optional: check if id is defined
    if (!id) {
      return res.status(400).json({ error: 'No ID received in request params.' });
    }

    await Product.findByIdAndDelete(id);
    res.json({ success: true, message: 'Product deleted.' });
  } catch (err) {
    console.error('Delete error:', err.message);
    res.status(500).json({ error: 'Deletion failed.' });
  }
}
exports.updateProduct = async (req, res) => {
  try {
    const { id } = req.params;

    const { name, amount, description, imageUrl } = req.body;

    const updated = await Product.findByIdAndUpdate(
      id,
      { name, amount, description, imageUrl },
      { new: true }
    );

    console.log('i am updated',updated);
    res.json(updated);
  } catch (err) {
    res.status(500).json({ error: 'Update failed.' });
  }
};
exports.addbulkProduct = async (req, res) => {
  try {
    const { products } = req.body;

    // Validate input
    if (!Array.isArray(products) || products.length === 0) {
      return res.status(400).json({ error: 'No products found in request' });
    }

    const errors = [];
    const cleanProducts = [];

    for (let i = 0; i < products.length; i++) {
      const prod = products[i];
      if (!prod.name || !prod.amount) {
        errors.push(`Missing name/amount in product at index ${i}`);
        continue;
      }

      // Check if product with same name already exists
      const existing = await Product.findOne({ name: prod.name });
      if (existing) {
        errors.push(`Duplicate product name at index ${i}: "${prod.name}"`);
        continue;
      }

      cleanProducts.push(prod);
    }

    if (errors.length) {
      return res.status(422).json({ errors });
    }

    // Save only non-duplicates
    const savedProducts = await Product.insertMany(cleanProducts);
    console.log('Bulk upload:', savedProducts.length, 'products');

    res.status(200).json({ message: 'Bulk products added successfully' });

  } catch (err) {
    console.error('Bulk add error:', err);
    res.status(500).json({ error: 'Server error' });
  }
};

// admin Dashboard.
 exports.getAllUsers=async(req,res)=>{
  try {
    const users = await User.find();
    res.status(200).json(users);
    console.log("Hello i am admin users",users);
    //res.status(200).json(users);
  } catch (err) {
    console.error("Get users error:", err);
    res.status(500).json({ message: "Server error" });
  }

}

exports.updateUserRole=async(req,res)=>{
  try {
    const { id } = req.params;
    const { role } = req.body;
    const updatedUser = await User.findByIdAndUpdate(
      id,
      { role },
      { new: true }
    );
    res.json(updatedUser);
  } catch (err) {
    res.status(500).json({ error: 'Update failed.' });
  }
}
exports.deleteUser=async(req,res)=>{
  try {
    const { id } = req.params;
    await User.findByIdAndDelete(id);
    res.json({ success: true, message: 'User deleted.' });
  } catch (err) {
    console.error('Delete error:', err.message);
    res.status(500).json({ error: 'Deletion failed.' });
  }
}

// Add Admin user

exports.createUserByAdmin=async(req,res)=>{
  try { 
    console.log("checking",req.body);
    const { name, email, password, role } = req.body;
    const hashedPassword = await bcrypt.hash(password, 10);

    // Check if user with the same email already exists
    const existingUser = await User.findOne({ email });
    if (existingUser) {
      return res.status(409).json({ message: "Email already registered" });
    }

    const newUser = new User({ name, email, password: hashedPassword, role });
    if (role === "admin") {
      
      newUser.isVerified = true; // ✅ Always verify admin users
    }
    else {
      newUser.isVerified = false; // ✅ Always verify admin users
    }   
    // Save the new user to the database
    await newUser.save();
    res.status(201).json({ message: "User created successfully" });
  } catch (err) {
    console.error("Create user error:", err);
    res.status(500).json({ message: "Server error" });
  }

}
exports.getUser=async(req,res)=>{
  // getall userfrom data base
  try {
    const users = await User.find(); // Fetch all users
    console.log("Fetched users:", users); // Log the fetched users for debugging
    res.status(200).json(users);
  } catch (error) {
    res.status(500).json({ message: 'Error fetching users', error });
  }



}

exports.addticket=async(req,res)=>{
  const ticket=req.body;
  
}

// exports.getAdjustmentOrders=async(req,res)=>{
//   try {
//     const response = await axios.get(
//       'https://mingle-ionapi.eu1.inforcloudsuite.com/N3UU2SQMPN6AHMKY_TST/LN/c4ws/services/AdjustmentOrder_Uni',
//       {
//         headers: {
//           'Content-Type': 'application/xml',
//           'Authorization': `Bearer eyJraWQiOiJrZzpjZDU0MzcxOC04ZWJlLTQ1NWItOTdhMy05MWJhYmI0MTk3ODYiLCJhbGciOiJSUzI1NiJ9.eyJUZW5hbnQiOiJOM1VVMlNRTVBONkFITUtZX1RTVCIsIklkZW50aXR5MiI6IjM1MjRkYTYxLWI1MGEtNDNhNi04YTM1LWM3MzEyMjY0MzY1ZCIsIlNTT1Nlc3Npb25JRCI6Ik4zVVUyU1FNUE42QUhNS1lfVFNUfjA1MTRkMjc1LTRlN2EtNDA2NS1hMGJhLTMyM2FlNmRmNmE5YyIsIklGU0F1dGhlbnRpY2F0aW9uTW9kZSI6IkNMT1VEX0lERU5USVRJRVMiLCJFbmZvcmNlU2NvcGVzRm9yQ2xpZW50IjoiMCIsImdyYW50X2lkIjoiNmVmY2I2ODQtZThkMC00MmRmLWFkYzYtYzhhY2Q3MWE3ZjRmIiwiSW5mb3JTVFNJc3N1ZWRUeXBlIjoiQVMiLCJjbGllbnRfaWQiOiJpbmZvcn5xZHhTSHltcU5YTnpxZktTV0RvSHNpU1RfeGhNUENHNnEwa0VjMlR3a2ZNX09JREMiLCJqdGkiOiI2OWE4N2QyOS1jMzRhLTQ3MDktOTVjMi1mYTAzMDA4NmQwMWQiLCJpYXQiOjE3NjU3OTQyOTksIm5iZiI6MTc2NTc5NDI5OSwiZXhwIjoxNzY1ODAxNDk5LCJpc3MiOiJodHRwczovL21pbmdsZS1zc28uZXUxLmluZm9yY2xvdWRzdWl0ZS5jb206NDQzIiwiYXVkIjoiaHR0cHM6Ly9taW5nbGUtaW9uYXBpLmV1MS5pbmZvcmNsb3Vkc3VpdGUuY29tIn0.SqkK6lktfPG3WkUwYB9I22_nVDlfnXH7Yg0AVc-kOve17WK4xnwPmgVq6B4KOs66gDMhLeLxZHo0imI25NDSvNDTy-MEI-fU0OHzKJE9Lts5r53PqUv_jYUWlBO7KttUQ0WaMpMBylKfmLQhc-npqliGn4zJ2DGc2Y4oN0sRUbtMRydH0S6Skk2wLkSMBjvkwa1z4t8feAr_-5lsbCdt88SU2JepJP1bM1QWjGahrvIYlk50DcCziJF4Ogb09mU1ehngLS4L6Z0ivOMksNfEaUAvStBNw8mMkWF2XHOJ_FTDIJjI35MPBnrWpo6QWimbZr6KtFL748c6vjetuO0Few` // store token securely
//         }
//       }
//     );
//     console.log("this xms",response.data);
//     res.send(response.data); // forward XML back to frontend
//   } catch (err) {
//     console.error(err.response?.data || err.message);
//     res.status(500).send('Error fetching XML');
//   }
// };



