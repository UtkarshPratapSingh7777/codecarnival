const express=require("express");
const Citizenrouter=express.Router();
const jwt=require("jsonwebtoken");
const { Citizenmodel }=require("../models/Citizens");
const bcrypt=require("bcrypt");
const { JWT_SECRET, JWT_REFRESH_SECRET }=require("../config");
const {citizenregisterSchema}=require("../utils/registervalidation");
const {loginschema}=require("../utils/loginvalidation");
// const { verifyviatoken } = require("../middleware/auth");
// const {loginschema}=require("../utils/registervalidation");
// const Citizentokenverify=require("./complaint").Citizentokenverify;
const serializeCitizen = (citizen) => ({
    _id: citizen._id,
    name: citizen.name,
    email: citizen.email,
    phone: citizen.phone,
    address: citizen.address,
    createdAt: citizen.createdAt,
    updatedAt: citizen.updatedAt,
});

Citizenrouter.post("/register",async(req,res)=>{ 
    const parsed=citizenregisterSchema.safeParse(req.body);
    if(!parsed.success){
        return res.status(400).send({msg:"Invalid input",error:parsed.error.flatten()});
    }
    const {name,email,password}=parsed.data;
    try{
        const existingCitizen=await Citizenmodel.findOne({email});
        if(existingCitizen){
            return res.status(400).send({msg:"Citizen already exists"});
        }
        const passwordHash=await bcrypt.hash(password,10);
        const Citizen=new Citizenmodel({name,email,passwordHash});
        const token=jwt.sign({CitizenId:Citizen._id},JWT_SECRET,{expiresIn:"15m"});
        const refreshToken=jwt.sign({CitizenId:Citizen._id},JWT_REFRESH_SECRET,{expiresIn:"7d"});
        Citizen.refreshToken = refreshToken;
        await Citizen.save();
        res.status(201).send({msg:"Citizen registered successfully",Citizen:serializeCitizen(Citizen),token,refreshToken});
    }catch(err){
        res.status(400).send({msg:"Registration failed",error:err.message});
    }
});
Citizenrouter.post("/login",async(req,res)=>{ 
    const parsed=loginschema.safeParse(req.body);
    if(!parsed.success){
        return res.status(400).send({msg:"Invalid input",error:parsed.error.flatten()});
    }
    const {email,password}=parsed.data;
    try{
        const Citizen=await Citizenmodel.findOne({email});
        if(!Citizen){
            return res.status(400).send({msg:"Invalid credentials"});
        }
        const isPasswordValid=await bcrypt.compare(password,Citizen.passwordHash);
        if(!isPasswordValid){
            return res.status(400).send({msg:"Invalid credentials"});
        }
        const token=jwt.sign({CitizenId:Citizen._id},JWT_SECRET,{expiresIn:"15m"});
        const refreshToken=jwt.sign({CitizenId:Citizen._id},JWT_REFRESH_SECRET,{expiresIn:"7d"});
        Citizen.refreshToken = refreshToken;
        await Citizen.save();
        res.status(200).send({msg:"Login successful",Citizen:serializeCitizen(Citizen),token,refreshToken});
    }catch(err){
        res.status(500).send({msg:"Login failed",error:err.message});
    }
});

Citizenrouter.post("/refresh", async (req, res) => {
    const { refreshToken } = req.body;
    if (!refreshToken) {
        return res.status(401).send({ msg: "No refresh token provided" });
    }
    try {
        const decoded = jwt.verify(refreshToken, JWT_REFRESH_SECRET);
        const citizen = await Citizenmodel.findById(decoded.CitizenId);
        if (!citizen || citizen.refreshToken !== refreshToken) {
            return res.status(401).send({ msg: "Invalid refresh token" });
        }
        const newToken = jwt.sign({ CitizenId: citizen._id }, JWT_SECRET, { expiresIn: "15m" });
        const newRefreshToken = jwt.sign({ CitizenId: citizen._id }, JWT_REFRESH_SECRET, { expiresIn: "7d" });
        citizen.refreshToken = newRefreshToken;
        await citizen.save();
        res.status(200).send({ token: newToken, refreshToken: newRefreshToken });
    } catch (err) {
        res.status(401).send({ msg: "Invalid refresh token" });
    }
});

Citizenrouter.post("/logout", async (req, res) => {
    const { refreshToken } = req.body;
    if (!refreshToken) {
        return res.status(400).send({ msg: "No refresh token provided" });
    }
    try {
        const citizen = await Citizenmodel.findOne({ refreshToken });
        if (citizen) {
            citizen.refreshToken = null;
            await citizen.save();
        }
        res.status(200).send({ msg: "Logged out successfully" });
    } catch (err) {
        res.status(500).send({ msg: "Logout failed", error: err.message });
    }
});

module.exports=Citizenrouter;
