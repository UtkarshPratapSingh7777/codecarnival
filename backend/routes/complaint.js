const express = require("express");
const path = require("path");
const fs = require("fs");
const crypto = require("crypto");
const cloudinary = require("cloudinary");
const multer = require("multer");
const { Complaintmodel } = require("../models/Complaint");
const { Adminmodel } = require("../models/Admin");
const { Staffmodel } = require("../models/Staff");
const { Activitymodel } = require("../models/Activity");
const {
    citizenTokenVerify,
    staffTokenVerify,
    adminTokenVerify,
    verifyviatoken,
} = require("../middleware/auth");
const { complaintcreateSchema } = require("../utils/complaintcreatevalidation");
const { classifyComplaintPriority } = require("../utils/priorityClassifier");
const {
    CLOUDINARY_CLOUD_NAME,
    CLOUDINARY_API_KEY,
    CLOUDINARY_API_SECRET,
} = require("../config");

const Complaintrouter = express.Router();
const uploadDir = path.join(__dirname, "..", "uploads");
fs.mkdirSync(uploadDir, { recursive: true });

const cloudinaryEnabled =
    CLOUDINARY_CLOUD_NAME && CLOUDINARY_API_KEY && CLOUDINARY_API_SECRET;

cloudinary.config({
    cloud_name: CLOUDINARY_CLOUD_NAME,
    api_key: CLOUDINARY_API_KEY,
    api_secret: CLOUDINARY_API_SECRET,
});

const upload = multer({
    dest: uploadDir,
    limits: { fileSize: 5 * 1024 * 1024 },
    fileFilter: (req, file, cb) => {
        if (!file.mimetype.startsWith("image/")) {
            return cb(new Error("Only image uploads are allowed"));
        }
        cb(null, true);
    },
});

const normalizeCity = (city = "") => city.trim().toLowerCase();

const priorityDueDays = {
    high: 2,
    medium: 5,
    low: 7,
};

const createTicketId = () =>
    `GRV-${crypto.randomBytes(4).toString("hex").toUpperCase()}`;

const calculateDueDate = (priority = "medium") => {
    const dueDate = new Date();
    dueDate.setDate(dueDate.getDate() + (priorityDueDays[priority] || 5));
    return dueDate;
};

const storeUploadedFile = async (req, file) => {
    if (!file) return null;

    if (!cloudinaryEnabled) {
        return `${req.protocol}://${req.get("host")}/uploads/${path.basename(file.path)}`;
    }

    try {
        const result = await cloudinary.uploader.upload(file.path, {
            folder: "grievio",
            resource_type: "image",
        });
        fs.unlink(file.path, () => {});
        return result.secure_url;
    } catch (error) {
        fs.unlink(file.path, () => {});
        throw error;
    }
};

const createActivity = (payload) => Activitymodel.create(payload);

const canAccessComplaint = (req, complaint) => {
    if (req.userType === "citizen") {
        return complaint.citizenId.toString() === req.citizen._id.toString();
    }
    if (req.userType === "staff") {
        return complaint.assignedStaffId?.toString() === req.staff._id.toString();
    }
    if (req.userType === "admin") {
        return complaint.adminId.toString() === req.admin._id.toString();
    }
    return false;
};

