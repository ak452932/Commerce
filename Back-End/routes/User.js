const express = require("express");
const router = express.Router();
const controller = require("../Controllers/AdminController");
const jobController = require("../Controllers/jobController");


router.post("/signup", controller.signupUser);
router.post("/verify-otp", controller.verifyOtp);
router.post("/login", controller.loginUser);

// Team Member Routes
router.post("/add-team-member", controller.addTeamMember);
router.get("/team-members", controller.getTeamMembers);
router.post("/forgot-password", controller.forgotPassword);
router.post("/reset-password", controller.resetPassword);


router.get('/fetch', jobController.fetchJobs);   // Fetch & update jobs

router.get("/job", jobController.getJobs); // Get all jobs
//router.get('/all', jobController.getAllJobs); 

// add product
router.post("/add-product", controller.addProduct);

// add bulk product using csv file
router.post("/add-products-bulk", controller.addbulkProduct);

router.get("/products", controller.getProducts);

/// Delete a product by ID
router.delete("/:id", controller.deleteproduct);
router.put("/:id", controller.updateProduct);
//router.put("/:id", controller.updateProduct);

//router.put("/:id",controller.updateUser); // ✅ not undefined

module.exports = router;