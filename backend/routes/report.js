const express = require("express");
const Reportrouter = express.Router();
const { Complaintmodel } = require("../models/Complaint");
const { Staffmodel } = require("../models/Staff");
const { adminTokenVerify } = require("../middleware/auth");

const countBy = (items, key) =>
  items.reduce((acc, item) => {
    const value = item[key] || "unknown";
    acc[value] = (acc[value] || 0) + 1;
    return acc;
  }, {});

const buildSubcategoryBreakdown = (complaints) => {
  const labels = {
    roads: ["pothole", "road damage", "street light", "traffic signal", "drainage"],
    water: ["pipeline leakage", "water supply", "contaminated water", "pipeline maintenance"],
    waste: ["garbage overflow", "sanitation", "waste pickup", "dumping"],
    electricity: ["power outage", "faulty transformer", "security patrol", "street light"],
    other: ["general maintenance", "public safety", "security patrol"],
  };

  const count = {};
  complaints.forEach((complaint) => {
    const title = (complaint.title || "").toLowerCase();
    const dept = complaint.dept || "other";
    const subcategory = labels[dept].find((keyword) => title.includes(keyword)) || "general";
    count[subcategory] = (count[subcategory] || 0) + 1;
  });

  return Object.entries(count)
    .map(([name, value]) => ({ name, value }))
    .sort((a, b) => b.value - a.value)
    .slice(0, 6);
};

const buildHeatmap = (complaints) => {
  const grouped = complaints.reduce((acc, complaint) => {
    const city = complaint.location?.city || "unknown";
    acc[city] = (acc[city] || 0) + 1;
    return acc;
  }, {});

  return Object.entries(grouped)
    .map(([city, value]) => ({ city, value }))
    .sort((a, b) => b.value - a.value)
    .slice(0, 6);
};

Reportrouter.get("/admin/summary", adminTokenVerify, async (req, res) => {
  try {
    const complaints = await Complaintmodel.find({ adminId: req.admin._id }).lean();
    const staff = await Staffmodel.find({ adminId: req.admin._id })
      .select("name email dept location taskCount")
      .sort({ taskCount: -1, name: 1 })
      .lean();

    const now = new Date();
    const activeStatuses = ["open", "in-progress", "escalated"];
    const overdueComplaints = complaints.filter(
      (complaint) =>
        complaint.dueDate &&
        activeStatuses.includes(complaint.status) &&
        new Date(complaint.dueDate) < now
    );

    const resolved = complaints.filter((complaint) =>
      ["resolved-stafflevel", "resolved-adminlevel"].includes(complaint.status)
    );

    res.status(200).send({
      msg: "Report generated successfully",
      summary: {
        totalComplaints: complaints.length,
        byStatus: countBy(complaints, "status"),
        byPriority: countBy(complaints, "priority"),
        overdue: overdueComplaints.length,
        resolutionRate:
          complaints.length === 0
            ? 0
            : Math.round((resolved.length / complaints.length) * 100),
      },
      subcategoryBreakdown: buildSubcategoryBreakdown(complaints),
      heatmap: buildHeatmap(complaints),
      overdueComplaints: overdueComplaints.map((complaint) => ({
        _id: complaint._id,
        ticketId: complaint.ticketId,
        title: complaint.title,
        priority: complaint.priority,
        status: complaint.status,
        dueDate: complaint.dueDate,
      })),
      staffWorkload: staff.map((member) => ({
        _id: member._id,
        name: member.name,
        email: member.email,
        taskCount: member.taskCount || 0,
        dept: member.dept,
        location: member.location,
      })),
    });
  } catch (err) {
    res.status(500).send({ msg: "Failed to generate report", error: err.message });
  }
});

module.exports = Reportrouter;
