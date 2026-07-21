const express=require("express");
const Adminrouter=express.Router();
const jwt=require("jsonwebtoken");
const bcrypt=require("bcrypt");
const { JWT_SECRET, JWT_REFRESH_SECRET } = require("../config");
const { Adminmodel } = require("../models/Admin");
const {adminregisterSchema}=require("../utils/registervalidation");
const {loginschema}=require("../utils/loginvalidation");
const { adminTokenVerify } = require("../middleware/auth");
const { Staffmodel } = require("../models/Staff");
// const { verifyviatoken } = require("../middleware/auth");
const serializeAdmin = (admin) => ({
    _id: admin._id,
    name: admin.name,
    email: admin.email,
    dept: admin.dept,
    location: admin.location,
    phone: admin.phone,
    createdAt: admin.createdAt,
    updatedAt: admin.updatedAt,
});

Adminrouter.post("/register",async(req,res)=>{ 
    const parsed=adminregisterSchema.safeParse(req.body);
    if(!parsed.success){
        return res.status(400).send({msg:"Invalid input",error:parsed.error.flatten()});
    }
    let {name,email,password,dept,location}=parsed.data;
    try{
        const existingAdmin=await Adminmodel.findOne({email});
        if(existingAdmin){
            return res.status(400).send({msg:"Admin already exists"});
        }
        const passwordHash=await bcrypt.hash(password,10);
        location={city:location.city.toLowerCase().trim()};
        const admin=await Adminmodel.create({name,email,passwordHash,dept,location});
        const token=jwt.sign({adminId:admin._id},JWT_SECRET,{expiresIn:"15m"});
        const refreshToken=jwt.sign({adminId:admin._id},JWT_REFRESH_SECRET,{expiresIn:"7d"});
        admin.refreshToken = refreshToken;
        await admin.save();
        res.status(201).send({msg:"Admin registered successfully",admin:serializeAdmin(admin),token,refreshToken});
    }catch(err){
        res.status(400).send({msg:"Registration failed",error:err.message});
    }
});
Adminrouter.post("/login",async(req,res)=>{ 
    const parsed=loginschema.safeParse(req.body);
    if(!parsed.success){
        return res.status(400).send({msg:"Invalid input",error:parsed.error.flatten()});
    }
    const {email,password}=parsed.data;
    try{
        const admin=await Adminmodel.findOne({email});
        if(!admin){
            return res.status(400).send({msg:"Invalid credentials"});
        }
        const isPasswordValid=await bcrypt.compare(password,admin.passwordHash);
        if(!isPasswordValid){
            return res.status(400).send({msg:"Invalid credentials"});
        }
        const token=jwt.sign({adminId:admin._id},JWT_SECRET,{expiresIn:"15m"});
        const refreshToken=jwt.sign({adminId:admin._id},JWT_REFRESH_SECRET,{expiresIn:"7d"});
        admin.refreshToken = refreshToken;
        await admin.save();
        res.status(200).send({msg:"Login successful",admin:serializeAdmin(admin),token,refreshToken});
    }catch(err){
        res.status(500).send({msg:"Login failed",error:err.message});
    }
});
Adminrouter.get("/staff/all",adminTokenVerify,async(req,res)=>{
    try{
        const adminId=req.admin._id;
        const staffList=await Staffmodel.find({adminId:adminId}).select("-passwordHash").sort({ taskCount: 1, name: 1 });
        res.status(200).send({msg:"Staff fetched successfully",staff:staffList});
    }catch(err){
        res.status(500).send({msg:"Failed to fetch staff",error:err.message});
    }
});

Adminrouter.post("/refresh", async (req, res) => {
    const { refreshToken } = req.body;
    if (!refreshToken) {
        return res.status(401).send({ msg: "No refresh token provided" });
    }
    try {
        const decoded = jwt.verify(refreshToken, JWT_REFRESH_SECRET);
        const admin = await Adminmodel.findById(decoded.adminId);
        if (!admin || admin.refreshToken !== refreshToken) {
            return res.status(401).send({ msg: "Invalid refresh token" });
        }
        const newToken = jwt.sign({ adminId: admin._id }, JWT_SECRET, { expiresIn: "15m" });
        const newRefreshToken = jwt.sign({ adminId: admin._id }, JWT_REFRESH_SECRET, { expiresIn: "7d" });
        admin.refreshToken = newRefreshToken;
        await admin.save();
        res.status(200).send({ token: newToken, refreshToken: newRefreshToken });
    } catch (err) {
        res.status(401).send({ msg: "Invalid refresh token" });
    }
});

Adminrouter.post("/logout", async (req, res) => {
    const { refreshToken } = req.body;
    if (!refreshToken) {
        return res.status(400).send({ msg: "No refresh token provided" });
    }
    try {
        const admin = await Adminmodel.findOne({ refreshToken });
        if (admin) {
            admin.refreshToken = null;
            await admin.save();
        }
        res.status(200).send({ msg: "Logged out successfully" });
    } catch (err) {
        res.status(500).send({ msg: "Logout failed", error: err.message });
    }
});

module.exports=Adminrouter;
