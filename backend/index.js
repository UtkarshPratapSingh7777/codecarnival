require("dotenv").config();
const express=require("express");
const app=express();
const mongoose=require("mongoose");
const path = require("path");
const { MONGODB_URL, PORT, CLIENT_ORIGIN } = require("./config");
const Citizenrouter=require("./routes/citizen");
const Staffrouter=require("./routes/staff");
const Adminrouter=require("./routes/admin");
const Complaintrouter=require("./routes/complaint");
const Activityrouter=require("./routes/activity");
const Reportrouter=require("./routes/report");
const cors=require("cors");
app.use(express.json());
app.use((req, res, next) => {
  res.header("Access-Control-Allow-Private-Network", "true");
  next();
});
app.use(cors({ 
  origin: function (origin, callback) {
    callback(null, true);
  },
  credentials: true 
}));
app.use("/uploads", express.static(path.join(__dirname, "uploads")));

app.get("/api/health", (req, res) => {
  res.status(200).send({ msg: "Grievio API is running" });
});

// Connect to MongoDB
mongoose.connect(MONGODB_URL)
  .then(()=> console.log("Connected to MongoDB"))
  .catch((err)=> console.error("MongoDB connection error:", err));
  
app.use("/api/citizen",Citizenrouter);
app.use("/api/staff",Staffrouter);
app.use("/api/admin",Adminrouter);
app.use("/api/complaints",Complaintrouter);
app.use("/api/activity",Activityrouter);
app.use("/api/report",Reportrouter);

if (process.env.NODE_ENV !== "production") {
  app.listen(PORT,()=>{
      console.log(`server started at port ${PORT}`);
  });
}

module.exports = app;