Complaintrouter.post("/create", citizenTokenVerify, upload.single("photo"), async (req, res) => {
    try {
        if (typeof req.body.location === "string") {
            try {
                req.body.location = JSON.parse(req.body.location);
            } catch (e) {
                return res.status(400).send({ msg: "Invalid location payload" });
            }
        }

        const parsed = complaintcreateSchema.safeParse(req.body);
        if (!parsed.success) {
            return res.status(400).send({ msg: "Invalid input", error: parsed.error.flatten() });
        }

        const data = parsed.data;
        data.location.city = normalizeCity(data.location.city);

        const admin = await Adminmodel.findOne({
            dept: data.dept,
            "location.city": data.location.city,
        });

        if (!admin) {
            return res.status(400).send({ msg: "No admin found for your department and city" });
        }

        let photoUrl = null;
        if (req.file) {
            photoUrl = await storeUploadedFile(req, req.file);
        }

        const priorityResult = await classifyComplaintPriority({
            title: data.title,
            description: data.description,
            dept: data.dept,
            location: data.location,
        });

        const complaint = await Complaintmodel.create({
            ticketId: createTicketId(),
            title: data.title,
            description: data.description,
            dept: data.dept,
            location: data.location,
            priority: priorityResult.priority,
            priorityReason: priorityResult.reason,
            prioritySource: priorityResult.source,
            dueDate: calculateDueDate(priorityResult.priority),
            citizenId: req.citizen._id,
            status: "open",
            adminId: admin._id,
            assignedStaffId: null,
            photoUrl,
            staffresolveproof: {
                photoUrlupdated: null,
            },
        });

        await createActivity({
            userType: "citizen",
            userId: req.citizen._id,
            complaintId: complaint._id,
            message: `Created complaint ${complaint.ticketId}`,
        });
        await createActivity({
            userType: "admin",
            userId: admin._id,
            complaintId: complaint._id,
            message: `New ${priorityResult.priority} priority complaint ${complaint.ticketId} received`,
        });

        res.status(201).send({ msg: "Complaint created successfully", complaint });
    } catch (err) {
        res.status(500).send({ msg: "Complaint creation failed", error: err.message });
    }
});

Complaintrouter.get("/citizen", citizenTokenVerify, async (req, res) => {
    try {
        const complaints = await Complaintmodel.find({ citizenId: req.citizen._id }).sort({ createdAt: -1 });
        res.status(200).send({ msg: "Complaints fetched successfully", complaints });
    } catch (err) {
        res.status(500).send({ msg: "Failed to fetch complaints", error: err.message });
    }
});

Complaintrouter.get("/staff", staffTokenVerify, async (req, res) => {
    try {
        const complaints = await Complaintmodel.find({ assignedStaffId: req.staff._id }).sort({
            dueDate: 1,
            createdAt: 1,
        });
        res.status(200).send({ msg: "Complaints fetched successfully", complaints });
    } catch (err) {
        res.status(500).send({ msg: "Failed to fetch complaints", error: err.message });
    }
});

Complaintrouter.get("/admin", adminTokenVerify, async (req, res) => {
    try {
        const complaints = await Complaintmodel.find({ adminId: req.admin._id }).sort({ createdAt: -1 });
        res.status(200).send({ msg: "Complaints fetched successfully", complaints });
    } catch (err) {
        res.status(500).send({ msg: "Failed to fetch complaints", error: err.message });
    }
});

Complaintrouter.get("/:complaintid", verifyviatoken, async (req, res) => {
    try {
        const complaint = await Complaintmodel.findById(req.params.complaintid);
        if (!complaint) {
            return res.status(404).send({ msg: "Complaint not found" });
        }
        if (!canAccessComplaint(req, complaint)) {
            return res.status(403).send({ msg: "You do not have access to this complaint" });
        }
        res.status(200).send({ msg: "Complaint fetched successfully", complaint });
    } catch (err) {
        res.status(500).send({ msg: "Failed to fetch complaint", error: err.message });
    }
});

