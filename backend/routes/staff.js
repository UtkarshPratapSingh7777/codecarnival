const express=require("express");
const Staffrouter=express.Router();
const jwt=require("jsonwebtoken");
const bcrypt=require("bcrypt");
const { JWT_SECRET, JWT_REFRESH_SECRET } = require("../config");
const { Staffmodel }  = require("../models/Staff");
const {Adminmodel}=require("../models/Admin");
const {staffregisterSchema}=require("../utils/registervalidation");
const {loginschema}=require("../utils/loginvalidation");
// const { verifyviatoken } = require("../middleware/auth");
// const Stafftokenverify=require("./complaint").Stafftokenverify;
const serializeStaff = (staff) => ({
    _id: staff._id,
    name: staff.name,
    email: staff.email,
    dept: staff.dept,
    location: staff.location,
    phone: staff.phone,
    adminId: staff.adminId,
    taskCount: staff.taskCount,
    createdAt: staff.createdAt,
    updatedAt: staff.updatedAt,
});

Staffrouter.post("/register",async(req,res)=>{ 
    const parsed=staffregisterSchema.safeParse(req.body);
    if(!parsed.success){
        return res.status(400).send({msg:"Invalid input",error:parsed.error.flatten()});
    }
    const {name,email,password,dept}=parsed.data;
    const location={city:parsed.data.location.city.toLowerCase().trim()};
    try{
        const existingStaff=await Staffmodel.findOne({email});
        if(existingStaff){
            return res.status(400).send({msg:"Staff already exists"});
        }
        const admin=await Adminmodel.findOne({dept:dept,"location.city":location.city});
        if(!admin){
            return res.status(400).send({msg:"No admin found for this department and city. Ask an admin to register first."});
        }

        const passwordHash=await bcrypt.hash(password,10);
        const Staff=new Staffmodel({name,email,passwordHash,dept,location,adminId:admin._id,taskCount:0});
        const token=jwt.sign({StaffId:Staff._id},JWT_SECRET,{expiresIn:"15m"});
        const refreshToken=jwt.sign({StaffId:Staff._id},JWT_REFRESH_SECRET,{expiresIn:"7d"});
        Staff.refreshToken = refreshToken;
        await Staff.save();
        res.status(201).send({msg:"Staff registered successfully",Staff:serializeStaff(Staff),token,refreshToken});
    }catch(err){
        res.status(400).send({msg:"Registration failed",error:err.message});
    }
});
Staffrouter.post("/login",async(req,res)=>{ 
    const parsed=loginschema.safeParse(req.body);    
    if(!parsed.success){
        return res.status(400).send({msg:"Invalid input",error:parsed.error.flatten()});
    }
    const {email,password}=parsed.data;
    try{
        const Staff=await Staffmodel.findOne({email});
        if(!Staff){
            return res.status(400).send({msg:"Invalid credentials"});
        }
        const isPasswordValid=await bcrypt.compare(password,Staff.passwordHash);
        if(!isPasswordValid){
            return res.status(400).send({msg:"Invalid credentials"});
        }
        const token=jwt.sign({StaffId:Staff._id},JWT_SECRET,{expiresIn:"15m"});
        const refreshToken=jwt.sign({StaffId:Staff._id},JWT_REFRESH_SECRET,{expiresIn:"7d"});
        Staff.refreshToken = refreshToken;
        await Staff.save();
        res.status(200).send({msg:"Login successful",Staff:serializeStaff(Staff),token,refreshToken});
    }catch(err){
        res.status(500).send({msg:"Login failed",error:err.message});
    }
});

Staffrouter.post("/refresh", async (req, res) => {
    const { refreshToken } = req.body;
    if (!refreshToken) {
        return res.status(401).send({ msg: "No refresh token provided" });
    }
    try {
        const decoded = jwt.verify(refreshToken, JWT_REFRESH_SECRET);
        const staff = await Staffmodel.findById(decoded.StaffId);
        if (!staff || staff.refreshToken !== refreshToken) {
            return res.status(401).send({ msg: "Invalid refresh token" });
        }
        const newToken = jwt.sign({ StaffId: staff._id }, JWT_SECRET, { expiresIn: "15m" });
        const newRefreshToken = jwt.sign({ StaffId: staff._id }, JWT_REFRESH_SECRET, { expiresIn: "7d" });
        staff.refreshToken = newRefreshToken;
        await staff.save();
        res.status(200).send({ token: newToken, refreshToken: newRefreshToken });
    } catch (err) {
        res.status(401).send({ msg: "Invalid refresh token" });
    }
});

Staffrouter.post("/logout", async (req, res) => {
    const { refreshToken } = req.body;
    if (!refreshToken) {
        return res.status(400).send({ msg: "No refresh token provided" });
    }
    try {
        const staff = await Staffmodel.findOne({ refreshToken });
        if (staff) {
            staff.refreshToken = null;
            await staff.save();
        }
        res.status(200).send({ msg: "Logged out successfully" });
    } catch (err) {
        res.status(500).send({ msg: "Logout failed", error: err.message });
    }
});

module.exports=Staffrouter;