Complaintrouter.put("/update/:complaintid", citizenTokenVerify, async (req, res) => {
    try {
        const complaint = await Complaintmodel.findOne({
            _id: req.params.complaintid,
            citizenId: req.citizen._id,
        });

        if (!complaint) {
            return res.status(404).send({ msg: "Complaint not found" });
        }
        if (complaint.status !== "open") {
            return res.status(400).send({ msg: "Only open complaints can be updated" });
        }

        const shouldReclassify = ["title", "description", "dept", "location"].some(
            (field) => req.body[field] !== undefined
        );
        const allowedFields = ["title", "description", "dept"];
        allowedFields.forEach((field) => {
            if (req.body[field] !== undefined) {
                complaint[field] = req.body[field];
            }
        });

        if (req.body.location?.city) {
            complaint.location.city = normalizeCity(req.body.location.city);
        }

        if (req.body.dept || req.body.location?.city) {
            const admin = await Adminmodel.findOne({
                dept: complaint.dept,
                "location.city": complaint.location.city,
            });
            if (!admin) {
                return res.status(400).send({ msg: "No admin found for updated department and city" });
            }
            complaint.adminId = admin._id;
        }

        if (shouldReclassify) {
            const priorityResult = await classifyComplaintPriority({
                title: complaint.title,
                description: complaint.description,
                dept: complaint.dept,
                location: complaint.location,
            });
            complaint.priority = priorityResult.priority;
            complaint.priorityReason = priorityResult.reason;
            complaint.prioritySource = priorityResult.source;
            complaint.dueDate = calculateDueDate(priorityResult.priority);
        }

        await complaint.save();
        await createActivity({
            userType: "citizen",
            userId: req.citizen._id,
            complaintId: complaint._id,
            message: `Updated complaint ${complaint.ticketId}`,
        });

        res.status(200).send({ msg: "Complaint updated successfully", complaint });
    } catch (err) {
        res.status(500).send({ msg: "Failed to update complaint", error: err.message });
    }
});

Complaintrouter.put("/assign/:complaintid", adminTokenVerify, async (req, res) => {
    try {
        const complaint = await Complaintmodel.findOne({
            _id: req.params.complaintid,
            adminId: req.admin._id,
        });

        if (!complaint) {
            return res.status(404).send({ msg: "Complaint not found" });
        }
        if (!["open", "escalated"].includes(complaint.status)) {
            return res.status(400).send({ msg: "Only open or escalated complaints can be assigned" });
        }

        const staffQuery = {
            adminId: req.admin._id,
            dept: complaint.dept,
            "location.city": normalizeCity(complaint.location.city),
        };

        let staff = null;
        if (req.body.staffId) {
            staff = await Staffmodel.findOne({ _id: req.body.staffId, ...staffQuery });
            if (!staff) {
                return res.status(400).send({ msg: "Selected staff is not available for this complaint" });
            }
        } else {
            staff = await Staffmodel.findOne(staffQuery).sort({ taskCount: 1, createdAt: 1 });
        }

        if (!staff) {
            return res.status(400).send({ msg: "No staff available in your department and city" });
        }

        const isNewStaffAssignment =
            !complaint.assignedStaffId || complaint.assignedStaffId.toString() !== staff._id.toString();

        if (complaint.assignedStaffId && isNewStaffAssignment) {
            await Staffmodel.findByIdAndUpdate(complaint.assignedStaffId, { $inc: { taskCount: -1 } });
        }

        complaint.assignedStaffId = staff._id;
        complaint.status = "in-progress";
        await complaint.save();

        if (isNewStaffAssignment) {
            staff.taskCount = Math.max(0, (staff.taskCount || 0) + 1);
            await staff.save();
        }

        await createActivity({
            userType: "admin",
            userId: req.admin._id,
            complaintId: complaint._id,
            message: `Assigned complaint ${complaint.ticketId} to ${staff.name}`,
        });
        await createActivity({
            userType: "staff",
            userId: staff._id,
            complaintId: complaint._id,
            message: `Assigned complaint ${complaint.ticketId}`,
        });

        res.status(200).send({ msg: "Complaint assigned successfully", complaint, staff });
    } catch (err) {
        res.status(500).send({ msg: "Failed to assign complaint", error: err.message });
    }
});

Complaintrouter.patch("/status/:complaintid", staffTokenVerify, async (req, res) => {
    try {
        const { status } = req.body;
        if (status !== "in-progress") {
            return res.status(400).send({ msg: "Unsupported status transition" });
        }

        const complaint = await Complaintmodel.findOne({
            _id: req.params.complaintid,
            assignedStaffId: req.staff._id,
        });
        if (!complaint) {
            return res.status(404).send({ msg: "Complaint not found" });
        }
        if (!["open", "escalated"].includes(complaint.status)) {
            return res.status(400).send({ msg: "Complaint is already in progress or resolved" });
        }

        complaint.status = status;
        await complaint.save();
        await createActivity({
            userType: "staff",
            userId: req.staff._id,
            complaintId: complaint._id,
            message: `Started work on ${complaint.ticketId}`,
        });

        res.status(200).send({ msg: "Status updated successfully", complaint });
    } catch (err) {
        res.status(500).send({ msg: "Failed to update status", error: err.message });
    }
});

Complaintrouter.put(
    "/resolvecomplaintstaff/:complaintid",
    staffTokenVerify,
    upload.single("resolveimage"),
    async (req, res) => {
        try {
            const complaint = await Complaintmodel.findOne({
                _id: req.params.complaintid,
                assignedStaffId: req.staff._id,
            });
            if (!complaint) {
                return res.status(404).send({ msg: "Complaint not found" });
            }
            if (!["open", "in-progress", "escalated"].includes(complaint.status)) {
                return res.status(400).send({ msg: "Only active complaints can be resolved" });
            }

            const uploadedUrl = req.file
                ? await storeUploadedFile(req, req.file)
                : req.body.photoUrlupdated || null;

            if (!uploadedUrl) {
                return res.status(400).send({ msg: "Resolution proof image is required" });
            }

            complaint.status = "resolved-stafflevel";
            complaint.staffresolveproof.photoUrlupdated = uploadedUrl;
            if (req.body.resolutionNotes) {
                complaint.remarks.push({
                    by: "staff",
                    message: req.body.resolutionNotes,
                });
            }
            await complaint.save();

            req.staff.taskCount = Math.max(0, (req.staff.taskCount || 0) - 1);
            await req.staff.save();

            await createActivity({
                userType: "staff",
                userId: req.staff._id,
                complaintId: complaint._id,
                message: `Marked ${complaint.ticketId} resolved at staff level`,
            });
            await createActivity({
                userType: "admin",
                userId: complaint.adminId,
                complaintId: complaint._id,
                message: `Complaint ${complaint.ticketId} is ready for admin verification`,
            });
            await createActivity({
                userType: "citizen",
                userId: complaint.citizenId,
                complaintId: complaint._id,
                message: `Staff submitted resolution proof for ${complaint.ticketId}`,
            });

            res.status(200).send({ msg: "Complaint resolved successfully", complaint });
        } catch (err) {
            res.status(500).send({ msg: "Failed to resolve complaint", error: err.message });
        }
    }
);

const verifyResolution = async (req, res) => {
    try {
        const complaint = await Complaintmodel.findOne({
            _id: req.params.complaintid,
            adminId: req.admin._id,
        });
        if (!complaint) {
            return res.status(404).send({ msg: "Complaint not found" });
        }
        if (complaint.status !== "resolved-stafflevel") {
            return res.status(400).send({ msg: "Only staff-level resolved complaints can be verified" });
        }

        complaint.status = "resolved-adminlevel";
        await complaint.save();

        await createActivity({
            userType: "admin",
            userId: req.admin._id,
            complaintId: complaint._id,
            message: `Verified resolution for ${complaint.ticketId}`,
        });
        await createActivity({
            userType: "citizen",
            userId: complaint.citizenId,
            complaintId: complaint._id,
            message: `Complaint ${complaint.ticketId} was resolved and verified`,
        });

        res.status(200).send({ msg: "Complaint resolved successfully", complaint });
    } catch (err) {
        res.status(500).send({ msg: "Failed to resolve complaint", error: err.message });
    }
};

Complaintrouter.put("/resolvecomplaintadmin/:complaintid", adminTokenVerify, verifyResolution);
Complaintrouter.put("/verify/:complaintid", adminTokenVerify, verifyResolution);

Complaintrouter.put("/reject/:complaintid", adminTokenVerify, async (req, res) => {
    try {
        const complaint = await Complaintmodel.findOne({
            _id: req.params.complaintid,
            adminId: req.admin._id,
        });
        if (!complaint) {
            return res.status(404).send({ msg: "Complaint not found" });
        }
        if (complaint.status !== "resolved-stafflevel") {
            return res.status(400).send({ msg: "Only staff-level resolved complaints can be rejected" });
        }

        complaint.status = "in-progress";
        complaint.remarks.push({
            by: "admin",
            message: req.body.reason || "Resolution proof rejected by admin",
        });
        await complaint.save();

        if (complaint.assignedStaffId) {
            await Staffmodel.findByIdAndUpdate(complaint.assignedStaffId, { $inc: { taskCount: 1 } });
            await createActivity({
                userType: "staff",
                userId: complaint.assignedStaffId,
                complaintId: complaint._id,
                message: `Resolution rejected for ${complaint.ticketId}; please revisit`,
            });
        }

        await createActivity({
            userType: "admin",
            userId: req.admin._id,
            complaintId: complaint._id,
            message: `Rejected resolution for ${complaint.ticketId}`,
        });

        res.status(200).send({ msg: "Resolution rejected and returned to staff", complaint });
    } catch (err) {
        res.status(500).send({ msg: "Failed to reject resolution", error: err.message });
    }
});

Complaintrouter.put("/escalate/:complaintid", citizenTokenVerify, async (req, res) => {
    try {
        const complaint = await Complaintmodel.findOne({
            _id: req.params.complaintid,
            citizenId: req.citizen._id,
        });
        if (!complaint) {
            return res.status(404).send({ msg: "Complaint not found" });
        }
        if (!["open", "in-progress"].includes(complaint.status)) {
            return res.status(400).send({ msg: "Only active complaints can be escalated" });
        }

        complaint.status = "escalated";
        complaint.priority = "high";
        complaint.prioritySource = "system";
        complaint.priorityReason = "Citizen escalated this complaint for urgent review.";
        complaint.remarks.push({
            by: "citizen",
            message: req.body.reason || "Citizen escalated this complaint for urgent review",
        });
        await complaint.save();

        await createActivity({
            userType: "citizen",
            userId: req.citizen._id,
            complaintId: complaint._id,
            message: `Escalated complaint ${complaint.ticketId}`,
        });
        await createActivity({
            userType: "admin",
            userId: complaint.adminId,
            complaintId: complaint._id,
            message: `Complaint ${complaint.ticketId} was escalated by the citizen`,
        });
        if (complaint.assignedStaffId) {
            await createActivity({
                userType: "staff",
                userId: complaint.assignedStaffId,
                complaintId: complaint._id,
                message: `Complaint ${complaint.ticketId} was escalated`,
            });
        }

        res.status(200).send({ msg: "Complaint escalated successfully", complaint });
    } catch (err) {
        res.status(500).send({ msg: "Failed to escalate complaint", error: err.message });
    }
});

Complaintrouter.post(["/remark/:complaintid", "/:complaintid/remark"], verifyviatoken, async (req, res) => {
    try {
        const { message } = req.body;
        if (!message || !message.trim()) {
            return res.status(400).send({ msg: "Remark message is required" });
        }

        const complaint = await Complaintmodel.findById(req.params.complaintid);
        if (!complaint) {
            return res.status(404).send({ msg: "Complaint not found" });
        }
        if (!canAccessComplaint(req, complaint)) {
            return res.status(403).send({ msg: "You do not have access to this complaint" });
        }

        complaint.remarks.push({
            by: req.userType,
            message: message.trim(),
        });
        await complaint.save();

        const actor = req.citizen || req.staff || req.admin;
        await createActivity({
            userType: req.userType,
            userId: actor._id,
            complaintId: complaint._id,
            message: `Added a remark on ${complaint.ticketId}`,
        });

        return res.status(200).send({ msg: "Remark added successfully", complaint });
    } catch (err) {
        return res.status(500).send({ msg: "Remark addition failed", error: err.message });
    }
});

module.exports = Complaintrouter;
